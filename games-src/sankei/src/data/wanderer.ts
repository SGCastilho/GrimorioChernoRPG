import { description, skills } from "./skills";
export const arts = ["corte", "misseis", "sopro", "dardos"];
export const ascended = ["horizonte", "constelacao", "abissal", "ecos"];
export const gear = ["bainha", "contas", "escama", "memorias"];
export const items = [
  "Bainha do Exílio",
  "Contas do Peregrino",
  "Escama Ancestral",
  "Memórias de Fengzhao",
];
export const lore = [
  "Há lembranças que nem mesmo uma lâmina pode cortar.",
  "Cada passo carrega uma memória que se recusa a desaparecer.",
  "O sangue de um dragão jamais esquece sua origem.",
  "A redenção não apaga o passado. Apenas determina o próximo passo.",
];
export const names = [
  "Corte do Errante",
  "Mísseis Arcanos",
  "Sopro Dracônico",
  "Dardos do Vazio",
  "",
  "",
  ...skills.slice(6, 17),
  ...items,
];
export const evo = [
  "Lâmina Sem Horizonte",
  "Constelação Errante",
  "Sopro do Dragão Abissal",
  "Ecos do Vazio",
];
export const effects = [
  "Três cortes. O último alcança mais longe e libera uma lâmina de vento.",
  "Os mísseis se distribuem entre alvos e explodem no impacto.",
  "O dragão prolonga e amplia a torrente de fogo.",
  "Mais dardos e ricochetes. Uma descarga encerra cada trajetória.",
];
export const memoryRadius = 175;
export const talents = [
  ["Percepção sem Visão", "+25% de alcance para localizar alvos."],
  [
    "Disciplina de Fengzhao",
    "Acertar um corte concede +15% à próxima magia. Intervalo de 3 s.",
  ],
  [
    "Memória Dracônica",
    `+25% de carga por eliminação até ${memoryRadius} de distância.`,
  ],
];
export const goals = [
  ["O Errante Cego", "Conclua uma jornada com Mo Feng."],
  ["Ecos de Fengzhao", "Equipe os quatro itens do Errante na mesma jornada."],
  ["A Lâmina Não Esquece", "Obtenha Lâmina Sem Horizonte."],
  ["Silêncio do Dragão", "Ative a Ultimate de Mo Feng."],
  ["Caminho da Redenção", "Evolua as quatro artes de Mo Feng em uma jornada."],
  ["Além da Escuridão", "Vença na Lua de Sangue com Mo Feng."],
];
export function technique(i: number, l: number, evolved = false, mult = 0) {
  const at = (n: number) => +(l >= n),
    e = +evolved;
  return {
    damage: [
      28 + 12 * at(2) + 16 * at(6) + 18 * at(8) + 20 * e,
      12 + 7 * at(2) + 12 * at(7) + 7 * e,
      9 + 5 * at(2) + 8 * at(7) + 7 * at(8) + 6 * e,
      22 + 12 * at(2) + 22 * at(8) + 14 * e,
    ][i],
    cd: [0.95 - 0.18 * at(4), 2 - 0.45 * at(6), 6 - at(6), 2.8 - 0.65 * at(6)][
      i
    ],
    count: [
      1 + at(5) + e + mult,
      3 + at(3) + at(5) + at(8) + 2 * e + mult,
      1,
      1 + at(5) + 2 * e + mult,
    ][i],
    range: [
      148 + 20 * at(3) + 30 * at(7),
      740,
      255 + 54 * at(3) + 34 * at(8) + 84 * e,
      1150,
    ][i],
    angle:
      ([100 + 24 * at(3) + 20 * at(8), 0, 38 + 14 * at(5) + 16 * e, 0][i] *
        Math.PI) /
      180,
    duration: 1.5 + 0.45 * at(4) + 0.3 * at(8) + 0.75 * e,
    interval: 0.15,
    turn: 7.4,
    speed: [420, 300 + 86 * at(4), 0, 420 + 95 * at(4)][i],
    bounces: 3 + at(3) + 2 * at(7) + 3 * e,
  };
}
export function describe(i: number, l: number) {
  if (i >= 17)
    return (
      [
        "+5% de frequência de ataque.",
        "+8% de velocidade dos projéteis e +5% de magnetismo.",
        "+5% de dano e duração.",
        "+5% de XP e +4% de carga da Ultimate.",
      ][i - 17] + " Por nível."
    );
  if (i >= 6) return description(i, l);
  const p = technique(i, l);
  return (
    [
      `${p.count} corte(s) em arco de ${Math.round((p.angle * 180) / Math.PI)}°.`,
      `${p.count} mísseis teleguiados.`,
      `Chamas por ${p.duration.toLocaleString("pt-BR")} s. Pulso a cada 0,15 s.`,
      `${p.count} dardo(s) com ${p.bounces} ricochetes.`,
    ][i] + ` ${p.damage} de dano · ${p.cd.toLocaleString("pt-BR")} s.`
  );
}
