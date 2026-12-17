// Partidas reproduzíveis sem imortalidade. Entradas apenas pela API usual de jogo.
import { Run } from "../src/core/run.ts";
import { roster } from "../src/entities/character.ts";
import { tiers } from "../src/data/difficulty.ts";
import { catalog } from "../src/data/meta.ts";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

function steer(g) {
  // Recolhe os baús e fragmentos próximos e tenta escapar de cercos.
  const a = g.time * 0.79;
  let x = Math.cos(a),
    y = Math.sin(a),
    best = 0;
  for (const d of g.drops) {
    const dx = d.x - g.x,
      dy = d.y - g.y,
      r = Math.hypot(dx, dy);
    if (r < 12 || r > 500) continue;
    const score =
      (d.kind === 1
        ? 100
        : d.kind === 2 && g.hp < g.s.max * 0.6
          ? 50
          : d.kind === 3
            ? 15
            : d.kind
              ? 4
              : 1) / r;
    if (score > best) {
      best = score;
      x = Math.cos(a) + (dx / r) * (score > 0.09 ? 3 : 0.55);
      y = Math.sin(a) + (dy / r) * (score > 0.09 ? 3 : 0.55);
    }
  }
  for (const group of [g.mobs, g.hazards, g.shots.list]) {
    for (const e of group) {
      if (e.hp <= 0 || (group === g.shots.list && e.k >= 0)) continue;
      const dx = g.x - e.x,
        dy = g.y - e.y,
        dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const r = e.r + (group === g.hazards ? 40 : e.boss ? 125 : 65);
      if (dist < r) {
        const w = (4 * (1 - dist / r)) / dist;
        x += dx * w;
        y += dy * w;
      }
    }
  }
  return [x, y];
}

function run(hero, tier, turbo, profile, seed) {
  let rand = seed;
  Math.random = () =>
    (rand = (Math.imul(1664525, rand) + 1013904223) >>> 0) / 4294967296;
  const blessings = catalog.map((c, i) =>
    profile === 2 ? c.max : profile && [0, 1, 2, 8, 9].includes(i) ? 1 : 0,
  );
  const g = new Run(blessings, false, hero, tier, turbo);
  let x = 0,
    y = 0,
    steps = 0,
    first = null,
    peak = 0,
    queued = 0;
  // Identificar a origem de derrotas sem instrumentar a versão distribuída.
  let fatal = null;
  const hurt = g.hurt.bind(g);
  g.hurt = (damage) => {
    const alive = g.hp > 0;
    hurt(damage);
    if (alive && !g.hp && g.state !== "revive") {
      fatal = new Error().stack.split("\n")[2].trim().split(/[\\/]/).at(-1);
    }
  };
  const start = performance.now();
  const samples = [];
  let labelPeak = 0,
    fxPeak = 0,
    channelFrames = 0,
    peakHeap = 0;
  while (!g.finished && g.time < 1500) {
    assert.ok(++steps < 110000);
    if (g.state === "level") {
      if (g.asc.pending) {
        g.choose(2);
        continue;
      }
      const value = (i) =>
        i === 0
          ? 100
          : i === 6 || i === 10
            ? 90
            : i < 6
              ? 55 + g.l[i]
              : hero.recipes.includes(i)
                ? g.l[i]
                  ? 12
                  : 50
                : i === 8
                  ? 40
                  : 1;
      const pick = g.picks.reduce((a, b) => (value(a) >= value(b) ? a : b));
      g.choose(g.picks.indexOf(pick));
    } else if (g.state === "chest") {
      if (g.evolved.some(Boolean)) first ??= Math.floor(g.time);
      g.next();
    } else if (g.state === "revive") g.revive();
    else if (g.state === "assimilate") g.arc.learn(g, 0);
    else {
      assert.equal(g.state, "play");
      if (g.res >= 100) g.transform();
      if (g.frame % 6 === 0) [x, y] = steer(g);
      const at = performance.now();
      g.step(1 / 60, x, y);
      samples.push(performance.now() - at);
      labelPeak = Math.max(labelPeak, g.clarity.labels.active.length);
      fxPeak = Math.max(fxPeak, g.feedback.active.length);
      if (g.mo?.channel) channelFrames++;
      if (steps % 600 === 0)
        peakHeap = Math.max(peakHeap, process.memoryUsage().heapUsed);
      peak = Math.max(peak, g.mobs.length);
      queued = Math.max(queued, g.xp.queue);
    }
  }
  const ms = Math.round(performance.now() - start);
  samples.sort((a, b) => a - b);
  assert.ok(labelPeak <= 64 && fxPeak <= 540 + g.feedback.opt.fxLimit);
  return {
    hero: hero.id,
    tier: tier.id,
    turbo,
    profile,
    seed,
    state: g.finished ? g.state : "timeout",
    seconds: Math.floor(g.time),
    level: g.xp.level,
    kills: g.kills,
    first,
    evolutions: g.evolved.filter(Boolean).length,
    asc: g.asc.total,
    damage: g.damage.reduce((a, b) => a + b, 0),
    fatal,
    skills: g.l,
    forms: g.forms,
    akaneSeconds: g.storm?.seconds,
    channelSeconds: g.mo ? channelFrames / 60 : undefined,
    p95Step: samples[Math.floor(samples.length * 0.95)],
    peakHeap,
    labelPeak,
    fxPeak,
    knowledge: g.arc?.count,
    peak,
    queued,
    ms,
  };
}
const original = Math.random;
try {
  const full = process.argv.includes("--matrix");
  const mo = process.argv.includes("--mo");
  for (const tier of full
    ? [tiers[1], ...tiers.filter((t) => t.id !== 1)]
    : [tiers[1]])
    for (const profile of full ? [0, 1, 2] : [0])
      for (const seed of mo
        ? [403, 81, 17, 22, 38, 41, 49, 52]
        : tier.id === 1
          ? [403, 81]
          : [403])
        for (const hero of roster.filter((h) => !mo || h.id === "mo_feng"))
          for (const turbo of mo ? [false] : [true, false])
            console.log(JSON.stringify(run(hero, tier, turbo, profile, seed)));
} finally {
  Math.random = original;
}
