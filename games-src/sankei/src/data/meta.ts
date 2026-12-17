import { prize } from "./vaelan";
export const groups = [
  "Ofensivas",
  "Defensivas",
  "Espirituais",
  "Prosperidade",
  "Destino",
];
const prices = {
  basic: [15, 30, 45, 60, 75],
  standard: [30, 55, 80, 105, 130],
  special: [150, 300],
};
function boon(
  id: string,
  name: string,
  group: number,
  unit: string,
  step: number,
  price: keyof typeof prices = "standard",
) {
  return {
    id,
    name,
    group,
    unit,
    step,
    prices: prices[price],
    max: prices[price].length,
  };
}
// A ordem é persistida. Acrescentar novas entradas somente no final.
export const catalog = [
  boon("life", "Vitalidade", 1, " de vida", 8),
  boon("power", "Força espiritual", 0, "% de dano", 5),
  boon("armor", "Proteção", 1, " de armadura", 1),
  boon("speed", "Passos leves", 2, "% de velocidade", 4),
  boon("xp", "Sabedoria", 3, "% de experiência", 5),
  boon("crit", "Fortuna", 0, "% de chance crítica", 2),
  boon("reach", "Atração", 3, " de raio de coleta", 12),
  boon("cd", "Disciplina", 2, "% de recarga", -3),
  boon("regen", "Regeneração", 1, " de vida/s", 0.1, "basic"),
  boon("shield", "Barreira Espiritual", 1, " de escudo inicial", 5, "basic"),
  boon("revives", "Ressurreição", 1, " retorno(s) por jornada", 1, "special"),
  boon("area", "Expansão Espiritual", 0, "% de área", 5),
  boon("duration", "Persistência", 0, "% de duração", 5),
  boon("precision", "Precisão", 0, "% de dano crítico", 5),
  boon("projectile", "Impulso Arcano", 0, "% de velocidade de projéteis", 5),
  boon("multi", "Multiplicidade", 0, " projétil extra por nível", 1, "special"),
  boon("charge", "Canalização", 2, "% de carga da Ultimate", 5),
  boon("jade", "Prosperidade", 3, "% de jade", 10),
  boon("luck", "Sorte Divina", 3, "% de sorte", 5),
  boon("reroll", "Atualizar", 4, " uso(s) por jornada", 1, "basic"),
  boon("skip", "Pular", 4, " uso(s) por jornada", 1, "basic"),
  boon("ban", "Banir", 4, " uso(s) por jornada", 1, "basic"),
];
const byId = new Map(catalog.map((c, i) => [c.id, { i, step: c.step }]));
export function bonus(levels: number[], id: string) {
  const { i, step } = byId.get(id)!;
  return (levels[i] ?? 0) * step;
}
export const cost = (level: number, i = 0) =>
  catalog[i]?.prices[level] ?? Infinity;
export function benefit(i: number, l: number) {
  const { unit, step, id } = catalog[i],
    v = l * step;
  return (
    (v > 0 ? "+" : "") +
    v.toLocaleString("pt-BR") +
    (id === "multi"
      ? l === 1
        ? " projétil extra"
        : " projéteis extras"
      : unit.replace("(s)", l === 1 ? "" : "s"))
  );
}
export const turboGoals = [
  ["Contra o Tempo", "Conclua uma jornada Turbo."],
  ["Além da Velocidade", "Vença uma jornada Turbo."],
  ["Dez Minutos de Glória", "Vença no Turbo com os três personagens."],
  ["Eclipse Acelerado", "Vença na Lua de Sangue no Turbo."],
  ["Sem Tempo para Morrer", "Vença no Turbo sem gastar uma ressurreição."],
  ["Domínio Relâmpago", "Obtenha seis evoluções em uma jornada Turbo."],
];
import { goals } from "./wanderer";
export const ascGoals = [
  ["Além dos Limites", "Desbloqueie a Ascensão Ilimitada."],
  ["Poder sem Horizonte", "Leve uma arte ao nível 10."],
  ["Ascensão Espiritual", "Leve uma arte ao nível 12."],
  ["O Infinito é Apenas o Começo", "Leve uma arte ao nível 15."],
  ["Nas Mãos do Destino", "Receba 25 ascensões automáticas em uma jornada."],
  ["Transcendência", "Alcance 30 ascensões em uma jornada."],
];
export const stormGoals = [
  ["O Trovão Azul", "Conclua uma jornada com Kimi."],
  ["Aquela que Dorme", "Desperte Akane."],
  ["Duas Consciências", "Desperte Akane cinco vezes na mesma jornada."],
  ["Lâminas da Tempestade", "Obtenha Raijin-Ken."],
  ["Legado de Arashi", "Reúna os quatro equipamentos de Kimi."],
  ["Soberania do Trovão", "Evolua as seis artes de Kimi."],
  ["Despertar Carmesim", "Elimine 1.000 inimigos como Akane."],
  ["A Tempestade sob a Lua", "Vença Lua de Sangue com Kimi."],
];
export const achievements = [
  "Primeira jornada",
  "100 almas purificadas",
  "Mil exorcismos",
  "Sobreviva por 5 minutos",
  "Sobreviva por 10 minutos",
  "Alcance o nível 10",
  "Alcance o nível 30",
  "Primeira evolução",
  "Desperte a forma yokai",
  "Derrote o Oni da Máscara Partida",
  "Derrote o Tengu do Santuário",
  "Vença a Lua de Sangue",
  "Equipe seis ofensivas",
  "Elimine dez elites",
  "Um Espírito Desconhecido",
  "Dançarina Espiritual",
  "Nove Caudas",
  "Energia Celestial",
  "Despertar dos Espíritos",
  "Caçador Experiente",
  "Sobrevivente do Pesadelo",
  "Sob a Lua de Sangue",
  "Raposa Carmesim",
  ...prize,
  ...turboGoals.map((g) => g[0]),
  ...goals.map((g) => g[0]),
  ...ascGoals.map((g) => g[0]),
  ...stormGoals.map((g) => g[0]),
];
