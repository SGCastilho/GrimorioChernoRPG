import { cost } from "../data/meta";
import { entry, type Save } from "../storage/save";
import { recordKey } from "../data/difficulty";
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
  const price = cost(s.bless[i]);
  if (s.jade < price || s.bless[i] >= 5) return false;
  s.jade -= price;
  s.bless[i]++;
  return true;
}
export function refund(s: Save) {
  s.bless.forEach((l, i) => {
    while (l > 0) s.jade += cost(--l);
    s.bless[i] = 0;
  });
}
export function settle(s: Save, g: Run) {
  if (g.settled || g.debug) return;
  g.settled = true;
  const win = g.state === "win";
  s.runs++;
  s.wins += +win;
  s.seconds += Math.floor(g.time);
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
  g.l.forEach((l, i) => {
    const dest =
      i >= 6 ? s.found : sage ? s.sageFound : g.fox ? s.foxFound : s.found;
    dest[i] = Math.max(dest[i], l);
  });
  g.damage.forEach((d, i) => {
    if (!g.fox && !sage && i >= 6) return;
    (sage ? s.sageDamage : g.fox ? s.foxDamage : s.damage)[i] += d;
    if (i < 6)
      (sage ? s.sageEvos : g.fox ? s.foxEvos : s.evos)[i] += +g.evolved[i];
  });
  const kills = s.kills.reduce((a, b) => a + b, 0);
  const tests = [
    true,
    kills >= 100,
    kills >= 1000,
    g.time >= 300,
    g.time >= 600,
    g.xp.level >= 10,
    g.xp.level >= 30,
    g.evolved.some(Boolean),
    !g.fox && !sage && g.forms,
    g.killed[8],
    g.killed[9],
    win,
    g.l.slice(0, 6).every(Boolean),
    s.elites >= 10,
    false,
    g.fox && (win || g.state === "loss"),
    g.fox && g.forms,
    g.fox && g.l.slice(0, 6).every((x) => x === 8),
    g.fox && g.evolved.every(Boolean),
    win && g.tier.id === 2,
    win && g.tier.id === 3,
    win && g.tier.id === 4,
    win && g.fox && g.tier.id === 4,
    sage && (win || g.state === "loss"),
    sage?.count,
    sage?.count === 5,
    s.resonance >= 100,
    sage && g.forms,
    sage && g.evolved.every(Boolean),
    win && sage && g.tier.id === 4,
    g.potions,
  ];
  tests.forEach((x, i) => {
    if (x && !s.awards[i]) {
      s.awards[i] = 1;
      g.awards.push(i);
    }
  });
  const r = (s.records[recordKey(g.hero.id, g.tier.id)] ??= entry());
  const damage = g.damage.reduce((a, b) => a + b, 0);
  if (Math.floor(g.time) > r.time) g.records.push("Tempo da categoria");
  if (g.kills > r.kills) g.records.push("Abates da categoria");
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
    Math.floor(
      g.time * 2 +
        g.kills +
        g.elites * 25 +
        g.bosses * 500 +
        damage / 1000 +
        50000 * +win,
    ),
  );
  if (g.xp.level > s.level) g.records.push("Nível");
  if (g.time > s.record) g.records.push("Tempo");
  if (g.kills > s.best) g.records.push("Exorcismos");
  s.best = Math.max(s.best, g.kills);
  s.record = Math.max(s.record, Math.floor(g.time));
  s.level = Math.max(s.level, g.xp.level);
  g.base = Math.floor(
    (g.jade +
      g.time / 12 +
      g.kills / (20 * Math.max(1, g.tier.spawn)) +
      g.elites * 4 +
      g.bosses * 25) *
      (win ? 1 : Math.min(1, g.time / 240)),
  );
  g.victory = win ? 150 : 0;
  g.jade = Math.floor(g.base * g.tier.jade) + g.victory + g.awards.length * 20;
  s.jade += g.jade;
}
