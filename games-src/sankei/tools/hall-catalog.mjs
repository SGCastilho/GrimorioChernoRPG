import { roster } from "../src/entities/character.ts";
import { categories, rules } from "../src/systems/ascension.js";
import { max } from "../src/data/skills.ts";
import { writeFileSync } from "node:fs";
export const catalog = roster.map((hero) => {
  const items = {};
  hero.ids.forEach((id, index) => {
    if (!id) return;
    const mods = Object.fromEntries(
      categories({ hero, evolved: Array(6).fill(true) }, index).map((k) => [
        k,
        Math.min(Number.MAX_SAFE_INTEGER, rules[k].cap),
      ]),
    );
    items[id] = {
      index,
      max: max(index),
      pair: hero.ids[hero.recipes[index]],
      mods,
    };
  });
  return [hero.id, items];
});
export const sql =
  "-- Catálogo imutável das regras sankei-1\ninsert into hall.catalog(hero,items) values\n" +
  catalog
    .map(
      ([id, items]) =>
        "('" + id + "','" + JSON.stringify(items).replaceAll("'", "''") + "')",
    )
    .join(",\n") +
  ";\n";
if (process.argv[2] === "--write")
  writeFileSync("supabase/migrations/20261217000200_catalog.sql", sql);
