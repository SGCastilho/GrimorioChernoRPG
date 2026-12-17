import assert from "node:assert/strict";
import { database, alice, bob, config, base } from "./hall-db.mjs";
import { sql } from "../tools/hall-catalog.mjs";
import { readFileSync } from "node:fs";
assert.equal(
  sql,
  readFileSync(
    "supabase/migrations/20261217000200_catalog.sql",
    "utf8",
  ).replaceAll("\r", ""),
);
// Reproduzir uma atualização com resultado homologado na versão anterior.
const old = await database({ legacy: true });
try {
  await old.rpc("rename", { name: "Memória" });
  const prior = { ...config, version: "0.8.0" };
  const session = (await old.rpc("start", prior)).id;
  const upload = { session, config: prior, summary: base };
  const receipt = await old.rpc("finish", upload);
  assert.equal(receipt.status, "visible");
  await old.db.exec(
    readFileSync("supabase/migrations/20261217000300_clarity.sql", "utf8"),
  );
  const row = (await old.rpc("board")).best;
  assert.equal(row.id, receipt.id);
  assert.equal(row.version, prior.version);
  assert.deepEqual(row.summary.build, base.build);
  assert.equal((await old.rpc("finish", upload)).retry, true);
  assert.ok((await old.rpc("start", config)).id);
} finally {
  await old.db.close();
}
const { db, rpc } = await database();
try {
  for (const query of [
    "select * from hall.players",
    "update hall.results set score=0",
    "select hall.moderate(null,'visible','teste')",
    "insert into hall.results(id) values(gen_random_uuid())",
  ])
    await assert.rejects(
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated;" + query);
      }),
      /permission denied/,
    );
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec("set local role anon;select public.survivors('profile')");
    }),
    /permission denied/,
  );
  await assert.rejects(rpc("profile", {}, ""), /not_authenticated/);
  for (const name of ["   ", "ab", "<script>", "Admin", "A\tB", "A".repeat(25)])
    assert.equal((await rpc("rename", { name })).error, "nickname");
  for (const id of [alice, bob])
    assert.equal(
      (await rpc("rename", { name: "  João  da Névoa " }, id)).nickname,
      "João da Névoa",
    );
  assert.equal((await rpc("profile")).nickname, "João da Névoa");
  for (const change of [
    { debug: true },
    { version: "9" },
    { version: "0.8.0" },
    { category: "competitive", blessed: true },
    { hero: "akane" },
    { tier: 6 },
  ])
    assert.ok((await rpc("start", { ...config, ...change })).error);
  const session = (await rpc("start", config)).id,
    body = { config, session, summary: base };
  assert.ok(session);
  assert.equal((await rpc("finish", body, bob)).error, "invalid_session");
  for (const change of [
    { damage: -1 },
    { ms: 900000 },
    { kills: "4" },
    { victory: true },
    { score: 1000 },
    {
      build: {
        ...base.build,
        items: { xxx: { base: 1, mods: {}, evolved: false } },
      },
    },
    {
      build: {
        ...base.build,
        items: { ofuda: { base: 8, mods: {}, evolved: true } },
      },
    },
  ])
    assert.ok(
      (await rpc("finish", { ...body, summary: { ...base, ...change } })).error,
    );
  assert.equal(
    (await rpc("finish", { ...body, config: { ...config, blessed: true } }))
      .error,
    "invalid_session",
  );
  const maxed = Object.fromEntries(
    [
      "ofuda",
      "kitsunebi",
      "barreira",
      "sakura",
      "exorcismo",
      "julgamento",
      "magatama",
      "rosario",
      "leque",
      "sino",
      "manto",
      "amuleto",
    ].map((id, i) => [
      id,
      {
        base: i < 6 ? 8 : 5,
        evolved: i < 6,
        mods: i === 0 ? { power: 500 } : {},
      },
    ]),
  );
  const endless = {
    ...base,
    ms: 870000,
    level: 578,
    damage: 52140000,
    ascended: true,
    build: { ...base.build, items: maxed },
  };
  const cfg = { ...config, category: "competitive" };
  const session2 = (await rpc("start", cfg)).id;
  await db.query(
    "update hall.sessions set started=now()-interval '15 minutes' where id=$1",
    [session2],
  );
  const extended = { config: cfg, session: session2, summary: endless };
  assert.equal(
    (await rpc("finish", { ...extended, summary: { ...endless, revivals: 1 } }))
      .error,
    "invalid_run",
  );
  assert.equal(
    (
      await rpc("finish", {
        ...extended,
        summary: { ...endless, ascended: false },
      })
    ).error,
    "invalid_progression",
  );
  assert.equal((await rpc("finish", extended)).position, 1);
  assert.equal(
    (await rpc("board", { category: "competitive", ascended: true })).best
      .skill,
    508,
  );
  const accepted = await rpc("finish", body);
  assert.equal(accepted.score, "8", JSON.stringify(accepted));
  assert.equal((await rpc("finish", body)).retry, true);
  assert.equal(
    (await rpc("finish", { ...body, summary: { ...base, kills: 3 } })).error,
    "duplicate",
  );
  assert.equal((await rpc("board")).best.pos, 1);
  assert.equal((await rpc("board", { tier: 2 })).total, 0);
  for (let i = 0; i < 11; i++) {
    const other = (await rpc("start", config, bob)).id;
    assert.equal(
      (
        await rpc(
          "finish",
          {
            ...body,
            session: other,
            summary: { ...base, damage: i === 0 ? 560 : 1000 + i * 1000 },
          },
          bob,
        )
      ).position,
      i ? 1 : 2,
    );
  }
  assert.equal(
    (await rpc("board", { period: "week", page: 1 })).rows.length,
    2,
  );
  assert.equal(
    (await rpc("board", { sort: "dps", period: "month" })).best.pos,
    11,
  );
  for (const sort of [
    "kills",
    "level",
    "damage",
    "skill",
    "ascensions",
    "score",
  ])
    assert.equal((await rpc("board", { sort })).total, 12);
  assert.ok((await rpc("board", { sort: "other" })).error);
  for (const command of ["hidden", "invalid", "visible"]) {
    await db.query("select hall.moderate($1,$2,$3)", [
      accepted.id,
      command,
      "revisão",
    ]);
    assert.equal((await rpc("board")).total, command === "visible" ? 12 : 11);
  }
  await db.query("select hall.moderate($1,'block','teste')", [bob]);
  assert.equal((await rpc("start", config, bob)).error, "blocked");
  assert.ok((await db.query("select * from hall.audit")).rows.length >= 4);
  await rpc("rename", { name: "Rosa" });
  assert.equal((await rpc("profile")).nickname, "Rosa");
  const review = await rpc("start", config);
  const suspect = await rpc("finish", {
    ...body,
    session: review.id,
    summary: { ...base, damage: Number.MAX_SAFE_INTEGER },
  });
  assert.equal(suspect.status, "review");
  assert.equal(suspect.position, null);
  await db.query(
    "update hall.players set requests=90,window_start=now() where player=$1",
    [alice],
  );
  assert.equal((await rpc("board")).error, "rate_limit");
  console.log(
    "SQL, perfis, sessões, RLS, filtros, paginação, empate e moderação OK",
  );
} finally {
  await db.close();
}
