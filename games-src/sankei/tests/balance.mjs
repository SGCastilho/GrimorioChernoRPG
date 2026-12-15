import { Run } from "../src/core/run.ts";
import { tiers } from "../src/data/difficulty.ts";
import { roster, vaelan } from "../src/entities/character.ts";
import { performance } from "node:perf_hooks";

function simulate(hero, tier, build = [], seed = 21) {
  Math.random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const g = new Run(undefined, true, hero, tier);
  // Mesmo movimento e sem bênçãos. Teste de abertura e de estresse separados.
  const stress = build.length > 0;
  if (stress) {
    g.time = 900;
    g.director.boss = 2;
    g.director.elite = 935;
    g.god = true;
    g.l.fill(0);
    for (const i of build) {
      g.l[i] = 8;
      g.evolved[i] = true;
      g.l[hero.recipes[i]] = 3;
    }
    g.xp.level = 50;
    if (g.arc) {
      if (build[0] === 0) g.arc.stacks[0] = 5;
      else g.arc.stacks.fill(1, 0, 5);
      g.arc.count = 5;
      g.arc.essence = 80;
      g.arc.forceEcho = true;
    }
    g.refresh();
    g.res = 100;
    for (let j = 0; j < tier.cap; j++)
      g.director.spawn(g, j % 8, false, j * 2.4, 90 + (j % 430));
  }
  const start = performance.now();
  let frames = 0;
  while (g.time < (stress ? 930 : 150) && g.hp > 0 && frames < 14000) {
    if (g.state === "chest") g.next();
    if (g.state === "assimilate") g.arc.learn(g, 0);
    if (g.state === "level") {
      const picks = g.picks;
      const best = picks.reduce((x, y) => (priority(x) > priority(y) ? x : y));
      function priority(i) {
        return i < 6
          ? 100 - g.l[i] + (i === 0 ? 2 : 0)
          : i === 6
            ? 40
            : i === 10
              ? 30
              : 0;
      }
      g.choose(picks.indexOf(best));
      continue;
    }
    if (g.res >= 100) g.transform();
    g.step(1 / 60, Math.cos(g.time * 0.72), Math.sin(g.time * 0.72));
    frames++;
  }
  return {
    hero: hero.id,
    tier: tier.id,
    build: build.join(""),
    t: Math.round(g.time),
    hp: Math.round(g.hp),
    level: g.xp.level,
    kills: g.kills,
    damage: g.damage.reduce((a, b) => a + b),
    msPerStep: +((performance.now() - start) / frames).toFixed(3),
  };
}
console.table(tiers.flatMap((t) => roster.map((h) => simulate(h, t))));
console.table([
  ...roster.map((h) => simulate(h, tiers[4], [0, 1, 2, 3, 4, 5])),
  ...[
    [0, 3],
    [2, 4],
    [3, 4],
    [4, 5],
    [1, 3, 5],
    [1, 0, 2, 3, 4, 5],
  ].map((b) => simulate(vaelan, tiers[4], b)),
]);
