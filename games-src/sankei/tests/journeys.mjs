import { Run } from "../src/core/run.ts";
import { tiers } from "../src/data/difficulty.ts";
import { vaelan } from "../src/entities/character.ts";
import assert from "node:assert/strict";
// Rota fixa sem mortalidade para observar os marcos até o chefe final.
for (const tier of tiers.filter(
  (t) => !process.argv[2] || t.id === Number(process.argv[2]),
)) {
  let seed = 403;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const g = new Run(undefined, true, vaelan, tier);
  g.god = true;
  const moments = [];
  while (g.time < 1500 && g.state !== "win") {
    if (g.state === "assimilate") {
      moments.push(Math.floor(g.time));
      g.arc.learn(g, 0);
    } else if (g.state === "chest") g.next();
    else if (g.state === "level") {
      const score = (i) =>
        i < 6 ? 20 - g.l[i] : g.hero.recipes.includes(i) ? 10 : 0;
      const best = g.picks.reduce((x, y) => (score(x) > score(y) ? x : y));
      g.choose(g.picks.indexOf(best));
    } else {
      assert.equal(g.state, "play");
      if (g.res === 100) g.transform();
      g.step(1 / 60, Math.cos(g.time * 0.7), Math.sin(g.time * 0.7));
    }
  }
  console.log(
    tier.name,
    JSON.stringify({
      state: g.state,
      time: Math.floor(g.time),
      kills: g.kills,
      elites: g.elites,
      level: g.xp.level,
      moments,
      forms: g.forms,
      potions: g.potions,
      evolutions: g.evolved.filter(Boolean).length,
    }),
  );
  assert(moments.length <= 5);
  if (g.state === "win") assert.equal(g.arc.terrain.active.length, 0);
}
