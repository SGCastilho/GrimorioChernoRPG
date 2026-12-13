import { max } from "../data/skills";
import { hinako } from "../entities/character";
export function choices(levels: number[], random = Math.random, c = hinako) {
  let pool = levels.flatMap((l, i) =>
    c.ids[i] &&
    l < max(i) &&
    (i < 6 || l || levels.slice(6).filter(Boolean).length < 6)
      ? [i]
      : [],
  );
  const picks: number[] = [];
  while (picks.length < 3 && pool.length) {
    const favored = pool.filter((i) => levels[i] || i < 6);
    const source = favored.length && random() < 0.5 ? favored : pool;
    const i = source[Math.floor(random() * source.length)];
    picks.push(i);
    pool = pool.filter((x) => x !== i);
  }
  return [...picks, 14, 15, 16].slice(0, 3);
}
