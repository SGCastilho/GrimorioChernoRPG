import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { createDevServer } from '../../tools/dev-admin-server.mjs';
import { hashPassword } from '../../api/_lib/admin/auth.mjs';
import { localDatabase } from '../../tools/wiki-local-db.mjs';

let server, origin, session;
const password = randomBytes(24).toString('hex');
const worldPayload = (slug) => ({
  id: null,
  version: 0,
  name: 'Mundo fictício',
  slug,
  description: 'Teste local',
  status: 'draft'
});
const api = (scope, op, params = {}) =>
  origin + '/api/wiki/' + scope + '?' + new URLSearchParams({ op, ...params });
async function login() {
  const response = await fetch(origin + '/api/admin/login', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ password })
  });
  assert.equal(response.status, 200);
  return {
    cookie: response.headers.get('set-cookie').split(';')[0],
    origin,
    'x-csrf-token': (await response.json()).csrfToken
  };
}
async function call(
  scope,
  op,
  params = {},
  body,
  expected = 200,
  headers = scope === 'admin' ? session : {}
) {
  const response = await fetch(api(scope, op, params), {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const result = await response.json();
  assert.equal(response.status, expected, JSON.stringify(result));
  return result.data;
}
const save = (op, data, code = 200, h = session) => call('admin', op, {}, data, code, h);
const pub = (op, params, code = 200) => call('public', op, params, null, code);
const edit = (world, id) => call('admin', 'edit', { world, id });
before(async () => {
  Object.assign(process.env, {
    GRIMORIO_WIKI_ENABLED: 'true',
    GRIMORIO_WIKI_MODE: 'mock',
    NODE_ENV: 'test',
    GRIMORIO_ADMIN_PASSWORD_HASH: await hashPassword(password),
    GRIMORIO_SESSION_SECRET: randomBytes(32).toString('hex')
  });
  delete process.env.WIKI_LOCAL_DATA_DIR;
  server = createDevServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  session = await login();
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await (await localDatabase()).close();
});

test('RPCs protegidas e view inacessível aos papéis da aplicação', async () => {
  const db = await localDatabase();
  const sql = await readFile(new URL('../../tools/wiki-editorial-grants.sql', import.meta.url), 'utf8');
  assert.deepEqual((await db.query(sql)).rows, [
    { expected_functions: true, execute_grants: true, fixed_path: true, private_view: true }
  ]);
  await assert.rejects(db.query('select id from public.wiki_visible_articles'), { code: '42501' });
});
test('escritas exigem sessão, origem, CSRF e payload estrito', async () => {
  const data = worldPayload('teste-permissoes');
  await save('world', data, 401, { origin });
  await save('world', data, 403, { origin, cookie: session.cookie });
  await save('world', data, 403, { ...session, origin: 'https://example.invalid' });
  await save('world', { ...data, approved: true }, 400);
  await save('world', { ...data, slug: '<script>' }, 400);
  await call('admin', 'edit', { world: 'invalido' }, null, 401, {});
});
test('ciclo editorial com isolamento de mundos, versões, conteúdo, notas e metadados', async () => {
  const a = worldPayload('teste-editorial'),
    b = worldPayload('teste-fronteira');
  const world = await save('world', a),
    other = await save('world', b);
  await save('world', a, 409);
  const types = await call('admin', 'types', { world });
  assert.equal(types.length, 11);
  const type = types.find((t) => t.slug === 'divindade').id;
  const draft = {
    world,
    id: null,
    version: 0,
    type,
    title: 'Artigo fictício',
    slug: 'artigo',
    summary: 'Resumo público',
    content: { version: 1, text: 'Texto <img src=x onerror=alert(1)>' },
    notes: 'sentinela-privada'
  };
  await save('draft', { ...draft, world: other }, 400);
  await save('draft', { ...draft, content: { version: 1, text: 'x', html: 'x' } }, 400);
  const saved = await save('draft', draft);
  let row = await edit(world, saved.id);
  assert.equal(row.notes, draft.notes);
  const article = { id: row.id };
  await call('admin', 'edit', { world: other, id: row.id }, null, 404);
  await pub('article', article, 404);
  await pub('world', { world: a.slug }, 404);
  await save('world', { ...a, id: world, version: 1, status: 'published' });
  assert.equal((await pub('catalog', { world: a.slug })).total, 0);
  const state = (status, version) => save('visibility', { world, id: row.id, version, status });
  await state('published', row.version);
  const first = await pub('article', article);
  assert.equal(first.title, draft.title);
  assert.equal(first.content.text, draft.content.text);
  assert.ok(!JSON.stringify(first).includes(draft.notes));
  row = await edit(world, row.id);
  const change = {
    ...draft,
    id: row.id,
    version: row.version,
    slug: 'novo',
    title: 'Mudança secreta',
    summary: 'Novo resumo',
    type: types.find((t) => t.slug === 'item').id,
    content: { version: 1, text: 'Nova versão' }
  };
  const session2 = await login();
  const rev = await save('draft', change);
  await save('draft', { ...change, title: 'Conflito' }, 409, session2);
  await save('visibility', { world, id: row.id, version: row.version, status: 'published' }, 409);
  assert.deepEqual(await pub('article', article), first);
  for (const q of ['Mudança secreta', draft.notes, 'Novo resumo'])
    assert.equal((await pub('catalog', { world: a.slug, q })).total, 0);
  await pub('article', { world: a.slug, slug: 'novo' }, 404);
  assert.equal((await pub('catalog', { world: a.slug, type: 'item' })).total, 0);
  await state('published', rev.version);
  assert.equal((await pub('article', { world: a.slug, slug: 'novo' })).title, change.title);
  await pub('article', { world: a.slug, slug: 'artigo' }, 404);
  assert.equal((await pub('article', article)).type, 'item');
  await save('draft', { ...draft, slug: 'novo' }, 409);
  const extra = await save('draft', { ...draft, slug: 'outro', title: 'AAA' });
  const filtered = await call('admin','entities',{world,q:'mudança',type:'item',status:'published',sort:'desc',limit:1});
  assert.equal(filtered.total,1);
  assert.equal(filtered.items[0].id,row.id);
  assert.equal((await call('admin','entities',{world,status:'draft',sort:'updated',limit:1})).items[0].id,extra.id);
  assert.equal((await call('admin','entities',{world:other,q:'mudança',sort:'asc'})).total,0);
  await call('admin','entities',{world,sort:'unknown'},null,400);
  await save('visibility', { world, id: extra.id, version: extra.version, status: 'published' });
  const page = await pub('catalog', { world: a.slug, limit: 1 });
  assert.equal((await pub('catalog',{world:a.slug,sort:'desc',limit:1})).items[0].id,row.id);
  assert.equal(page.total, 2);
  assert.equal(page.items[0].title, 'AAA');
  assert.equal((await pub('catalog', { world: a.slug, page: 2, limit: 1 })).items[0].id, row.id);
  assert.equal((await pub('catalog', { world: a.slug, q: 'novo resumo', type: 'item' })).total, 1);
  for (const [i, status] of ['archived', 'published', 'private', 'published'].entries()) {
    await save('world', { ...a, id: world, version: 2 + i, status });
    await pub('article', article, status === 'published' ? 200 : 404);
  }
  await save('world', { ...a, id: world, version: 1 }, 409);
  assert.equal((await call('admin', 'types', { world })).length, 11);
  for (const status of ['draft', 'archived', 'published']) {
    row = await edit(world, row.id);
    await state(status, row.version);
    await pub('article', article, status === 'published' ? 200 : 404);
  }
  row = await edit(world, row.id);
  await state('draft', row.version);
  const direct = await fetch(origin + '/wiki?articleId=' + row.id);
  assert.equal(direct.status, 200);
  const html = await direct.text();
  assert.ok(!html.includes(draft.notes));
  await pub('article', article, 404);
});
