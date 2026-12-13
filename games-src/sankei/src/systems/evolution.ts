import { hinako } from "../entities/character";
export const eligible = (l: number[], e: boolean[], c = hinako) =>
  c.recipes.findIndex(
    (p, i) => c.ids[i] && c.evo[i] && !e[i] && l[i] === 8 && l[p] > 0,
  );
