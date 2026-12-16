import { max } from "../data/skills";
import { hinako } from "../entities/character";
export function poolFor(
  levels: number[],
  c = hinako,
  banned = new Set<number>(),
) {
  return levels.flatMap((l, i) =>
    c.ids[i] &&
    !banned.has(i) &&
    l < max(i) &&
    (i < 6 || l || levels.slice(6).filter(Boolean).length < 6)
      ? [i]
      : [],
  );
}
export function choices(
  levels: number[],
  random = Math.random,
  c = hinako,
  banned = new Set<number>(),
  exclude: number[] = [],
  limit = 3,
) {
  let pool = poolFor(levels, c, banned).filter((i) => !exclude.includes(i));
  const picks: number[] = [];
  while (picks.length < limit && pool.length) {
    const favored = pool.filter((i) => levels[i] || i < 6);
    const source = favored.length && random() < 0.5 ? favored : pool;
    const i = source[Math.floor(random() * source.length)];
    picks.push(i);
    pool = pool.filter((x) => x !== i);
  }
  return [...picks, ...[14, 15, 16].filter((i) => !exclude.includes(i))].slice(
    0,
    limit,
  );
}
