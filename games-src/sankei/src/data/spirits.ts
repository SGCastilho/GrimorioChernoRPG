import { description, skills } from "./skills";
export const names = [
  "Spirit Flame",
  "Spirit Wind",
  "Spirit Flash",
  "Spirit Blast",
  "Spirit Meteor",
  "Spirit Blow",
  ...skills.slice(6),
];
export const evolutions = [
  "Ninefold Flame",
  "Celestial Gale",
  "Spirit Nova",
  "Eternal Sanctuary",
  "Starfall",
  "Divine Tempest",
];
export const bonds = [6, 8, 7, 9, 13, 11];
export const effects = [
  "Nove chamas perfurantes buscam alvos distintos.",
  "Três cortes sucessivos abrem um grande leque.",
  "Um feixe largo detona selos ao longo da trajetória.",
  "A aura prolongada lança descargas sobre os intrusos.",
  "Uma chuva de estrelas provoca impactos duplos.",
  "Quatro ondas empurram os inimigos cada vez mais longe.",
];
export const talents = [
  ["Spirit Conduit", "+3% de frequência por ofensiva distinta, até 18%."],
  ["Graceful Steps", "+10% de velocidade de movimento."],
  [
    "Nine-Tailed Blessing",
    "+10% de dano para cada ataque no nível 8 ou evoluído.",
  ],
];
export const foxen =
  "A Kyūbi explode e repele os inimigos. Por 12 s, +50% de frequência, +25% de velocidade e +15% de dano.";
export const colors = [0x63dfad, 0x65bfff, 0xf980cf, 0xffd1ed];
export const stage = (level: number, ev: boolean) =>
  ev ? 3 : level === 8 ? 2 : level >= 4 ? 1 : 0;
export function spell(i: number, l: number, ev = false) {
  const at = (n: number) => +(l >= n),
    e = +ev;
  const raw = [
    18 + 14 * at(2) + 27 * at(8),
    30 + 30 * at(2) + 65 * at(7),
    55 + 55 * at(2) + 105 * at(6) + 55 * at(8),
    8 + 10 * at(2) + 16 * at(8),
    45 + 45 * at(2) + 75 * at(7),
    25 + 25 * at(2) + 48 * at(7) + 26 * at(8),
  ][i];
  return {
    damage: raw * (l === 8 ? 1.1 : 1),
    cd: [
      0.9 - 0.28 * at(6),
      2.2 - 0.7 * at(5),
      5 - 1.6 * at(5),
      8 - 2 * at(6),
      7 - 2 * at(5),
      3.5 - 1.1 * at(6),
    ][i],
    n: [
      ev ? 9 : 1 + at(3) + at(7),
      ev ? 3 : 1,
      1 + at(7),
      1,
      3 + at(3) + 2 * at(6) + 2 * at(8) + 4 * e,
      ev ? 4 : 1 + at(5),
    ][i],
    radius: [
      10,
      146 + 64 * at(4) + 32 * at(8) + 50 * e,
      16 + 12 * at(3) + 17 * e,
      100 + 28 * at(3) + 28 * at(7) + 14 * e,
      67 + 21 * at(4) + 18 * e,
      156 + 56 * at(3),
    ][i],
    angle: 1.45 + 0.65 * at(3) + 0.47 * at(8) + 0.84 * e,
    range: 475 + 180 * at(4),
    speed: 535 + 140 * at(4),
    pierce: at(5) + 2 * e,
    tick: 0.5 - 0.15 * at(5),
    duration: 3 + 1.5 * at(4) + 4 * e,
    push: i === 1 ? 30 * at(6) : 29 + 24 * at(4),
  };
}
const improvements = [
  [
    "Chama em linha reta",
    "Mais dano",
    "+1 chama",
    "+140 de velocidade",
    "Perfura mais um alvo",
    "−0,28 s de recarga",
    "+1 chama",
    "Mais dano",
  ],
  [
    "Corte em cone",
    "Mais dano",
    "Ângulo maior",
    "+64 de alcance",
    "−0,7 s de recarga",
    "Repele inimigos",
    "Mais dano",
    "Cone maior",
  ],
  [
    "Feixe penetrante",
    "Mais dano",
    "+24 de largura",
    "+180 de alcance",
    "−1,6 s de recarga",
    "Mais dano",
    "Segunda descarga",
    "Mais dano",
  ],
  [
    "Aura móvel",
    "Pulsos mais fortes",
    "+28 de raio",
    "+1,5 s de duração",
    "Pulsos mais rápidos",
    "−2 s de recarga",
    "+28 de raio",
    "Pulsos mais fortes",
  ],
  [
    "Bombardeia grupos",
    "Mais dano",
    "+1 meteoro",
    "+21 de raio",
    "−2 s de recarga",
    "+2 meteoros",
    "Mais dano",
    "+2 meteoros",
  ],
  [
    "Onda de repulsão",
    "Mais dano",
    "+56 de raio",
    "Repulsão maior",
    "Segunda onda",
    "−1,1 s de recarga",
    "Mais dano",
    "Mais dano",
  ],
];
export function describe(i: number, l: number) {
  if (i >= 6) return description(i, l);
  const p = spell(i, l);
  return (
    improvements[i][l - 1] +
    (l === 8 ? " • Bênção rosa" : "") +
    ". " +
    [
      p.n + " chama(s)",
      "Cone de " + p.radius,
      p.n + " feixe(s) de " + 2 * p.radius + " × " + p.range,
      "Raio " +
        p.radius +
        " por " +
        p.duration +
        " s, pulso a cada " +
        p.tick +
        " s",
      p.n + " impactos de raio " + p.radius,
      p.n + " onda(s) de raio " + p.radius,
    ][i] +
    ". " +
    Math.round(p.damage) +
    " de dano base · Recarga de " +
    p.cd.toFixed(2).replace(".", ",") +
    " s."
  );
}
