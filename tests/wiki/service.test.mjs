import test from 'node:test';
import assert from 'node:assert/strict';
import { wikiConfig } from '../../api/_lib/wiki/config.mjs';
import { wikiService } from '../../api/_lib/wiki/service.mjs';
import { mockRepository } from '../../api/_lib/wiki/mock-repository.mjs';
import { supabaseRepository } from '../../api/_lib/wiki/supabase-repository.mjs';
import { repository } from '../../api/_lib/wiki/repository.mjs';

const enabled = { GRIMORIO_WIKI_ENABLED: 'true' };
const mock = { ...enabled, GRIMORIO_WIKI_MODE: 'mock' };
const live = { ...enabled, GRIMORIO_WIKI_MODE: 'supabase' };
const first = { page: 1, limit: 2, offset: 0 };
const closed = { status: 503, code: 'WIKI_UNAVAILABLE' };

test('desligada por padrão, sem inicializar a conexão', () => {
  assert.equal(wikiConfig({}), null);
  assert.equal(wikiConfig({ ...live, GRIMORIO_WIKI_ENABLED: 'false' }), null);
});

test('configuração incompleta, chave pública ou modo inválido falha de forma fechada', () => {
  for (const env of [enabled, live, { ...live, SUPABASE_URL: 'https://example.invalid' },
    { ...live, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'sb_publishable_' },
    { GRIMORIO_WIKI_ENABLED: '1' }, { ...enabled, GRIMORIO_WIKI_MODE: 'github' }]) {
    assert.throws(() => wikiConfig(env), closed);
  }
  assert.throws(() => repository({ mode: 'invalid' }), closed);
});

test('mock exige desenvolvimento ou teste e nunca roda em Preview ou Production', () => {
  for (const env of [{}, { NODE_ENV: 'production' }, { VERCEL_ENV: 'preview', NODE_ENV: 'test' },
    { VERCEL_ENV: 'production', NODE_ENV: 'development' }, { VERCEL_ENV: 'development', NODE_ENV: 'production' }]) {
    assert.throws(() => wikiConfig({ ...mock, ...env }), closed);
  }
  for (const env of [{ NODE_ENV: 'test' }, { VERCEL_ENV: 'development' }]) {
    assert.deepEqual(wikiConfig({ ...mock, ...env }), { mode: 'mock' });
  }
});

test('nomes e contagens públicas independem da existência de linhas ocultas', async () => {
  const world = { name: 'Mundo fictício', description: '', slug: 'mundo', status: 'published' };
  const hidden = ['draft', 'archived', 'private'].map(status => ({ ...world, status, name: 'Segredo', slug: status }));
  const extra = { notes: 'Segredo', id: 'id-interno', media: ['url-privada'], connections: hidden, revisions: hidden };
  const read = rows => wikiService({}, () => mockRepository(rows)).publicWorlds(first);
  const expected = await read([world]);
  assert.deepEqual(await read([...hidden, { ...world, ...extra }]), expected);
  assert.deepEqual(expected, { worlds: [{ name: world.name, description: '', slug: 'mundo' }], page: 1, limit: 2, hasMore: false });
  assert.deepEqual(await read(hidden), { ...expected, worlds: [] });
});

test('falha de transporte, resposta inválida e linha privada inesperada não revelam dados nem usam mock', async () => {
  for (const result of [new Error('detalhe interno'), { data: null, error: { message: 'SQL interno' } },
    { data: [{ status: 'private' }] }, { data: [{ status: 'published', name: { note: 'privada' } }] }]) {
    const service = wikiService({ mode: 'supabase' }, () => {
      if (result instanceof Error) throw result;
      return supabaseRepository(testClient(result));
    });
    await assert.rejects(service.publicWorlds(first), { ...closed, message: 'A Wiki está indisponível no momento.' });
  }
});

// Objeto local que registra o contrato do adaptador. Sem credenciais ou rede.
function testClient(result, calls = []) {
  const chain = {};
  for (const method of ['from', 'select', 'eq', 'order', 'range', 'limit']) {
    chain[method] = (...args) => {
      calls.push([method, ...args]);
      return ['range', 'limit'].includes(method) ? result : chain;
    };
  }
  return chain;
}

test('adaptador filtra antes de paginar, separa projeções e testa uma tabela mesmo vazia', async () => {
  const calls = [];
  const repo = supabaseRepository(testClient({ data: [], error: null }, calls));
  await repo.listPublicWorlds({ offset: 4, limit: 2 });
  assert.deepEqual(calls.splice(0), [['from', 'worlds'], ['select', 'slug,name,description,status'],
    ['eq', 'status', 'published'], ['order', 'slug'], ['range', 4, 6]]);
  await repo.listAdminWorlds(first);
  assert.deepEqual(calls.splice(0), [['from', 'worlds'], ['select', 'id,slug,name,description,status,updated_at'],
    ['order', 'slug'], ['range', 0, 2]]);
  assert.deepEqual(await repo.check(), { connected: true });
  assert.deepEqual(calls, [['from', 'worlds'], ['select', 'id'], ['limit', 1]]);
});

test('diagnóstico com erro de banco não informa conexão nem troca de repositório', async () => {
  const db = testClient({ error: { message: 'detalhe interno' }, data: [] });
  await assert.rejects(wikiService(live, () => supabaseRepository(db)).check(), closed);
});
