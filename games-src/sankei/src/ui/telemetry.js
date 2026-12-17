import { stats } from "../entities/character";
import { profile, categories } from "../systems/ascension";
import { max } from "../data/skills";
import { lore } from "../data/wanderer";
import { numberBR } from "./number";
import { memories } from "../data/storm";
const fmt = { format: (n) => numberBR(Math.round(n * 100) / 100) };
const num = (n) => fmt.format(n),
  pct = (v) => num(100 * v) + "%";
export const hudModes = ["Automático", "Compacto", "Expandido"];
export const keys = ["H", "J", "K", "U", "V"];
export function expanded(o, page) {
  return (
    o.hudStats &&
    (o.hudMode === 2 ||
      (o.hudMode === 0 &&
        ["level", "skills", "stats", "chest", "assimilate", "book"].includes(
          page,
        )))
  );
}
export function effective(g) {
  const s = g.s,
    armor = s.armor;
  return [
    ["Vida", num(Math.ceil(g.hp)) + " / " + num(s.max)],
    ["Regeneração", num(s.regen) + "/s"],
    [
      "Armadura",
      armor,
      "Subtrai armadura após resistência. O restante usa o fator 100 ÷ (100 + 3 × armadura), com mínimo de 1.",
    ],
    ["Resistência", pct(g.resist), "Redução aplicada antes da armadura."],
    [
      "Escudo",
      g.shield + (!g.form && g.storm?.guard ? Math.ceil(g.storm.guard.hp) : 0),
    ],
    [
      "Movimento",
      num(g.movement),
      g.snare > 0 ? "Teia ativa · 60% da velocidade" : "Unidades por segundo",
    ],
    [
      "Dano",
      pct(s.damage),
      "Dano global antes de crítico, bônus por elemento e condições do alvo.",
    ],
    ["Chance crítica", pct(s.crit)],
    ["Dano crítico", num(s.critPower) + "×"],
    [
      "Frequência",
      num(1 / s.cd) + "×",
      "Inverso do tempo de recarga efetivo. Inclui frequência, recarga e buffs.",
    ],
    [
      "Recarga",
      pct(1 - s.cd),
      "Redução total do intervalo entre conjurações. Piso de 28% do tempo original.",
    ],
    ["Multiplicidade", "+" + s.mult],
    ["Vel. projéteis", pct(s.projectile)],
    ["Área", pct(s.area)],
    ["Duração", pct(s.duration)],
    [
      "Magnetismo",
      g.magnet > 0 ? "Total" : num(g.pickupRange),
      "Raio normal de coleta de experiência. O primeiro nível recebe alcance extra.",
    ],
    ["Sorte", pct(s.luck)],
    [
      "Experiência",
      pct(s.xp),
      "Multiplicador do personagem. No Turbo os fragmentos comuns valem o dobro.",
    ],
    [
      "Jade",
      pct(g.jadeFactor),
      "Dificuldade, Prosperidade e modo sobre a base. Prêmios de conquistas ficam fora.",
    ],
    ["Carga", pct(g.chargeRate), "Ganho de carga antes de bônus condicionais."],
    ["Retornos", g.revives],
    ["Atualizar", g.uses.reroll],
    ["Pular", g.uses.skip],
    ["Banir", g.uses.ban],
    ...(g.storm
      ? [
          [
            "Duas Consciências",
            g.storm.surge ? num(g.storm.surge) + " s" : "—",
          ],
          [
            "Aquela que Dorme",
            pct(
              (g.form ? 0.03 : 0.05) *
                Math.min(9, Math.floor(10 * (1 - g.hp / s.max) + 1e-8)),
            ),
          ],
          ["Herdeira", g.form ? "Lâmina" : "Raio"],
        ]
      : []),
    ...(g.mo
      ? [
          ["Percepção", num(g.targetRange)],
          [
            "Disciplina",
            g.mo.ready
              ? "Pronta"
              : g.mo.lock > 0
                ? num(g.mo.lock) + " s"
                : "Livre",
          ],
        ]
      : []),
  ];
}
// Compara etapas reais da construção apenas durante a inspeção do atributo.
export function composition(g, label) {
  const prop = {
    Dano: "damage",
    Área: "area",
    Frequência: "cd",
    Recarga: "cd",
    Movimento: "speed",
    Armadura: "armor",
    Experiência: "xp",
    Duração: "duration",
    "Vel. projéteis": "projectile",
  }[label];
  if (!prop) return "";
  const empty = g.l.map(() => 0);
  const show = (v) =>
    label === "Frequência"
      ? num(1 / v) + "×"
      : prop === "cd"
        ? pct(1 - v)
        : ["armor", "speed"].includes(prop)
          ? num(v)
          : pct(v);
  const base = stats(g.b, g.l, g.form > 0, g.hero, !!g.storm?.surge, g.hp);
  g.arc?.adjust({ s: base, xp: g.xp });
  const steps = [
    [
      "Base e talentos",
      stats(
        g.b.map(() => 0),
        empty,
        false,
        g.hero,
      )[prop],
    ],
    ["Bênçãos", stats(g.b, empty, false, g.hero)[prop]],
    ["Build", stats(g.b, g.l, false, g.hero)[prop]],
    [
      "Ultimate",
      stats(g.b, g.l, g.form > 0, g.hero, !!g.storm?.surge, g.hp)[prop],
    ],
    ["Talentos e domínio", base[prop]],
    ["Ascensão", g.s[prop]],
  ];
  if (prop === "speed") steps.push(["Teia", g.movement]);
  return steps
    .filter(([, v], i) => !i || steps[i - 1][1] !== v)
    .map(([k, v]) => k + " · " + show(v))
    .join("\n");
}
export function detail(g, i, l = g.l[i], extra = "") {
  const ev = !!g.evolved[i],
    m = g.s.mult;
  const p = profile(g, i, l, extra);
  if (g.storm)
    return {
      p,
      cd: p.cd * g.s.cd,
      count: p.count,
      remaining: Math.max(0, g.storm.cd[i]),
      damage: p.damage * g.s.damage,
    };
  const cd =
    g.mo && i === 2
      ? Math.max(p.cd * g.s.cd, p.duration * g.s.duration + 0.34)
      : Math.max(
          !g.arc && !g.mo && !g.fox && i === 1 ? 0.15 : 0,
          p.cd * g.s.cd,
        );
  const count = g.mo
    ? p.count
    : g.arc
      ? p.count + (i === 0 ? m : 0)
      : g.fox
        ? p.n + ([0, 4].includes(i) ? m : 0)
        : p.n + ([0, 1, 3].includes(i) ? m : 0);
  const remaining = g.mo
    ? g.mo.cd[i]
    : g.fox
      ? g.spirits.cd[i] * g.s.cd
      : g.arc
        ? g.arc.cd[i]
        : g.skills.cd[i];
  return {
    cd,
    count,
    remaining,
    damage:
      p.damage *
      g.s.damage *
      (!g.mo && !g.arc && !g.fox && ev ? (i === 3 ? 1.2 : 1.45) : 1),
    p,
  };
}
export function recipe(g, i) {
  const j = i < 6 ? i : g.hero.recipes.indexOf(i);
  if (j < 0) return "";
  const needed = g.hero.recipes[j];
  return (
    g.hero.evo[j] +
    " · " +
    g.aspect.skills[j] +
    " 8 + " +
    g.aspect.skills[needed] +
    " + baú"
  );
}
export function tooltip(g, i) {
  const h = g.aspect,
    l = g.l[i],
    ev = g.evolved[i];
  let lines = [
    ev ? h.evo[i] : h.skills[i],
    (i < 6 ? "Ofensiva" : "Equipamento") + " · Nv. " + l + "/" + max(i),
  ];
  const ranks = g.asc.ranks(i);
  if (ranks) {
    lines[1] =
      (i < 6 ? "Ofensiva" : "Equipamento") + " · Nv. " + num(g.asc.level(g, i));
    lines.push(
      "Convencional " + l + " · " + num(ranks) + " ascensões",
      g.asc.summary(i),
    );
  }
  if (i < 6) {
    const { cd, count, damage, p } = detail(g, i);
    lines.push(
      ev ? h.effects[i] : ranks ? "" : h.describe(i, l),
      "Dano nominal " +
        num(damage) +
        " · " +
        (g.hero.id === "hinako" && i === 1 ? "Intervalo" : "Recarga") +
        " " +
        num(cd) +
        " s",
    );
    if (count > 1) lines.push("Unidades por ativação · " + count);
    if (g.mo && i === 2)
      lines.push(
        "Canalização " +
          num(p.duration * g.s.duration) +
          " s · pulsos de 0,15 s",
      );
    if (g.mo && i === 3) lines.push(p.bounces + " ricochetes");
    if (ranks || g.storm) {
      const values = measurements(g, i);
      for (const key of categories(g, i))
        if (
          !["power", "rate", "multi", "bounce"].includes(key) &&
          !(key === "duration" && g.mo)
        )
          lines.push(values[key]);
    }
  } else {
    lines.push(h.describe(i, l));
    if (i >= 17) lines.push((g.storm ? memories : lore)[i - 17]);
  }
  lines.push(recipe(g, i));
  if (g.storm && i < 6)
    lines.push(
      i === 0
        ? "Velocidade acelera o raio ou o gesto do corte."
        : "A evolução e os bônus acompanham ambas as formas.",
    );
  return lines.filter(Boolean).join("\n");
}
export function preview(g, i) {
  if (i >= 14 && i <= 16) return "";
  if (i < 6) {
    const { damage, count, cd } = detail(g, i, g.l[i] + 1);
    return `${num(damage)} dano · ${num(cd)} s${count > 1 ? " · ×" + count : ""}`;
  }
  const levels = g.l.slice();
  levels[i]++;
  const after = stats(g.b, levels, g.form > 0, g.hero, !!g.storm?.surge, g.hp);
  g.arc?.adjust({ s: after, xp: g.xp });
  g.asc.adjust(after);
  const captions = {
    max: "Vida",
    resistance: "Resistência",
    damage: "Dano",
    cd: "Recarga",
    duration: "Duração",
    area: "Área",
    armor: "Armadura",
    regen: "Regen.",
    speed: "Movimento",
    xp: "XP",
    crit: "Crítico",
    reach: "Coleta",
    projectile: "Projéteis",
    charge: "Carga",
  };
  return Object.entries(captions)
    .filter(([k]) => after[k] !== g.s[k])
    .map(([k, name]) => {
      const print = (v) =>
        ["max", "speed", "armor", "reach", "regen"].includes(k)
          ? num(k === "speed" && g.snare > 0 ? v * 0.6 : v)
          : pct(k === "cd" ? 1 - v : v);
      return name + " " + print(g.s[k]) + " → " + print(after[k]);
    })
    .join(" · ");
}
export function measurements(g, i, extra = "") {
  const s = g.s,
    l = g.l[i];
  if (i >= 6) {
    const v = stats(g.b, g.l, g.form > 0, g.hero, !!g.storm?.surge, g.hp);
    g.arc?.adjust({ s: v, xp: g.xp });
    g.asc.adjust(v, { i, key: extra });
    return {
      electric: pct(v.damage),
      ren: num(v.armor),
      stormXP: pct(v.xp),
      stormCharge: pct(v.charge),
      vitality: num(v.max),
      damage: pct(v.damage),
      scale: pct(v.damage),
      haste: num(1 / v.cd) + "×",
      tempo: num(1 / v.cd) + "×",
      spread: pct(v.area),
      lasting: pct(v.duration),
      defense: num(v.armor),
      walk: num(v.speed * (g.snare > 0 ? 0.6 : 1)),
      xp: pct(v.xp),
      memory: pct(v.xp),
      critical: pct(v.crit),
      flight: pct(v.projectile),
      magnet: num(v.reach),
      charge: pct((g.arc?.charge ?? 1) * v.charge),
    };
  }
  const { p, damage, cd, count } = detail(g, i, l, extra);
  if (g.storm)
    return {
      power: num(damage) + " dano",
      rate: cd.toLocaleString("pt-BR", { maximumFractionDigits: 4 }) + " s",
      multi: num(count) + " manifestações",
      area: "Raio " + num(p.radius * s.area),
      chain: num(p.links) + (g.form ? " cortes" : " alvos"),
      range: "Alcance " + num(g.form && i === 0 ? p.radius * s.area : p.range),
      duration: num(p.duration * s.duration) + " s",
      speed: g.form
        ? "Preparo " + num(100 / p.velocity) + " ms"
        : "Velocidade " + num(p.speed * s.projectile),
    };
  const speed =
    g.mo || g.fox
      ? p.speed
      : g.arc
        ? 540 * p.velocity
        : [485, 2.2 + l * 0.26, 0, 330][i] * p.velocity;
  const radius =
    (p.radius ?? 0) *
    s.area *
    (g.arc && i === 1 ? 1 + 0.05 * g.arc.stacks[2] : 1);
  const duration =
    g.hero.id === "hinako"
      ? (i === 2 ? 1.65 : 1.4) * p.persistence
      : p.duration * (g.arc && i === 4 ? 1 + 0.05 * g.arc.stacks[3] : 1);
  return {
    power: num(damage) + " dano",
    rate: cd.toLocaleString("pt-BR", { maximumFractionDigits: 4 }) + " s",
    multi: num(count) + " unidades",
    area: g.mo
      ? "Arco " + num((p.angle * 180) / Math.PI) + "°"
      : "Raio " + num(radius),
    range: "Alcance " + num(p.range * (g.mo ? s.area : 1)),
    duration: num(duration * s.duration) + " s",
    speed:
      g.fox && i === 4
        ? "Queda " +
          (0.32 / ((s.projectile - 0.15) * p.velocity)).toLocaleString(
            "pt-BR",
            { maximumFractionDigits: 4 },
          ) +
          " s"
        : "Velocidade " + num(speed * s.projectile),
    pierce:
      "Alvos " +
      num(
        g.arc
          ? p.pierce
          : g.fox
            ? p.pierce + 1
            : (i === 0 ? Math.floor(l / 3) : 20) + 1 + p.extraPierce,
      ),
    control: "Repulsão " + num(g.arc ? (l >= 4 ? 74 : 42) * p.force : p.push),
    bounce: num(p.bounces) + " ricochetes",
  };
}
export function projection(g, c) {
  const { i, key } = c;
  return measurements(g, i)[key] + " → " + measurements(g, i, key)[key];
}
