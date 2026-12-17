import { numberBR } from "../ui/number";
import { manifest } from "../data/storm";
import { max, power } from "../data/skills";
import { spell as spirit } from "../data/spirits";
import { spell as arcane } from "../data/vaelan";
import { technique } from "../data/wanderer";

export const paths = [
  {
    id: "standard",
    name: "Caminho da Eternidade",
    subtitle: "Oferendas",
    desc: "Escolha entre cura, jade ou carga de Ultimate a cada nível.",
  },
  {
    id: "manual",
    name: "Ascensão Ilimitada",
    subtitle: "Escolha manual",
    desc: "Pause a cada nível para fortalecer uma arte ou um equipamento.",
  },
  {
    id: "auto",
    name: "Ascensão do Destino",
    subtitle: "Escolha automática",
    desc: "Receba uma melhoria aleatória por nível sem interromper o combate.",
  },
];
// Nome, incremento, unidade, máximo de aquisições e peso no sorteio.
const rule = (name, step, unit = "%", cap = Infinity, weight = 10) => ({
  name,
  step,
  unit,
  cap,
  weight,
});
/** @type {Record<string,ReturnType<typeof rule>>} */
export const rules = {
  chain: rule("Encadeamento", 1, "", 4, 4),
  vitality: rule("Vida máxima", 2, "%", 12),
  electric: rule("Dano elétrico", 3),
  ren: rule("Armadura", 1, "", 4),
  stormXP: rule("Experiência", 3, "%", 18),
  stormCharge: rule("Carga de Ultimate", 2, "%", 10),
  power: rule("Potência", 5),
  area: rule("Expansão", 3, "%", 15),
  rate: rule("Frequência", 3, "%", 20),
  duration: rule("Persistência", 5, "%", 10),
  speed: rule("Velocidade", 5, "%", 6),
  range: rule("Alcance", 4, "%", 10),
  multi: rule("Multiplicidade", 1, "", 3, 1),
  pierce: rule("Perfuração", 1, "", 5, 4),
  bounce: rule("Ricochete", 1, "", 5, 4),
  control: rule("Repulsão", 5, "%", 6, 4),
  damage: rule("Dano global", 4),
  haste: rule("Frequência global", 3, "%", 10),
  spread: rule("Área global", 3, "%", 12),
  lasting: rule("Duração global", 5, "%", 8),
  defense: rule("Armadura", 1, "", 6),
  walk: rule("Movimento", 3, "%", 8),
  xp: rule("Experiência", 5, "%", 20),
  critical: rule("Chance crítica", 2, "%", 25),
  tempo: rule("Frequência global", 2, "%", 12),
  flight: rule("Vel. dos projéteis", 3, "%", 6),
  magnet: rule("Magnetismo", 2, "%", 20),
  scale: rule("Dano global", 2),
  memory: rule("Experiência", 2, "%", 20),
  charge: rule("Carga de Ultimate", 2, "%", 10),
};
export const equipment = {
  6: ["damage"],
  7: ["haste"],
  8: ["spread"],
  9: ["lasting"],
  10: ["defense"],
  11: ["walk"],
  12: ["xp"],
  13: ["critical"],
  17: ["tempo"],
  18: ["flight", "magnet"],
  19: ["scale", "lasting"],
  20: ["memory", "charge"],
};
// Cada arte admite potência. As demais categorias são opt-in.
export const compatibility = {
  kimi: [
    "area range speed rate multi",
    "chain range rate multi",
    "area rate multi",
    "area duration multi",
    "area duration rate multi",
    "area duration multi rate",
  ],
  hinako: [
    "rate speed multi pierce",
    "area speed multi",
    "area rate",
    "area rate speed multi pierce",
    "area rate",
    "area rate",
  ],
  okami: [
    "rate speed multi pierce area",
    "area rate control",
    "area range rate",
    "area duration",
    "area rate speed multi",
    "area rate control",
  ],
  vaelan: [
    "rate speed multi pierce duration area",
    "area rate control",
    "area rate",
    "area rate duration",
    "area rate duration",
    "area rate range",
  ],
  mo_feng: [
    "area range rate multi",
    "speed multi rate",
    "area duration range rate",
    "speed multi rate bounce",
  ],
};
export function categories(g, i) {
  if (g.hero.id === "kimi" && i >= 17)
    return (
      [
        ["electric"],
        ["ren", "lasting"],
        ["stormXP", "stormCharge"],
        ["vitality"],
      ][i - 17] ?? []
    );
  if (i >= 6) return equipment[i] ?? [];
  const list = compatibility[g.hero.id]?.[i];
  if (!list) return [];
  const keys = ["power", ...list.split(" ")];
  if (g.hero.id === "hinako" && g.evolved[i] && [2, 5].includes(i))
    keys.push("duration");
  return keys;
}
export function itemName(g, i) {
  return g.evolved[i] ? g.hero.evo[i] : g.aspect.skills[i];
}
export const value = (key, n = 1) =>
  "+" + numberBR(rules[key].step * n) + rules[key].unit;
