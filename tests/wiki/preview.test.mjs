import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { authenticate, hashPassword } from '../../api/_lib/admin/auth.mjs';
import { POST as login } from '../../api/admin/login.mjs';
import { POST as logout } from '../../api/admin/logout.mjs';
import { GET as session } from '../../api/admin/session.mjs';
import { GET as adminWorlds } from '../../api/wiki/admin.mjs';
import { wikiService } from '../../api/_lib/wiki/service.mjs';
import { wikiConfig } from '../../api/_lib/wiki/config.mjs';
import { homologationOrigin } from '../../api/_lib/wiki/homologation.mjs';
import { isPublicFile } from '../../tools/public-files.mjs';

test('Preview autentica com segredos próprios, cookie HTTPS e escrita Git em mock', async () => {
  const origin = 'https://preview.example.invalid';
  const password = randomBytes(24).toString('hex');
  Object.assign(process.env, {
    VERCEL_ENV: 'preview', GRIMORIO_ADMIN_WRITE_MODE: 'github',
    GRIMORIO_ADMIN_PASSWORD_HASH: await hashPassword(password),
    GRIMORIO_SESSION_SECRET: randomBytes(32).toString('hex'),
    GRIMORIO_WIKI_ENABLED: 'false'
  });
  const response = await login(new Request(origin + '/api/admin/login', {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ password })
  }));
  assert.equal(response.status, 200);
  const setCookie = response.headers.get('set-cookie');
  assert.match(setCookie, /^__Host-grimorio_admin_preview=/);
  for (const attr of ['Path=/', 'SameSite=Strict', 'HttpOnly', 'Secure']) assert.ok(setCookie.split('; ').includes(attr));
  assert.doesNotMatch(setCookie, /domain=/i);
  const cookie = setCookie.split(';')[0];
  const req = new Request(origin + '/api/admin/session', { headers: { cookie } });
  const body = await (await session(req)).json();
  assert.equal(body.authenticated, true);
  assert.equal(body.mode, 'mock');
  assert.equal((await adminWorlds(req)).status, 503);
  const end = await logout(new Request(origin + '/api/admin/logout', {
    method: 'POST', headers: { cookie, origin, 'x-csrf-token': body.csrfToken }
  }));
  assert.match(end.headers.get('set-cookie'), /Max-Age=0; Secure/);
  process.env.VERCEL_ENV = 'production';
  assert.throws(() => authenticate(req), { code: 'UNAUTHENTICATED' });
  const renamed = cookie.replace('__Host-grimorio_admin_preview=', '__Host-grimorio_admin=');
  assert.throws(() => authenticate(new Request(origin, { headers: { cookie: renamed } })), { code: 'UNAUTHENTICATED' });
});

test('a flag de homologação fecha em Production e a API rejeita token de gerenciamento', () => {
  const enabled = { GRIMORIO_WIKI_ENABLED: 'true', GRIMORIO_WIKI_MODE: 'supabase' };
  const token = 'sbp_' + 'x'.repeat(40);
  assert.throws(() => wikiConfig({ ...enabled, VERCEL_ENV: 'preview', SUPABASE_URL: 'https://demo.supabase.co', SUPABASE_SECRET_KEY: token }), { code: 'WIKI_UNAVAILABLE' });
  const staging = { ...enabled, VERCEL_ENV: 'preview', SUPABASE_URL: homologationOrigin, SUPABASE_SECRET_KEY: 'sb_secret_' + 'x'.repeat(32) };
  assert.equal(wikiConfig(staging).url, homologationOrigin);
  for (const target of [{ VERCEL_ENV: 'production' }, { VERCEL_TARGET_ENV: 'production' },
    { VERCEL: '1', VERCEL_ENV: undefined }, { SUPABASE_URL: 'https://outro-projeto.supabase.co' }]) {
    assert.throws(() => wikiConfig({ ...staging, ...target }), { code: 'WIKI_UNAVAILABLE' });
  }
});

test('SDK oficial envia consultas PostgREST com chave apenas ao transporte local de teste', async t => {
  const calls = [];
  let failing = false;
  const server = createServer((req, res) => {
    calls.push({ url: new URL(req.url, 'http://localhost'), key: req.headers.apikey, method: req.method });
    res.writeHead(failing ? 503 : 200, { 'content-type': 'application/json' });
    res.end(failing ? '{"message":"detalhe restrito"}' : '[]');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const key = 'sb_secret_' + randomBytes(24).toString('hex');
  const service = wikiService({ mode: 'supabase', url: 'http://127.0.0.1:' + server.address().port, key });
  assert.deepEqual(await service.check(), { connected: true });
  const window = { offset: 2, page: 2, limit: 2 };
  await service.publicWorlds(window);
  await service.adminWorlds(window);
  assert.ok(calls.every(c => c.method === 'GET' && c.key === key && c.url.pathname === '/rest/v1/worlds'));
  const [diag, pub, admin] = calls.map(c => c.url.searchParams);
  assert.equal(diag.get('select'), 'id');
  assert.equal(pub.get('status'), 'eq.published');
  assert.equal(pub.get('limit'), '3');
  assert.equal(pub.get('offset'), '2');
  assert.equal(pub.get('select'), 'slug,name,description,status');
  assert.equal(admin.get('select'), 'id,slug,name,description,status,updated_at');
  failing = true;
  await assert.rejects(service.publicWorlds(window), { code: 'WIKI_UNAVAILABLE' });
  assert.equal(calls.length, 4);
});

test('saída pública permite os recursos usados pelo site e recusa fontes internas', async () => {
  const config = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url)));
  assert.equal(config.outputDirectory, 'dist-site');
  assert.equal(config.buildCommand, 'npm run build:static');
  for (const file of ['index.html', 'manifest.json', 'admin/index.html', 'wiki/index.html', 'wiki/atlas.svg',
    'data/classes.js', 'js/admin/app.js', 'foundry/grimorio-importer/module.json']) assert.ok(isPublicFile(file));
  for (const file of ['AGENTS.md','vercel.json','package.json','docs/wiki/SECURITY.md','.git/config','.env.local',
    'api/_lib/admin/auth.mjs','supabase/migrations/one.sql','assets/.env.png','tools/smoke-wiki.mjs']) assert.equal(isPublicFile(file), false);
});
