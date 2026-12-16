const names = [
  "Aprendiz",
  "Exorcista",
  "Caçador de Yokai",
  "Pesadelo",
  "Lua de Sangue",
];
export const corruption = [
  "",
  "I · Presságio",
  "II · Ascensão",
  "III · Eclipse",
  "IV · Lua Carmesim",
];
export const tiers = names.map((name, id) =>
  Object.freeze({
    id,
    name,
    subtitle: [
      "Apprentice",
      "Exorcist",
      "Yokai Hunter",
      "Nightmare",
      "Blood Moon",
    ][id],
    color: ["#86deb1", "#8acfff", "#ebc277", "#cb9dff", "#ff6479"][id],
    quote: [
      "Mesmo os espíritos mais jovens precisam encontrar seu caminho.",
      "Enfrente os espíritos e prove sua determinação.",
      "Somente aqueles que dominam seus poderes sobreviverão à noite.",
      "Os espíritos não conhecem piedade.",
      "Quando a lua sangra, até os deuses temem a noite.",
    ][id],
    trait: [
      "Mais cura • Avisos longos",
      "Elites com um afixo",
      "Combos • Elites duplas",
      "Cercos • Investidas duplas",
      "Corrupção crescente",
    ][id],
    hp: [0.8, 1.15, 1.5, 1.9, 2.4][id],
    damage: [0.7, 1.2, 1.6, 2.1, 2.75][id],
    speed: [0.9, 1, 1.08, 1.15, 1.22][id],
    spawn: [0.8, 1.25, 1.55, 1.9, 2.3][id],
    elite: [0.7, 1.2, 1.6, 2.1, 2.8][id],
    bossHP: [0.85, 1.25, 1.65, 2.1, 2.7][id],
    bossDamage: [0.75, 1.2, 1.5, 1.9, 2.4][id],
    frequency: [0.85, 1, 1.15, 1.25, 1.4][id],
    heal: [1.4, 1, 0.85, 0.65, 0.5][id],
    growth: [0.75, 1.15, 1.3, 1.55, 1.8][id],
    jade: [0.75, 1, 1.5, 2, 3][id],
    cap: [240, 340, 400, 460, 520][id],
    affixes: [0, 1, 2, 2, 3][id],
    special: [0, 0.07, 0.15, 0.22, 0.27][id],
    event: [94, 72, 62, 52, 46][id],
    warning: [1.36, 1, 0.96, 0.93, 0.9][id],
  }),
);
export type Tier = (typeof tiers)[number];
export const recordKey = (
  hero: string,
  level: number,
  map = "santuario",
  turbo = false,
) => [hero, map, level].join("/") + (turbo ? "/turbo" : "");
