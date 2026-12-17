import { PGlite } from "@electric-sql/pglite";
import { readFileSync as read } from "node:fs";
export const alice = "10000000-0000-4000-8000-000000000001",
  bob = "20000000-0000-4000-8000-000000000002";
export async function database({ legacy = false } = {}) {
  const db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 insert into auth.users values ('${alice}'),('${bob}');`);
  for (const name of [
    "20261217000100_hall",
    "20261217000200_catalog",
    ...(legacy ? [] : ["20261217000300_clarity"]),
  ])
    await db.exec(read("supabase/migrations/" + name + ".sql", "utf8"));
  const rpc = (action, body = {}, who = alice) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('test.uid',$1,true)", [who]);
      await tx.exec("set local role authenticated");
      return (
        await tx.query("select public.survivors($1,$2::jsonb) as result", [
          action,
          JSON.stringify(body),
        ])
      ).rows[0].result;
    });
  return { db, rpc };
}
export const config = {
  version: "0.8.1",
  rules: "sankei-1",
  tier: 1,
  hero: "hinako",
  mode: "normal",
  category: "free",
  map: "santuario",
  debug: false,
  blessed: false,
};
export const base = {
  ms: 2000,
  level: 1,
  kills: 4,
  bosses: 0,
  elites: 0,
  damage: 560,
  jade: 12,
  victory: false,
  ascended: false,
  revivals: 0,
  build: {
    banned: [],
    forms: 0,
    redKills: 0,
    knowledge: [],
    items: { ofuda: { base: 1, mods: {}, evolved: false } },
  },
};
