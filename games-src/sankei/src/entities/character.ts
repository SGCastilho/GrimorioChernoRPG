import * as m from "../data/skills";
import * as o from "../data/spirits";
const shared = [
  "magatama",
  "rosario",
  "leque",
  "sino",
  "manto",
  "sandalias",
  "perola",
  "amuleto",
];
export const hinako = {
  id: "hinako",
  name: "Shimizu Hinako",
  title: "Miko Exorcista",
  hp: 100,
  speed: 180,
  initial: 0,
  ids: [
    "ofuda",
    "kitsunebi",
    "barreira",
    "sakura",
    "exorcismo",
    "julgamento",
    ...shared,
  ],
  skills: m.skills,
  evo: m.evo,
  effects: m.effects,
  recipes: m.recipes,
  describe: m.description,
  talents: [] as string[][],
  special: {
    name: "Manifestação Yokai",
    time: 10,
    damage: 1.35,
    speed: 1.15,
    area: 1.25,
    cd: 0.75,
  },
  secret: null as null | {
    method: string;
    match: (code: string) => boolean;
    locked: string;
    animation: string;
    art: string;
    award: number;
  },
};
export type Character = typeof hinako;
export const okami: Character = {
  id: "okami",
  name: "Okami",
  title: "A Dançarina das Nove Caudas",
  hp: 85,
  speed: 190,
  initial: 0,
  ids: ["flame", "wind", "flash", "blast", "meteor", "blow", ...shared],
  skills: o.names,
  evo: o.evolutions,
  effects: o.effects,
  recipes: o.bonds,
  describe: o.describe,
  talents: o.talents,
  special: {
    name: "Foxen Spirit",
    time: 12,
    damage: 1.15,
    speed: 1.25,
    area: 1,
    cd: 1 / 1.5,
  },
  secret: {
    method: "code",
    match: (value) => value === "Boobs",
    locked: "shadow",
    animation: "awakening",
    art: "dancer",
    award: 14,
  },
};
import * as v from "../data/vaelan";
export const vaelan: Character = {
  id: "vaelan",
  name: "Vaelan",
  title: "O Sábio de Yuno",
  hp: 120,
  speed: 155,
  initial: 0,
  ids: [...v.ids, ...shared],
  skills: v.names,
  evo: v.evolutions,
  effects: v.effects,
  recipes: [6, 8, 9, 10, 7, 13],
  describe: v.describe,
  talents: v.talents,
  secret: null,
  special: {
    name: "Caligromancia Proibida",
    time: 15,
    damage: 1.3,
    speed: 1,
    area: 1.35,
    cd: 0.8,
  },
};
import * as w from "../data/wanderer";
export const moFeng: Character = {
  id: "mo_feng",
  name: "Mo Feng",
  title: "O Errante Cego",
  hp: 110,
  speed: 185,
  initial: 0,
  ids: [...w.arts, "", "", ...shared, "", "", "", ...w.gear],
  skills: w.names,
  evo: w.evo,
  effects: w.effects,
  recipes: [17, 18, 19, 20],
  describe: w.describe,
  talents: w.talents,
  secret: null,
  special: {
    name: "Silêncio do Dragão",
    time: 12,
    damage: 1.2,
    speed: 1.2,
    area: 1,
    cd: 1,
  },
};
export const roster = [hinako, okami, vaelan, moFeng];
import { bonus } from "../data/meta";
export function stats(b: number[], l: number[], form: boolean, c = hinako) {
  const s = form ? c.special : { damage: 1, speed: 1, area: 1, cd: 1 };
  const mo = c.id === "mo_feng",
    extra = (i: number) => (mo ? (l[i] ?? 0) : 0),
    frequency = 1 + 0.05 * extra(17) + (mo && form ? 0.35 : 0),
    sage = c.id === "vaelan",
    fox = c.id === okami.id,
    conduit = fox ? 0.03 * l.slice(0, 6).filter(Boolean).length : 0;
  return {
    frequency,
    mult: bonus(b, "multi") + (mo && form ? 1 : 0),
    charge: 1 + 0.04 * extra(20) + bonus(b, "charge") / 100,
    prosperity: bonus(b, "jade"),
    critPower: 2 + bonus(b, "precision") / 100,
    max: c.hp + b[0] * 8,
    damage: sage
      ? 1.15 + (form ? 0.3 : 0) + b[1] * 0.05 + l[6] * 0.12
      : (1 + (mo ? 0.05 : 0) + 0.05 * extra(19) + b[1] * 0.05 + l[6] * 0.12) *
        s.damage,
    armor: (sage ? 2 : mo ? 1 : 0) + b[2] + 2 * l[10],
    speed:
      c.speed * (1 + 0.04 * b[3] + 0.08 * l[11]) * s.speed * (fox ? 1.1 : 1),
    xp: 0.05 * extra(20) + (sage ? 1.1 : 1) + 0.05 * b[4] + 0.14 * l[12],
    crit: 0.05 + 0.02 * b[5] + 0.05 * l[13],
    reach: (105 + 12 * b[6]) * (1 + 0.05 * extra(18)),
    cd: Math.max(
      0.28,
      ((1 - 0.03 * b[7] - 0.06 * l[7] - (fox ? 0.1 : mo ? 0.05 : 0)) * s.cd) /
        ((1 + conduit) * frequency),
    ),
    area:
      bonus(b, "area") / 100 +
      (sage
        ? 1.2 + (form ? 0.35 : 0) + 0.1 * l[8]
        : (1 + 0.1 * l[8]) * s.area * (fox ? 1.1 : 1)),
    duration:
      0.05 * extra(19) +
      bonus(b, "duration") / 100 +
      (sage ? 1.15 : 1) +
      0.15 * l[9],
    regen: Math.min(1, l[10] * 0.2) + bonus(b, "regen"),
    luck: (fox ? 0.1 : 0) + bonus(b, "luck") / 100,
    projectile:
      0.08 * extra(18) +
      (fox ? 1.15 : mo ? 1.25 : 1) +
      bonus(b, "projectile") / 100,
    conduit,
  };
}
