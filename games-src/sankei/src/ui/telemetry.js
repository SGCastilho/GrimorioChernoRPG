import { stats } from "../entities/character";
import { spell } from "../data/spirits";
import { spell as arc } from "../data/vaelan";
import { power, max } from "../data/skills";
import { technique, lore } from "../data/wanderer";
const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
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
    ["Vida", Math.ceil(g.hp) + " / " + s.max],
    ["Regeneração", num(s.regen) + "/s"],
    [
      "Armadura",
      armor,
      "Subtrai armadura após resistência. O restante usa o fator 100 ÷ (100 + 3 × armadura), com mínimo de 1.",
    ],
    [
      "Resistência",
      pct(g.resist),
      "Redução do domínio mágico antes da armadura.",
    ],
    ["Escudo", g.shield],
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
    ["Ultimate", stats(g.b, g.l, g.form > 0, g.hero)[prop]],
    ["Talentos e domínio", g.s[prop]],
  ];
  if (prop === "speed") steps.push(["Teia", g.movement]);
  return steps
    .filter(([, v], i) => !i || steps[i - 1][1] !== v)
    .map(([k, v]) => k + " · " + show(v))
    .join("\n");
}
export function detail(g, i, l = g.l[i]) {
  const ev = !!g.evolved[i],
    m = g.s.mult;
  const p = g.mo
    ? technique(i, l, ev, m)
    : g.arc
      ? arc(i, l, ev)
      : g.fox
        ? spell(i, l, ev)
        : power(i, l);
  const cd =
    g.mo && i === 2
      ? Math.max(p.cd * g.s.cd, p.duration * g.s.duration + 0.34)
      : p.cd * g.s.cd;
  const count = g.mo
    ? p.count
    : g.arc
      ? p.count + (i === 0 ? m : 0)
      : g.fox
        ? p.n + ([0, 4].includes(i) ? m : 0)
        : ev && i === 1
          ? 9 + m
          : ev && i === 3
            ? 24 + m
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
    g.hero.skills[j] +
    " 8 + " +
    g.hero.skills[needed] +
    " + baú"
  );
}
export function tooltip(g, i) {
  const h = g.hero,
    l = g.l[i],
    ev = g.evolved[i];
  let lines = [
    ev ? h.evo[i] : h.skills[i],
    (i < 6 ? "Ofensiva" : "Equipamento") + " · Nv. " + l + "/" + max(i),
  ];
  if (i < 6) {
    const { cd, count, damage, p } = detail(g, i);
    lines.push(
      ev ? h.effects[i] : h.describe(i, l),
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
  } else {
    lines.push(h.describe(i, l));
    if (i >= 17) lines.push(lore[i - 17]);
  }
  if (!ev) lines.push(recipe(g, i));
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
  const after = stats(g.b, levels, g.form > 0, g.hero);
  g.arc?.adjust({ s: after, xp: g.xp });
  const captions = {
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
        ["speed", "armor", "reach", "regen"].includes(k)
          ? num(k === "speed" && g.snare > 0 ? v * 0.6 : v)
          : pct(k === "cd" ? 1 - v : v);
      return name + " " + print(g.s[k]) + " → " + print(after[k]);
    })
    .join(" · ");
}