export const label = (key, n = 1) => rules[key].name + " " + value(key, n);
export function weighted(pool, random = Math.random) {
  let n = random() * pool.reduce((sum, c) => sum + rules[c.key].weight, 0);
  return pool.find((c) => (n -= rules[c.key].weight) < 0) ?? pool.at(-1);
}
export function draw(pool, count = 3, keep = []) {
  const drawn = [],
    seen = new Set(keep.map((c) => c.i));
  while (pool.length && drawn.length < count) {
    const diverse = pool.filter((c) => !seen.has(c.i));
    const c = weighted(diverse.length ? diverse : pool);
    drawn.push(c);
    seen.add(c.i);
    pool = pool.filter((x) => x.id !== c.id);
  }
  return drawn;
}
// A mesma ficha alimenta a simulação, as prévias e a HUD.
export function profile(g, i, l = g.l[i], extra = "") {
  const ev = !!g.evolved[i],
    a = g.asc;
  const plus = (k) => a.count(i, k) + Number(k === extra),
    factor = (k) => 1 + (rules[k].step * plus(k)) / 100;
  const multi = plus("multi"),
    speed = factor("speed"),
    area = factor("area"),
    duration = factor("duration");
  if (g.storm) {
    const red = g.form > 0,
      p = manifest(i, l, ev, red);
    p.damage *= factor("power");
    p.cd = Math.max(0.09 / g.s.cd, p.cd / factor("rate"));
    p.radius *= area * (red && i === 0 ? factor("range") : 1);
    p.range *= factor("range") * (red ? 1 : 1.15);
    p.count += multi + g.s.mult;
    p.links += plus("chain");
    p.speed *= speed;
    p.velocity = speed;
    p.duration *= duration;
    return p;
  }
  const p = g.mo
    ? technique(i, l, ev, g.s.mult + multi)
    : g.arc
      ? arcane(i, l, ev)
      : g.fox
        ? spirit(i, l, ev)
        : power(i, l);
  p.damage *= factor("power");
  p.cd /= factor("rate");
  // Preserve as recargas originais. O piso só se aplica à frequência local adicional.
  if (plus("rate")) p.cd = Math.max(p.cd, 0.09 / g.s.cd);
  if (g.mo) {
    p.range *= factor("range");
    p.angle *= area;
    p.speed *= speed;
    p.duration *= duration;
    p.bounces += plus("bounce");
  } else {
    if (g.hero.id === "hinako" && i === 3) p.radius = 19;
    p.radius *= area;
    if (g.arc) {
      p.burn *= factor("power");
      p.range *= factor("range");
      p.count += multi;
    } else {
      p.n += multi;
      if (g.fox) {
        p.range *= factor("range");
        p.speed *= speed;
        p.push *= factor("control");
      } else if (ev && i === 1) p.n = 9 + multi;
      else if (ev && i === 3) p.n = 24 + multi;
    }
    if (p.duration) p.duration *= duration;
    if (p.pierce !== undefined) p.pierce += plus("pierce");
  }
  p.extraPierce = plus("pierce");
  p.velocity = speed;
  p.persistence = duration;
  p.force = factor("control");
  return p;
}
/** @returns {ReturnType<typeof power> & {velocity:number, persistence:number, extraPierce:number}} */
export const priestessProfile = (g, i) => profile(g, i);
/** @returns {ReturnType<typeof spirit> & {velocity:number}} */
export const spiritProfile = (g, i) => profile(g, i);
export class Ascension {
  mode = "normal";
  used = false;
  manual = 0;
  auto = 0;
  /** @type {Array<{i:number,key:string,id:string}>} */
  offers = [];
  banned = new Set();
  mods = new Map();
  /** @type {any} */
  notice = null;
  get total() {
    return this.manual + this.auto;
  }
  get pending() {
    return this.mode === "available";
  }
  get unlocked() {
    return this.mode !== "normal";
  }
  get picking() {
    return this.mode === "manual" && this.offers.length > 0;
  }
  count(i, k) {
    return this.mods.get(i)?.[k] ?? 0;
  }
  ranks(i) {
    return Object.values(this.mods.get(i) ?? {}).reduce((a, b) => a + b, 0);
  }
  level(g, i) {
    return g.l[i] + this.ranks(i);
  }
  peak(g, gear = false) {
    return Math.max(
      0,
      ...g.l.map((_, i) =>
        i >= 6 === gear && g.hero.ids[i] ? this.level(g, i) : 0,
      ),
    );
  }
  summary(i) {
    return Object.entries(this.mods.get(i) ?? {})
      .map(([k, n]) => label(k, n))
      .join(" · ");
  }
  // Atributos de equipamentos reaplicados somente sobre uma ficha recém-calculada.
  adjust(s, extra = null) {
    if (!this.total && !extra) return;
    const stacks = (i, k) =>
      this.count(i, k) + Number(extra?.i === i && extra.key === k);
    const b = (i, k) => (rules[k].step * stacks(i, k)) / 100;
    s.max += 2 * stacks(20, "vitality");
    s.damage += b(17, "electric");
    s.armor += stacks(18, "ren");
    s.duration += b(18, "lasting");
    s.xp += b(19, "stormXP");
    s.charge += b(19, "stormCharge");
    s.damage += b(6, "damage") + b(19, "scale");
    s.area += b(8, "spread");
    s.duration += b(9, "lasting") + b(19, "lasting");
    s.speed *= 1 + b(11, "walk");
    s.armor += stacks(10, "defense");
    s.xp += b(12, "xp") + b(20, "memory");
    s.crit += b(13, "critical");
    s.projectile += b(18, "flight");
    s.reach *= 1 + b(18, "magnet");
    s.charge += b(20, "charge");
    const boost = b(7, "haste") + b(17, "tempo");
    s.cd = Math.max(0.28, (s.cd * s.frequency) / (s.frequency + boost));
    s.frequency += boost;
  }
  pool(g) {
    const result = [];
    for (let i = 0; i < g.l.length; i++) {
      if (!g.hero.ids[i] || g.l[i] !== max(i) || g.banned.has(i)) continue;
      for (const key of categories(g, i)) {
        const id = i + "/" + key;
        if (this.banned.has(id) || this.count(i, key) >= rules[key].cap)
          continue;
        if (g.storm && ["duration", "rate"].includes(key) && i >= 3 && i < 6) {
          const p = profile(g, i);
          if (p.duration * g.s.duration >= p.cd * g.s.cd - 1e-6) continue;
        }
        if (key === "critical" && g.s.crit + 0.02 > 1 + 1e-8) continue;
        if (
          ["tempo", "haste"].includes(key) &&
          (g.s.cd * g.s.frequency) / (g.s.frequency + rules[key].step / 100) <
            0.28 - 1e-8
        )
          continue;
        if (key === "rate" || key === "multi") {
          const p = profile(g, i, g.l[i], key);
          const cd = p.cd * g.s.cd;
          if (key === "rate" && cd >= profile(g, i).cd * g.s.cd - 1e-8)
            continue;
          if (g.mo && i === 2 && cd < p.duration * g.s.duration + 0.34)
            continue;
          if (g.mo && i === 0 && cd / p.count < 1 / 30) continue;
        }
        if (key === "duration" && ((g.fox && i === 3) || (g.arc && i === 3))) {
          const p = profile(g, i);
          if (p.duration * g.s.duration >= p.cd * g.s.cd) continue;
        }
        result.push({ i, key, id });
      }
    }
    return result;
  }
  alternatives(g) {
    return this.pool(g).filter((c) => !this.offers.some((x) => x.id === c.id));
  }
  replace(g, index = -1) {
    const alternatives = this.alternatives(g);
    if (!alternatives.length) return false;
    const n = index < 0 ? Math.min(this.offers.length, alternatives.length) : 1;
    const start = Math.max(0, index);
    const keep = this.offers.filter((_, j) => j < start || j >= start + n);
    const picks = draw(alternatives, n, keep);
    if (index >= 0) this.banned.add(this.offers[index].id);
    this.offers.splice(start, n, ...picks);
    g.picks = this.offers.map((c) => c.i);
    return true;
  }
  add(g, c, automatic) {
    const mods = this.mods.get(c.i) ?? {};
    mods[c.key] = (mods[c.key] ?? 0) + 1;
    this.mods.set(c.i, mods);
    if (automatic) this.auto++;
    else this.manual++;
    if (c.i >= 6) g.refresh();
  }
  // O nível da escolha de caminho continua na fila até receber exatamente um prêmio.
  resolve(g) {
    this.offers = [];
    if (this.mode === "normal") {
      this.mode = "available";
      g.emit("ascUnlock");
      g.emit("ascPaths");
    }
    if (this.pending) {
      g.picks = [0, 1, 2];
      return;
    }
    if (this.mode === "auto") {
      let n = 0,
        last,
        rare = false;
      while (g.xp.queue > 0) {
        const c = weighted(this.pool(g));
        if (!c) break;
        this.add(g, c, true);
        g.xp.queue--;
        n++;
        last = c;
        rare ||= rules[c.key].weight === 1;
      }
      if (last) {
        const prev = this.notice;
        this.notice = {
          ...last,
          n: n + (prev && g.time - prev.start < 0.45 ? prev.n : 0),
          start: g.time,
          rank: this.level(g, last.i),
        };
        g.emit(rare ? "ascRare" : "ascAuto");
      }
      if (!g.xp.queue) {
        g.state = "play";
        g.picks = [];
        return;
      }
    }
    if (this.mode === "manual") this.offers = draw(this.pool(g));
    g.picks = this.offers.length ? this.offers.map((c) => c.i) : [14, 15, 16];
  }
  select(g, index) {
    const path = paths[index];
    if (!path || !this.unlocked) return false;
    if (this.pending) {
      if (g.state !== "level" || !g.xp.queue) return false;
      this.mode = path.id;
      if (path.id === "auto" || path.id === "manual") this.used = true;
      g.next();
    } else {
      if (g.state !== "play" || g.xp.queue) return false;
      this.mode = path.id;
      if (path.id === "auto" || path.id === "manual") this.used = true;
    }
    return true;
  }
}
