import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { createSession, hashPassword, sessionCookie } from '../../api/_lib/admin/auth.mjs';
import { createDevServer } from '../../tools/dev-admin-server.mjs';

const password = randomBytes(32).toString('hex');
const server = createDevServer();
let origin;
const get = (path, headers) => fetch(origin + path, { headers });
const post = (path, headers, body) => fetch(origin + path, { method: 'POST', headers, body });
const status = '/api/wiki/public?op=status';
const worlds = '/api/wiki/public?op=worlds';
const admin = '/api/wiki/admin';

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.GRIMORIO_ADMIN_PASSWORD_HASH = await hashPassword(password);
  process.env.GRIMORIO_SESSION_SECRET = randomBytes(32).toString('hex');
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
beforeEach(() => {
  process.env.GRIMORIO_WIKI_ENABLED = 'true';
  process.env.GRIMORIO_WIKI_MODE = 'mock';
});
after(() => new Promise(resolve => server.close(resolve)));

async function login() {
  const response = await post('/api/admin/login', { origin, 'Content-Type': 'application/json' }, JSON.stringify({ password }));
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const session = await (await get('/api/admin/session', { cookie })).json();
  assert.equal(session.authenticated, true);
  assert.equal(session.mode, 'mock');
  return { cookie, origin, 'x-csrf-token': session.csrfToken };
}

async function expectError(response, code, expected) {
  assert.equal(response.status, expected);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.error.code, code);
  assert.deepEqual(Object.keys(body.error).sort(), ['code', 'message']);
  assert.doesNotMatch(JSON.stringify(body), /supabase|secret|https?:|stack|select |mock|bastidores/i);
}

test('Wiki desativada mantém a página inicial, os deep links e o Admin funcionando', async () => {
  delete process.env.GRIMORIO_WIKI_ENABLED;
  assert.deepEqual(await (await get(status)).json(), { ok: true, available: false });
  await expectError(await get(worlds), 'WIKI_UNAVAILABLE', 503);
  assert.match(await (await get('/#/home')).text(), /id="mainContent"/);
  assert.match(await (await get('/js/deep-links.js')).text(), /DEEP_LINKS/);
  for (const path of ['/admin', '/admin/feats']) assert.match(await (await get(path)).text(), /id="admin-app"/);
  assert.equal((await get('/wiki')).status, 200);
  await expectError(await get(admin, await login()), 'WIKI_UNAVAILABLE', 503);
});

test('sem credenciais do Supabase as APIs falham sem afetar a sessão administrativa', async () => {
  process.env.GRIMORIO_WIKI_MODE = 'supabase';
  const headers = await login();
  for (const path of [status, worlds, admin]) await expectError(await get(path, headers), 'WIKI_UNAVAILABLE', 503);
  await expectError(await post(admin, headers), 'WIKI_UNAVAILABLE', 503);
  assert.equal((await get('/')).status, 200);
});

