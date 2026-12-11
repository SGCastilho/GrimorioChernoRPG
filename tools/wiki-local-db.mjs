import { PGlite } from '@electric-sql/pglite';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { mockRepository } from '../api/_lib/wiki/mock-repository.mjs';

let ready;
const migration = (name) => readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8');
async function open() {
  const db = new PGlite(process.env.WIKI_LOCAL_DATA_DIR || undefined);
  const existing = (await db.query("select to_regclass('public.worlds') as table_name")).rows[0]
    .table_name;
  if (!existing) {
    await db.exec(`do $$ begin
      if not exists(select from pg_roles where rolname='anon') then create role anon; end if;
      if not exists(select from pg_roles where rolname='authenticated') then create role authenticated; end if;
      if not exists(select from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;
    end $$;`);
    await db.exec(await migration('20261209000100_wiki_foundation.sql'));
    for (const row of mockRepository().listAdminWorlds({ offset: 0, limit: 50 })) {
      await db.query(
        'insert into public.worlds(id,name,slug,description,status,updated_at) values($1,$2,$3,$4,$5,$6)',
        [row.id, row.name, row.slug, row.description, row.status, row.updated_at]
      );
    }
  }
  const advanced = await db.query("select to_regclass('public.revision_types') as installed");
  if (!advanced.rows[0].installed) {
    try {
      if (existing && process.env.WIKI_LOCAL_DATA_DIR)
        await rehearseUpgrade(db, process.env.WIKI_LOCAL_DATA_DIR);
      await applyEditorial(db);
    } catch (error) {
      await db.close();
      throw error;
    }
  }
  await db.exec('set role service_role');
  return db;
}
export function localDatabase() {
  return (ready ??= open());
}

async function legacyRecords(db) {
  const records = {};
  for (const table of [
    'worlds',
    'entity_types',
    'entities',
    'entity_revisions',
    'entity_private_notes'
  ]) {
    // A 6.2 acrescenta colunas apenas aos tipos. Inclui timestamps e ponteiros na comparação.
    const legacy =
      table === 'entity_types'
        ? "to_jsonb(t)-array['plural','description','icon','color','position','template_key','version']"
        : 'to_jsonb(t)';
    records[table] = (
      await db.query(`select count(*)::int as total,
      encode(sha256(convert_to(coalesce(string_agg((${legacy})::text,'' order by id),''),'UTF8')),'hex') as digest
      from public.${table} t`)
    ).rows[0];
  }
  return JSON.stringify(records);
}

async function applyEditorial(db) {
  const installed = await db.query("select to_regclass('public.wiki_visible_articles') as view_name");
  if (!installed.rows[0].view_name) await db.exec(await migration('20261210000100_functional_wiki.sql'));
  const filters = await db.query(
    "select to_regprocedure('public.wiki_catalog_page(text,text,text,text,text,text,integer,integer)') as rpc"
  );
  if (!filters.rows[0].rpc) await db.exec(await migration('20261210000200_wiki_catalog_filters.sql'));
  const before = await legacyRecords(db);
  await db.exec(await migration('20261210000300_advanced_entities.sql'));
  if (before !== (await legacyRecords(db)))
    throw Error('A conferência dos registros anteriores à 6.2 falhou.');
}

async function rehearseUpgrade(db, directory) {
  const backup = path.resolve(directory) + '.pre-620-' + Date.now() + '.tar.gz';
  const archive = await db.dumpDataDir('gzip', true);
  await writeFile(backup, Buffer.from(await archive.arrayBuffer()), { flag: 'wx', mode: 0o600 });
  const copy = new PGlite({ loadDataDir: new Blob([await readFile(backup)]) });
  try {
    if ((await legacyRecords(copy)) !== (await legacyRecords(db)))
      throw Error('A cópia diverge do banco local.');
    await applyEditorial(copy);
  } finally {
    await copy.close();
  }
}
