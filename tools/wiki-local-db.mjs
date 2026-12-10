import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { mockRepository } from '../api/_lib/wiki/mock-repository.mjs';

let ready;
const migration = (name) => readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8');
async function open() {
  const db = new PGlite(process.env.WIKI_LOCAL_DATA_DIR || undefined);
  if (!(await db.query("select to_regclass('public.worlds') as table_name")).rows[0].table_name) {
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
  const installed=await db.query("select to_regclass('public.wiki_visible_articles') as view_name");
  if (!installed.rows[0].view_name) await db.exec(await migration('20261210000100_functional_wiki.sql'));
  const filters = await db.query("select to_regprocedure('public.wiki_catalog_page(text,text,text,text,text,text,integer,integer)') as rpc");
  if (!filters.rows[0].rpc) await db.exec(await migration('20261210000200_wiki_catalog_filters.sql'));
  await db.exec('set role service_role');
  return db;
}
export function localDatabase() {
  return (ready ??= open());
}