test('HTML e recursos da Wiki são locais e protegidos por CSP, código interno não é servido', async () => {
  for (const path of ['/wiki', '/wiki/', '/wiki/index.html', '/wiki/css/wiki.css', '/wiki/js/app.js', '/wiki/js/api.js', '/wiki/atlas.svg']) {
    const response = await get(path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-security-policy'), /connect-src 'self'/);
    const content = await response.text();
    assert.doesNotMatch(content, /SUPABASE_|sb_secret_|innerHTML|api\/wiki\/admin|@supabase/);
    if (path === '/wiki') assert.match(content, /href="\/#\/home"/);
  }
  for (const path of ['/.env.example', '/api/_lib/wiki/config.mjs', '/api%5c_lib%5cwiki%5cconfig.mjs',
    '/api/wiki/admin.mjs', '/node_modules/acorn/package.json', '/wiki/inexistente', '/.git/config', '/.env.local',
    '/docs/wiki/SECURITY.md', '/tools/wiki-grants.sql', '/package.json', '/vercel.json',
    '/supabase/migrations/20261209000100_wiki_foundation.sql']) {
    assert.equal((await get(path)).status, 404);
  }
});

test('API pública filtra antes da paginação, inclusive com cookie do Admin', async () => {
  assert.deepEqual(await (await get(status)).json(), { ok: true, available: true });
  const headers = await login();
  const first = await (await get(worlds + '&limit=2', headers)).json();
  const last = await (await get(worlds + '&page=2&limit=2')).json();
  assert.equal(first.hasMore, true);
  assert.equal(last.hasMore, false);
  const rows = [...first.worlds, ...last.worlds];
  assert.deepEqual(rows.map(w => w.slug), ['arquipelago', 'bosque', 'coroa']);
  for (const w of rows) assert.deepEqual(Object.keys(w).sort(), ['description', 'name', 'slug']);
  assert.deepEqual((await (await get(worlds + '&page=3&limit=2')).json()).worlds, []);
});

test('rejeita parâmetros ambíguos, tentativas de escalar acesso e verbos sem rota', async () => {
  for (const extra of ['&admin=true', '&status=private', '&page=0', '&limit=51', '&limit=1&limit=2', '&page=1e3', '&page=10001', '&op=status']) {
    await expectError(await get(worlds + extra), 'INVALID_QUERY', 400);
  }
  await expectError(await get(status + '&limit=1'), 'INVALID_QUERY', 400);
  assert.equal((await post(worlds, {})).status, 405);
  assert.equal((await fetch(origin + admin, { method: 'DELETE' })).status, 405);
});

test('não aceita sessão ausente, forjada ou expirada', async () => {
  const expired = sessionCookie(createSession(Date.now() - 9 * 3600000).token);
  for (const cookie of ['', 'grimorio_admin_dev=token.adulterado', expired]) {
    await expectError(await get(admin, { cookie }), 'UNAUTHENTICATED', 401);
    await expectError(await post(admin, { cookie, origin }), 'UNAUTHENTICATED', 401);
  }
});

test('sessão real do Admin lê os quatro estados sem expor a lista ao público', async () => {
  const headers = await login();
  const response = await get(admin, headers);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store, private/);
  const body = await response.json();
  assert.deepEqual([...new Set(body.worlds.map(w => w.status))].sort(), ['archived','draft','private','published']);
  assert.ok(body.worlds.every(w => w.id && w.updatedAt));
  await expectError(await get(admin, { ...headers, origin: 'https://example.invalid' }), 'INVALID_ORIGIN', 403);
});

test('POST exige origem e CSRF da própria sessão e distingue mock de conexão real', async () => {
  const headers = await login();
  const { cookie } = headers;
  await expectError(await post(admin, { cookie }), 'INVALID_ORIGIN', 403);
  await expectError(await post(admin, { ...headers, origin: 'https://example.invalid' }), 'INVALID_ORIGIN', 403);
  await expectError(await post(admin, { cookie, origin }), 'INVALID_CSRF', 403);
  await expectError(await post(admin, { ...await login(), cookie }), 'INVALID_CSRF', 403);
  const result = await post(admin, headers);
  assert.deepEqual(await result.json(), { ok: true, mode: 'mock', connected: false });
});

test('Vercel preserva o Admin e mantém o total dentro do orçamento de funções sem framework', async () => {
  const root = new URL('../../', import.meta.url);
  const config = JSON.parse(await readFile(new URL('vercel.json', root)));
  for (const path of ['/admin', '/admin/:path*', '/wiki']) assert.ok(config.rewrites.some(r => r.source === path));
  assert.ok(config.headers.find(rule => rule.source === '/api/wiki/:path*').headers.some(h => h.value === 'no-store, private'));
  const entries = await readdir(new URL('api/', root), { recursive: true });
  assert.ok(entries.filter(path => !path.startsWith('_') && /\.(m?js|ts)$/.test(path)).length <= 12);
});
