export const skills = [
  "Ofuda de Purificação",
  "Kitsunebi",
  "Barreira de Inari",
  "Dança das Sakuras",
  "Sino do Exorcismo",
  "Julgamento Carmesim",
  "Magatama Espiritual",
  "Rosário Sagrado",
  "Leque de Sakura",
  "Sino de Prata",
  "Manto da Miko",
  "Sandálias do Vento",
  "Pérola Espiritual",
  "Amuleto de Inari",
  "Cura ritual",
  "Oferta de jade",
  "Fervor",
];
export const evo = [
  "Mandamento Celestial",
  "Cortejo das Nove Chamas",
  "Santuário da Raposa Divina",
  "Mil Pétalas do Além",
  "Réquiem dos Espíritos",
  "Decreto da Lua de Sangue",
];
export const recipes = [6, 9, 10, 8, 7, 13];
export const effects = [
  "Os talismãs se dividem em selos que perseguem novos alvos.",
  "Nove chamas formam duas órbitas em sentidos opostos.",
  "A barreira deixa um campo de purificação no chão.",
  "Uma espiral de pétalas parte em todas as direções.",
  "Três ondas congelam os inimigos comuns.",
  "Cada raio deixa uma erupção de fogo lunar.",
];
export const passive = [
  "+12% de dano global",
  "−6% no tempo de recarga",
  "+10% de área",
  "+15% de duração",
  "+2 de armadura e +0,2 de vida por segundo",
  "+8% de velocidade",
  "+14% de experiência",
  "+5% de crítico e mais itens",
];
export const max = (i: number) => (i < 6 ? 8 : 5);
export function power(i: number, l: number) {
  return {
    damage: [
      16 + 5 * l,
      7 + 4 * l,
      20 + 12 * l,
      10 + 4 * l,
      14 + 7 * l,
      58 + 26 * l,
    ][i],
    cd: [
      0.68 - 0.044 * l,
      0.38 - 0.02 * l,
      4.3 - 0.24 * l,
      2.8 - 0.15 * l,
      5 - 0.22 * l,
      3.1 - 0.17 * l,
    ][i],
    n: [
      1 + Math.floor(l / 2),
      1 + Math.ceil(l / 2),
      1,
      3 + l,
      1 + Math.floor(l / 4),
      1 + Math.floor(l / 3),
    ][i],
    radius: [0, 72 + l * 6, 105 + l * 13, 0, 190 + l * 18, 54 + l * 4][i],
  };
}
export function description(i: number, l: number) {
  if (i >= 14)
    return [
      "Recupera até 35 de vida.",
      "Recebe 15 fragmentos de jade.",
      "Recebe 40% de ressonância.",
    ][i - 14];
  if (i >= 6) return passive[i - 6] + " por nível.";
  const { n, damage, cd, radius } = power(i, l);
  return (
    [
      `Dispara ${n} talismã${n > 1 ? "s" : ""} no alvo mais próximo. Perfura ${Math.floor(l / 3)}.`,
      `${n} chamas orbitam a ${radius} de distância.`,
      `Repele inimigos em um raio de ${radius}.`,
      `Lança ${n} correntes de pétalas perfurantes.`,
      `Emite ${n} onda(s) de lentidão num raio de ${radius}.`,
      `${n} descarga(s) de raio ${radius}. Prioriza elites.`,
    ][i] + ` ${damage} de dano a cada ${cd.toFixed(2).replace(".", ",")} s.`
  );
}
