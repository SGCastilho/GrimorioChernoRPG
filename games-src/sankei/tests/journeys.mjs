import { Run } from "../src/core/run.ts";
import { tiers } from "../src/data/difficulty.ts";
import { settle } from "../src/systems/progress.ts";
import { fresh } from "../src/storage/save.ts";
import { catalog } from "../src/data/meta.ts";
import { roster, vaelan } from "../src/entities/character.ts";
import assert from "node:assert/strict";
// O argumento --survival habilita dano real e o catálogo completo.
const storm = process.argv.includes("--storm"),
  bare = process.argv.includes("--bare");
const ascend = process.argv.includes("--ascend");
const focus = process.argv.includes("--focus");
const survival = process.argv.includes("--survival");
const rank = process.argv.slice(2).find((x) => /^\d+$/.test(x));
for (const hero of storm
  ? roster.filter((h) => h.id === "kimi")
  : focus
    ? roster.slice(3, 4)
    : survival
      ? roster
      : [vaelan])
  for (const turbo of [false, true])
    for (const tier of tiers.filter(
      (t) => rank === undefined || t.id === Number(rank),
    )) {
      let seed = 403;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const g = new Run(
        survival && !bare ? catalog.map((c) => c.max) : undefined,
        false,
        hero,
        tier,
        turbo,
      );
      const bosses = [];
      let unlocked = null;
      g.god = !survival;
      const moments = [];
      while (g.time < 1500 && !g.finished) {
        if (g.state === "revive") g.revive();
        else if (g.state === "assimilate") {
          moments.push(Math.floor(g.time));
          g.arc.learn(g, 0);
        } else if (g.state === "chest") g.next();
        else if (g.state === "level") {
          if (g.asc.pending) {
            unlocked = [Math.floor(g.time), g.xp.level];
            g.choose(ascend ? 2 : 0);
            continue;
          }
          const score = (i) =>
            focus && g.hero.recipes.includes(i) && !g.l[i]
              ? 100
              : i < 6
                ? 20 - g.l[i]
                : g.hero.recipes.includes(i)
                  ? 10
                  : 0;
          if (
            focus &&
            g.l.slice(6).filter(Boolean).length < 4 &&
            !g.picks.some((i) => score(i) > 0)
          )
            g.reroll();
          const best = g.picks.reduce((x, y) => (score(x) > score(y) ? x : y));
          g.choose(g.picks.indexOf(best));
        } else {
          assert.equal(g.state, "play");
          if (g.res === 100) g.transform();
          if (g.director.boss > bosses.length)
            bosses.push([
              Math.round(g.time),
              g.xp.level,
              g.arc?.count ?? 0,
              g.evolved.filter(Boolean).length,
            ]);
          g.step(1 / 60, Math.cos(g.time * 0.7), Math.sin(g.time * 0.7));
        }
      }
      if (g.finished) settle(fresh(), g);
      console.log(
        tier.name,
        JSON.stringify({
          hero: hero.id,
          survival,
          mode: g.mode,
          jade: g.finished ? g.jade - g.prizeJade : null,
          bosses,
          state: g.state,
          time: Math.floor(g.time),
          kills: g.kills,
          elites: g.elites,
          level: g.xp.level,
          moments,
          unlocked,
          ascensions: g.asc.total,
          highest: g.asc.peak(g),
          forms: g.forms,
          akaneKills: g.storm?.kills,
          akaneTime: g.storm?.seconds,
          damage: g.storm?.damage,
          potions: g.potions,
          evolutions: g.evolved.filter(Boolean).length,
        }),
      );
      assert(moments.length <= 5);
      if (g.state === "win" && g.arc)
        assert.equal(g.arc.terrain.active.length, 0);
    }
