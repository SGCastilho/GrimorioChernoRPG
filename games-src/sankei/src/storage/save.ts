import { mixDefault } from "../audio/mixer";
import { presets } from "../impact/profiles";
import { achievements, catalog } from "../data/meta";
export const zero = (n: number): number[] => Array(n).fill(0);
import { roster } from "../entities/character";
import { tiers, recordKey } from "../data/difficulty";
export const entry = () => ({
  time: 0,
  level: 0,
  kills: 0,
  damage: 0,
  runs: 0,
  wins: 0,
  losses: 0,
  score: 0,
  first: 0,
  ascendedRuns: 0,
  bestAscensions: 0,
  scoreWithAscension: 0,
});
export const fresh = () => ({
  version: 8,
  kimiFound: zero(21),
  kimiEvos: zero(6),
  kimiDamage: zero(14),
  akaneKills: 0,
  akaneSeconds: 0,
  awakenings: 0,
  totalAscensions: 0,
  bestAscensions: 0,
  highestItem: 0,
  moFound: zero(21),
  moDamage: zero(7),
  moEvos: zero(4),
  pendingAwards: [] as number[],
  sageFound: zero(6),
  sageDamage: zero(7),
  sageEvos: zero(6),
  knowledge: zero(6),
  resonance: 0,
  potions: 0,
  echoes: 0,
  echoDamage: 0,
  unlocked: zero(roster.length),
  difficulty: 1,
  records: {} as Record<string, ReturnType<typeof entry>>,
  legacy: entry(),
  foxFound: zero(6),
  foxDamage: zero(7),
  foxEvos: zero(6),
  jade: 0,
  bless: zero(catalog.length),
  awards: zero(achievements.length),
  seen: zero(11),
  kills: zero(11),
  found: zero(14),
  evos: zero(6),
  damage: zero(6),
  runs: 0,
  wins: 0,
  seconds: 0,
  record: 0,
  level: 0,
  best: 0,
  elites: 0,
  forms: 0,
  options: {
    ...mixDefault,
    ...presets[1],
    master: 70,
    music: 50,
    sound: 70,
    quality: 2,
    density: 70,
    shake: true,
    numbers: true,
    flash: true,
    intensity: 75,
    opacity: 85,
    fps: false,
    hudMode: 0,
    ascNotices: true,
    hudScale: 100,
    hudOpacity: 65,
    hudStats: true,
    hudCooldown: true,
    hudTips: true,
    hudKey: 0,
  },
});
export type Save = ReturnType<typeof fresh>;
export const key = "sankei-blood-moon";
export function parse(raw: string): Save {
  const src = JSON.parse(raw),
    target = fresh();
  if (
    ![1, 2, 3, 4, 5, 6, 7, 8].includes(src?.version) ||
    !Number.isFinite(src.jade ?? src.coins)
  )
    throw Error("Arquivo de progresso inválido");
  if (src.version === 1) src.jade ??= src.coins;
  function safe(v: unknown, cap = 1e10) {
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > cap)
      throw Error("Dados fora dos limites");
    return Math.floor(v);
  }
  for (const k of Object.keys(target) as (keyof Save)[]) {
    if (k === "version" || src[k] === undefined) continue;
    if (k === "pendingAwards") continue;
    if (k === "difficulty") {
      target.difficulty = safe(src[k], tiers.length - 1);
      continue;
    }
    if (k === "records" || k === "legacy") {
      for (const key of k === "records"
        ? roster.flatMap((c) =>
            tiers.flatMap((t) => [
              recordKey(c.id, t.id),
              recordKey(c.id, t.id, undefined, true),
            ]),
          )
        : ["legacy"]) {
        if (src.version < 5 && key.endsWith("/turbo")) continue;
        const row = k === "legacy" ? src.legacy : src.records[key];
        if (!row) continue;
        const r = entry();
        for (const field of Object.keys(r) as (keyof typeof r)[])
          r[field] = safe(row[field] ?? 0, Number.MAX_SAFE_INTEGER);
        if (k === "legacy") target.legacy = r;
        else target.records[key] = r;
      }
      continue;
    }
    const t = target[k];
    if (Array.isArray(t)) {
      if (!Array.isArray(src[k])) throw Error("Lista inválida");
      if (
        k === "bless" &&
        (src[k].length > catalog.length || !src[k].every(Number.isInteger))
      )
        throw Error("Bênção inválida");
      const size =
        src.version < 5
          ? k === "bless"
            ? 8
            : k === "awards"
              ? 31
              : t.length
          : src.version === 5 && k === "awards"
            ? 37
            : src.version === 6 && k === "awards"
              ? 43
              : src.version === 7 && k === "awards"
                ? 49
                : t.length;
      t.forEach(
        (_, i) =>
          (t[i] = safe(
            i < size ? (src[k][i] ?? 0) : 0,
            k === "unlocked" || k === "awards"
              ? 1
              : k === "bless"
                ? catalog[i].max
                : k.endsWith("Found") || k === "found"
                  ? 8
                  : Number.MAX_SAFE_INTEGER,
          )),
      );
    } else if (typeof t === "number")
      Object.assign(target, { [k]: safe(src[k]) });
    else
      for (const name of Object.keys(t) as (keyof Save["options"])[]) {
        const v = src.options[name];
        if (typeof t[name] === typeof v)
          Object.assign(t, {
            [name]:
              typeof v === "boolean"
                ? v
                : safe(
                    v,
                    name === "quality"
                      ? 3
                      : name === "hudScale"
                        ? 125
                        : name === "hudMode"
                          ? 2
                          : name === "hudKey"
                            ? 4
                            : 100,
                  ),
          });
      }
  }
  target.options.hudScale = Math.max(75, target.options.hudScale);
  target.options.hudOpacity = Math.max(25, target.options.hudOpacity);
  if (src.version < 3)
    Object.assign(target.legacy, {
      time: target.record,
      level: target.level,
      kills: target.best,
      runs: target.runs,
      wins: target.wins,
      losses: Math.max(0, target.runs - target.wins),
    });
  if (src.version >= 5 && src.pendingAwards !== undefined) {
    const ids = src.pendingAwards;
    if (
      !Array.isArray(ids) ||
      new Set(ids).size !== ids.length ||
      ids.some((id: number) => !Number.isInteger(id) || !target.awards[id])
    )
      throw Error("Prêmios inválidos");
    target.pendingAwards = ids;
  }
  return target;
}
export function read() {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return parse(raw);
  } catch {
    try {
      localStorage.setItem(key + ".backup", localStorage.getItem(key) || "");
    } catch {}
  }
  return fresh();
}
export function write(data: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
