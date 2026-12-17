import { score } from "../hall/client";
import { cost, catalog } from "../data/meta";
import { entry, type Save } from "../storage/save";
import { recordKey, tiers } from "../data/difficulty";
import { roster } from "../entities/character";
export function known(s: Save, i: number) {
  return !!roster[i] && (!roster[i].secret || s.unlocked[i] === 1);
}
export function reveal(s: Save, i: number, code: string) {
  const secret = roster[i]?.secret;
  if (!secret || known(s, i) || secret.method !== "code" || !secret.match(code))
    return false;
  s.unlocked[i] = 1;
  if (!s.awards[secret.award]) {
    s.awards[secret.award] = 1;
    s.jade += 20;
  }
  return true;
}
import type { Run } from "../core/run";
export function buy(s: Save, i: number) {
  if (!Number.isInteger(i) || !catalog[i]) return false;
  const price = cost(s.bless[i], i);
  if (s.jade < price || s.bless[i] >= catalog[i].max) return false;
  s.jade -= price;
  s.bless[i]++;
  return true;
}
export function refund(s: Save) {
  s.bless.forEach((l, i) => {
    while (l > 0) s.jade += cost(--l, i);
    s.bless[i] = 0;
  });
}
export function defeatRate(t: number) {
  return Math.min(1, t <= 60 ? t / 80 : 0.75 + (t - 60) / 240);
}
export function settle(
  s: Save,
  g: Run,
  reason: "leave" | "restart" | "end" = "end",
) {
  if (g.settled || g.debug) return;
  g.settled = true;
  const completed = reason === "end" && g.finished,
    win = completed && g.state === "win";
  if (completed) {
    s.runs++;
    s.wins += +win;
    s.seconds += Math.floor(g.time);
  }
  s.elites += g.elites;
  s.forms += g.forms;
  g.seen.forEach((x, i) => {
    s.seen[i] ||= x;
    s.kills[i] += g.killed[i];
  });
  const sage = g.arc;
  if (sage) {
    s.resonance += sage.resonant;
    s.echoes += sage.echoes;
    s.echoDamage += sage.extraDamage;
    sage.stacks.forEach((n: number, i: number) => (s.knowledge[i] += n));
  }
  s.potions += g.potions;
  const storm = g.storm;
  if (storm) {
    s.akaneKills += storm.kills;
    s.akaneSeconds += Math.floor(storm.seconds);
    s.awakenings += g.forms;
    storm.damage.forEach((v: number, i: number) => (s.kimiDamage[i] += v));
    g.evolved.forEach((v, i) => (s.kimiEvos[i] += +v));
  }
  g.l.forEach((l, i) => {
    if (!g.hero.ids[i]) return;
    const dest =
      storm && (i < 6 || i >= 17)
        ? s.kimiFound
        : g.mo && (i < 6 || i >= 17)
          ? s.moFound
          : i >= 6
            ? s.found
            : sage
              ? s.sageFound
              : g.fox
                ? s.foxFound
                : s.found;
    dest[i] = Math.max(dest[i], l);
  });
  g.damage.forEach((d, i) => {
    if (storm) return;
    if (g.mo) {
      s.moDamage[i] += d;
      if (i < 4) s.moEvos[i] += +g.evolved[i];
      return;
    }
    if (!g.fox && !sage && i >= 6) return;
    (sage ? s.sageDamage : g.fox ? s.foxDamage : s.damage)[i] += d;
    if (i < 6)
      (sage ? s.sageEvos : g.fox ? s.foxEvos : s.evos)[i] += +g.evolved[i];
  });
  const kills = s.kills.reduce((a, b) => a + b, 0);
  const peak = g.asc.peak(g);
  const tests = [
    completed,
    kills >= 100,
    kills >= 1000,
    g.time >= 300,
    g.time >= 600,
    g.xp.level >= 10,
    g.xp.level >= 30,
    g.evolved.some(Boolean),
    !storm && !g.mo && !g.fox && !sage && g.forms,
    g.killed[8],
    g.killed[9],
    win,
    g.l.slice(0, 6).every(Boolean),
    s.elites >= 10,
    false,
    g.fox && completed,
    g.fox && g.forms,
    g.fox && g.l.slice(0, 6).every((x) => x === 8),
    g.fox && g.evolved.every(Boolean),
    win && g.tier.id === 2,
    win && g.tier.id === 3,
    win && g.tier.id === 4,
    win && g.fox && g.tier.id === 4,
    sage && completed,
    sage?.count,
    sage?.count === 5,
    s.resonance >= 100,
    sage && g.forms,
    sage && g.evolved.every(Boolean),
    win && sage && g.tier.id === 4,
    g.potions,
    g.turbo && completed,
    g.turbo && win,
    g.turbo &&
      win &&
      roster
        .slice(0, 3)
        .every(
          (h) =>
            h.id === g.hero.id ||
            tiers.some(
              (t) => s.records[recordKey(h.id, t.id, undefined, true)]?.wins,
            ),
        ),
    g.turbo && win && g.tier.id === 4,
    g.turbo && win && g.revivals === 0,
    g.turbo && g.evolved.length === 6 && g.evolved.every(Boolean),
    g.mo && completed,
    g.mo && g.l.slice(17, 21).every(Boolean),
    g.mo && g.evolved[0],
    g.mo && g.forms,
    g.mo && g.evolved.every(Boolean),
    g.mo && win && g.tier.id === 4,
    g.asc.unlocked,
    peak >= 10,
    peak >= 12,
    peak >= 15,
    g.asc.auto >= 25,
    g.asc.total >= 30,
    storm && completed,
    storm && g.forms,
    storm && g.forms >= 5,
    storm && g.evolved[0],
    storm && g.l.slice(17).every(Boolean),
    storm && g.evolved.every(Boolean),
    s.akaneKills >= 1000,
    storm && win && g.tier.id === 4,
  ];
  tests.forEach((x, i) => {
    if (x && !s.awards[i]) {
      s.awards[i] = 1;
      g.awards.push(i);
    }
  });
  if (!completed) {
    s.pendingAwards.push(...g.awards);
    g.jade = 0;
    return;
  }
  const r = (s.records[recordKey(g.hero.id, g.tier.id, undefined, g.turbo)] ??=
    entry());
  const damage = g.damage.reduce((a, b) => a + b, 0);
  if (Math.floor(g.time) > r.time) g.records.push("Tempo da categoria");
  if (g.kills > r.kills) g.records.push("Abates da categoria");
  s.totalAscensions += g.asc.total;
  s.highestItem = Math.max(s.highestItem, peak, g.asc.peak(g, true));
  s.bestAscensions = Math.max(s.bestAscensions, g.asc.total);
  if (g.asc.total) {
    r.ascendedRuns++;
    r.bestAscensions = Math.max(r.bestAscensions, g.asc.total);
  }
  const previousScore = r.score;
  r.runs++;
  r.wins += +win;
  r.losses += +!win;
  if (win && !r.first) r.first = Date.now();
  r.time = Math.max(r.time, Math.floor(g.time));
  r.kills = Math.max(r.kills, g.kills);
  r.level = Math.max(r.level, g.xp.level);
  r.damage = Math.max(r.damage, damage);
  r.score = Math.max(
    r.score,
    score({
      ms: Math.floor(g.time * 1000),
      kills: g.kills,
      elites: g.elites,
      bosses: g.bosses,
      damage,
      victory: win,
    }),
  );
  if (r.score > previousScore) r.scoreWithAscension = Number(g.asc.total > 0);
  if (!g.turbo) {
    if (g.xp.level > s.level) g.records.push("Nível");
    if (g.time > s.record) g.records.push("Tempo");
    if (g.kills > s.best) g.records.push("Exorcismos");
    s.best = Math.max(s.best, g.kills);
    s.record = Math.max(s.record, Math.floor(g.time));
    s.level = Math.max(s.level, g.xp.level);
  }
  g.base = Math.floor(
    (g.jade +
      g.progress / 12 +
      (g.kills + (g.turbo ? Math.max(0, g.kills - g.elites - g.bosses) : 0)) /
        (20 * Math.max(1, g.tier.spawn)) +
      g.elites * 4 +
      g.bosses * 25) *
      (win ? 1 : defeatRate(g.progress)),
  );
  g.victory = win ? 150 : 0;
  g.prizeJade = (s.pendingAwards.length + g.awards.length) * 20;
  s.pendingAwards = [];
  g.jade =
    Math.floor(
      ((g.base * g.tier.jade + g.victory) * (100 + g.s.prosperity)) /
        (g.turbo ? 200 : 100),
    ) + g.prizeJade;
  s.jade += g.jade;
}
