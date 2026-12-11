import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const migrations = new URL('../../supabase/migrations/', import.meta.url);
const tables = ['worlds', 'entity_types', 'entities', 'entity_revisions', 'entity_private_notes',
  'revision_types', 'tags', 'entity_type_fields', 'entity_attributes', 'entity_tags', 'entity_secondary_types'];
const query = async (sql, args = []) => (await db.query(sql, args)).rows;
const insert = async (sql, args) => (await query(sql + ' returning id', args))[0].id;
let a, b, typeA, typeB, entityA, entityB;

before(async () => {
  // Reproduz grants automáticos amplos e BYPASSRLS antes da migration.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `);
  const files = (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort();
  assert.ok(files.length);
  for (const file of files) {
    assert.match(file, /^\d{14}_[a-z_]+\.sql$/);
    await db.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  assert.deepEqual(await query('select * from worlds'), []);
  const fixture = name => readFile(new URL('../../tools/wiki-fixtures-' + name + '.sql', import.meta.url), 'utf8');
  await db.exec(await fixture('create'));
  assert.equal((await query('select distinct status from worlds')).length, 4);
  await db.exec(await fixture('cleanup'));
  assert.deepEqual(await query('select * from worlds'), []);
  a = await insert("insert into worlds (slug,name,status) values ('a','Fictício A','published')");
  b = await insert("insert into worlds (slug,name,status) values ('b','Fictício B','private')");
  const type = "insert into entity_types (world_id,slug,name) values ($1,'tipo','Tipo')";
  typeA = await insert(type, [a]);
  typeB = await insert(type, [b]);
  const entity = "insert into entities (world_id,primary_type_id,slug) values ($1,$2,'mesmo-slug')";
  entityA = await insert(entity, [a, typeA]);
  entityB = await insert(entity, [b, typeB]);
  await query("insert into entity_private_notes (world_id,entity_id,body) values ($1,$2,'segredo')", [b, entityB]);
});
after(() => db.close());

test('consulta de auditoria detecta grants excessivos no banco', async () => {
  const sql = await readFile(new URL('../../tools/wiki-grants.sql', import.meta.url), 'utf8');
  const result = async () => (await query(sql))[0];
  assert.deepEqual(await result(), { tables_and_rls: true, no_policies: true, service_projection: true, column_grants: true, table_grants: true });
  await db.exec('grant select (body) on entity_private_notes to service_role');
  try {
    assert.equal((await result()).column_grants, false);
  } finally {
    await db.exec('revoke select (body) on entity_private_notes from service_role');
  }
});

async function asRole(role, action) {
  await db.exec('set role ' + role);
  try { await action(); } finally { await db.exec('reset role'); }
}

test('RLS em todas as tabelas, sem acesso direto pelos papéis de usuários', async () => {
  const protectedTables = await query("select relname from pg_class where relnamespace='public'::regnamespace and relrowsecurity");
  assert.deepEqual(protectedTables.map(r => r.relname).sort(), tables.slice().sort());
  for (const role of ['anon', 'authenticated']) {
    await asRole(role, async () => {
      for (const table of tables) {
        await assert.rejects(query('select id from ' + table), { code: '42501' });
        await assert.rejects(query('delete from ' + table), { code: '42501' });
      }
      await assert.rejects(query("insert into worlds (slug,name) values ('x','x')"), { code: '42501' });
    });
  }
});

test('RLS mantém negação mesmo com um grant de leitura acidental', async () => {
  await db.exec('grant select on worlds, entity_private_notes to anon');
  try {
    await asRole('anon', async () => {
      assert.deepEqual(await query('select * from worlds'), []);
      assert.deepEqual(await query('select * from entity_private_notes'), []);
    });
  } finally {
    await db.exec('revoke select on worlds, entity_private_notes from anon');
  }
});

test('service_role só lê a projeção de mundos, mesmo com BYPASSRLS', async () => {
  await asRole('service_role', async () => {
    assert.equal((await query('select id,slug,name,description,status,updated_at from worlds')).length, 2);
    await assert.rejects(query('select created_at from worlds'), { code: '42501' });
    for (const table of tables.slice(1)) {
      await assert.rejects(query('select id from ' + table), { code: '42501' });
    }
    await assert.rejects(query("update worlds set status='published'"), { code: '42501' });
  });
});

test('slugs por escopo, tipos, notas e revisões não atravessam mundos', async () => {
  await assert.rejects(query("insert into worlds (slug,name) values ('a','Duplicado')"), { code: '23505' });
  await assert.rejects(query("insert into worlds (slug,name) values ('/x','Inválido')"), { code: '23514' });
  await assert.rejects(query("insert into entities (world_id,primary_type_id,slug) values ($1,$2,'mesmo-slug')", [a, typeA]), { code: '23505' });
  await assert.rejects(query('update entities set primary_type_id=$1 where id=$2', [typeB, entityA]), { code: '23503' });
  await assert.rejects(query("insert into entity_private_notes (world_id,entity_id,body) values ($1,$2,'x')", [b, entityA]), { code: '23503' });
  await assert.rejects(query("insert into entity_revisions (world_id,entity_id,title) values ($1,$2,'x')", [a, entityB]), { code: '23503' });
  await assert.rejects(query('delete from worlds where id=$1', [b]), { code: '23001' });
});

test('só se publica revisão aprovada da própria entidade e novo rascunho preserva a publicação', async () => {
  const revision = "insert into entity_revisions (world_id,entity_id,title,approved) values ($1,$2,$3,$4)";
  const publish = id => query("update entities set status='published',published_revision_id=$1 where id=$2", [id, entityA]);
  const draft = await insert(revision, [a, entityA, 'Rascunho', false]);
  const other = await insert(revision, [b, entityB, 'Outra', true]);
  const sibling = await insert("insert into entities (world_id,primary_type_id,slug) values ($1,$2,'outra')", [a, typeA]);
  const foreign = await insert(revision, [a, sibling, 'Outra', true]);
  await assert.rejects(publish(null), { code: '23514' });
  for (const id of [draft, other, foreign]) await assert.rejects(publish(id), { code: '23503' });
  const approved = await insert(revision, [a, entityA, 'Publicação', true]);
  await publish(approved);
  await insert(revision, [a, entityA, 'Alteração privada', false]);
  assert.deepEqual(await query('select r.title from entities e join entity_revisions r on r.id=e.published_revision_id where e.id=$1', [entityA]), [{ title: 'Publicação' }]);
  await assert.rejects(query("update entity_revisions set title='Edição' where id=$1", [approved]), { code: '23514' });
  await assert.rejects(query('delete from entity_revisions where id=$1', [approved]), { code: '23514' });
});
