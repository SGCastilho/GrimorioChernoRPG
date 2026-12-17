import { roster, akane } from "../entities/character";
import { profiles, elements } from "../impact/profiles";
export const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const musicNames = [
  "main-menu",
  "character-selection",
  "sanctuary",
  "stages/sankei",
  "bosses",
  "victory",
  "defeat",
];
export const groups = {
  music: "Músicas",
  ui: "Interface",
  skills: "Habilidades",
  hits: "Impactos",
  enemies: "Inimigos",
  ambient: "Ambiente",
  ultimates: "Ultimates",
  events: "Eventos especiais",
};
export const priority = {
  ui: 7,
  events: 7,
  ultimates: 6,
  music: 6,
  skills: 4,
  hits: 3,
  enemies: 2,
  ambient: 1,
};
export const list = [],
  skills = {},
  ultimate = {};
export const musicKey = (ctx) => "music/" + ctx + "/track";
const add = (dir, events, group, title, own = {}) => {
  for (const event of events.split(" "))
    list.push({
      id: dir + "/" + event,
      event,
      group,
      title,
      priority: priority[group],
      ...own,
    });
};
for (const ctx of musicNames) add("music/" + ctx, "track", "music", ctx);
for (const h of [...roster, akane]) {
  const hero = h === akane ? "akane" : h.id,
    root = "characters/" + slug(hero);
  skills[hero] = [];
  h.recipes.forEach((_, i) => {
    const path = root + "/skills/" + slug(h.skills[i]);
    skills[hero][i] = path;
    const p = profiles[hero][i],
      channel =
        (hero === "vaelan" && i === 3) || (hero === "mo_feng" && i === 2);
    const events = ["cast", p.event, "hit", "critical", "impact"];
    if (channel) events.push("start", "loop", "end");
    if (hero === "mo_feng" && i === 3) events.push("bounce");
    if (["kimi", "akane"].includes(hero) && i === 1) events.push("chain");
    if (["kimi", "akane"].includes(hero) && i === 4)
      events.push("shield-hit", "shield-break");
    for (const evolved of [false, true])
      add(
        path + (evolved ? "/evolution" : ""),
        events.join(" "),
        "skills",
        evolved ? h.evo[i] : h.skills[i],
        { hero, element: p.element, evolved, index: i },
      );
  });
  for (const event of ["movement", "damage", "death"])
    add(
      root + "/" + event,
      event === "movement" ? "step" : event,
      event === "movement" ? "ambient" : "events",
      h.name,
      { hero },
    );
  if (hero === "akane") {
    add(
      root + "/transformation/awakening",
      "transform",
      "ultimates",
      "Despertar de Akane",
      { hero },
    );
    add(
      root + "/transformation/return",
      "return",
      "ultimates",
      "Retorno de Kimi",
      { hero },
    );
  } else {
    ultimate[hero] = root + "/ultimate/" + slug(h.special.name);
    add(
      ultimate[hero],
      "activation hit critical impact",
      "ultimates",
      h.special.name,
      { hero },
    );
  }
}
add(
  "characters/vaelan/assimilation",
  "activation",
  "events",
  "Assimilação Arcana",
  { hero: "vaelan" },
);
for (const event of ["hover", "click", "confirm", "cancel"])
  add("sfx/ui/" + event, event, "ui", event);
for (const el of elements) add("sfx/combat/hits/" + el, "hit", "hits", el);
add("sfx/combat/hits", "hit", "hits", "Compartilhado");
add("sfx/combat/damage-player", "damage", "hits", "Dano recebido");
add("sfx/combat/shield", "shield-hit shield-break immune", "hits", "Proteção");
for (const type of [
  "common",
  "spectral",
  "physical",
  "corrupted",
  "elite",
  "miniboss",
  "boss",
])
  add(
    "sfx/enemies/" + type,
    "death" + (type.endsWith("boss") ? " activation" : ""),
    "enemies",
    type,
  );
for (const type of ["experience", "jade", "healing", "rare-items"])
  add("sfx/pickups/" + type, "pickup", "events", type);
for (const type of [
  "level-up",
  "evolution",
  "chest",
  "resurrection",
  "ascension",
  "achievement",
  "ranking",
])
  add("sfx/events/" + type, "activation", "events", type);
add("sfx/ambient", "loop", "ambient", "Santuário");
export const catalog = new Map(list.map((e) => [e.id, e]));
export function pathFor(h, i, ev, event) {
  const base = i === 6 ? ultimate[h === "akane" ? "kimi" : h] : skills[h]?.[i];
  return base + (ev && i !== 6 ? "/evolution" : "") + "/" + event;
}
export function fallbacks(id) {
  const e = catalog.get(id),
    all = [id],
    base = id.replace("/evolution/", "/");
  if (base !== id) all.push(base);
  if (!e) return all;
  if (["hit", "critical", "impact"].includes(e.event)) {
    if (e.event !== "hit")
      all.push(id.replace(/[^/]+$/, "hit"), base.replace(/[^/]+$/, "hit"));
    if (e.event === "critical") all.push("sfx/combat/hits/critical/hit");
    if (e.element) all.push("sfx/combat/hits/" + e.element + "/hit");
    all.push("sfx/combat/hits/hit");
  }
  if (e.event === "damage") all.push("sfx/combat/damage-player/damage");
  if (e.event.startsWith("shield")) all.push("sfx/combat/shield/" + e.event);
  if (id.startsWith("sfx/enemies/") && e.event === "death")
    all.push("sfx/enemies/common/death");
  return [...new Set(all)];
}
export const mapped = {
  tap: "sfx/ui/hover/hover",
  ok: "sfx/ui/click/click",
  confirm: "sfx/ui/confirm/confirm",
  cancel: "sfx/ui/cancel/cancel",
  xp: "sfx/pickups/experience/pickup",
  jade: "sfx/pickups/jade/pickup",
  heal: "sfx/pickups/healing/pickup",
  potion: "sfx/pickups/rare-items/pickup",
  learn: "characters/vaelan/assimilation/activation",
  awakenRed: "characters/akane/transformation/awakening/transform",
  awakenBlue: "characters/akane/transformation/return/return",
  boss: "sfx/enemies/boss/activation",
};
for (const [key, dir] of Object.entries({
  level: "level-up",
  evo: "evolution",
  vEvo: "evolution",
  chest: "chest",
  returnLife: "resurrection",
  achievement: "achievement",
  ranking: "ranking",
}))
  mapped[key] = "sfx/events/" + dir + "/activation";
export const hasSynth = (e) =>
  e.group === "music" ||
  Object.values(mapped).includes(e.id) ||
  ["hit", "critical", "cast", "death", "activation", "damage"].includes(
    e.event,
  );
export const resolve = (files, id) =>
  fallbacks(id).find((k) => files[k]?.length);
export function choose(files, prev, random) {
  const pool = files.length > 1 ? files.filter((f) => f.url !== prev) : files;
  let n = random() * pool.reduce((v, x) => v + x.weight, 0);
  return pool.find((x) => (n -= x.weight) < 0) ?? pool[0];
}
