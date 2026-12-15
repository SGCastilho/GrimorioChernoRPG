import { skills, description } from "./skills";
export const names = [
  "Lança de Fogo",
  "Coluna de Pedra",
  "Rajada Congelante",
  "Terreno Vulcânico",
  "Suturas Caligromânticas",
  "Rasura Arcana",
  ...skills.slice(6),
];
export const ids = ["lanca", "coluna", "rajada", "vulcao", "suturas", "rasura"];
export const evoIds = [
  "inferno",
  "titas",
  "zero",
  "caldeira",
  "mandamento",
  "existencia",
];
export const evolutions = [
  "Lanças do Inferno",
  "Ascensão dos Titãs",
  "Zero Absoluto",
  "Domínio da Caldeira",
  "Mandamento do Selamento",
  "Rasura da Existência",
];
export const effects = [
  "Salva perfurante com rastros de fogo.",
  "Pilares inscritos irrompem em sequência.",
  "Tempestade fixa com pulsos de Frio.",
  "Caldeira móvel com erupções sob os inimigos.",
  "Três selos ligados por fios que desaceleram.",
  "Três rasuras. Dano extra contra alvos feridos abaixo de 25%.",
];
export const talents = [
  [
    "Conhecimento Acumulado",
    "A cada 5 níveis, +3% de dano e +2% de área. Até 10 vezes.",
  ],
  [
    "Ressonância Elemental",
    "Combine fogo, terra ou gelo em até 3 s. O alvo sofre +15% de dano por 3 s.",
  ],
  [
    "Vínculo Carbonizado",
    "Cada assimilação aumenta em 5% a carga obtida para a Ultimate. Limite de 5.",
  ],
];
export const lore = [
  [
    "igneo",
    "Ígneo",
    "Fogo",
    "+5% de dano de fogo",
    "As chamas da lança e da caldeira ardem mais forte.",
  ],
  [
    "glacial",
    "Glacial",
    "Gelo",
    "+5% na potência da lentidão",
    "O frio retarda ainda mais cada passo.",
  ],
  [
    "telurico",
    "Telúrico",
    "Terra",
    "+5% de área de terra",
    "Os impactos das colunas alcançam mais longe.",
  ],
  [
    "espiritual",
    "Espiritual",
    "Caligromancia",
    "+5% de duração das inscrições",
    "A tinta dos selos e das rasuras demora a se desfazer.",
  ],
  [
    "corrompido",
    "Corrompido",
    "Caligromancia",
    "+5% de dano caligromântico",
    "A tinta fere quem atravessa as inscrições.",
  ],
  [
    "celestial",
    "Celestial",
    "Magia",
    "+3% de dano mágico",
    "Fortalece todas as magias do grimório.",
  ],
];
export const milestones = [8, 20, 36, 56, 80];
export const elements = [
  "Fogo",
  "Terra",
  "Gelo",
  "Fogo",
  "Caligromancia",
  "Caligromancia",
  "Caligromancia",
];
export const categories = [
  "Projétil",
  "Impacto",
  "Cone",
  "Domínio móvel",
  "Selo fixo",
  "Ruptura",
];
export const upgrades = [
  [
    "Perfura e queima por 3 s",
    "Mais dano",
    "Atravessa mais 2 inimigos",
    "Queimadura mais forte",
    "+1 lança",
    "Recarga menor",
    "Mais dano",
    "Mais fogo e perfuração",
  ],
  [
    "Ergue uma coluna e repele",
    "Mais dano",
    "Área maior",
    "Repulsão maior",
    "+1 coluna",
    "Recarga menor",
    "Mais dano",
    "+1 coluna e impacto maior",
  ],
  [
    "Rajada de Frio em cone",
    "Mais dano",
    "Cone mais largo",
    "Lentidão maior",
    "Alcance maior",
    "Recarga menor",
    "Frio em dobro",
    "Rajada mais forte",
  ],
  [
    "Lava móvel. +15% dano, +10% defesa e ritmo",
    "Mais dano por pulso",
    "Área maior",
    "+1 s de duração",
    "Mais dano e ritmo",
    "Recarga menor",
    "Área maior",
    "Domínio reforçado",
  ],
  [
    "Selo fixo que prende e vulnerabiliza",
    "Mais dano",
    "Área maior",
    "+1 s de duração",
    "+1 selo",
    "Recarga menor",
    "Maior vulnerabilidade",
    "Prisão reforçada",
  ],
  [
    "Traço de tinta que dissipa guardas",
    "Mais dano",
    "Traço mais largo",
    "Alcance maior",
    "+1 traço",
    "Recarga menor",
    "Mais dano",
    "Inscrições intensificadas",
  ],
];
export function spell(i, l, ev = false) {
  const at = (n) => Number(l >= n),
    e = Number(ev);
  return {
    damage: [
      35 + 16 * at(2) + 28 * at(7) + 18 * at(8),
      65 + 25 * at(2) + 42 * at(7) + 28 * at(8),
      28 + 21 * at(2) + 37 * at(8),
      12 + 9 * at(2) + 8 * at(8),
      20 + 15 * at(2) + 16 * at(8),
      80 + 36 * at(2) + 40 * at(7) + 32 * at(8),
    ][i],
    cd: [1.8, 4.5, 3.5, 12, 8, 7][i] * (1 - 0.2 * at(6)),
    count: [
      1 + at(5) + 2 * e,
      1 + at(5) + at(8) + 2 * e,
      1,
      1,
      1 + at(5) + e,
      1 + at(5) + e,
    ][i],
    radius: [
      12,
      74 + 16 * at(3) + 24 * e,
      225 + 62 * at(5),
      122 + 22 * at(3) + 20 * at(7) + 20 * e,
      85 + 28 * at(3),
      21 + 10 * at(3),
    ][i],
    duration: [3, 0, 2.5, 6 + at(4) + e, 4 + at(4), 0.42][i],
    pierce: 2 + 2 * at(3) + 3 * at(8) + 6 * e,
    burn: 6 + 6 * at(4) + 6 * at(8),
    arc: 0.56 + 0.28 * at(3),
    slow: 0.25 + 0.1 * at(4) + 0.05 * at(8),
    cold: 1 + at(7),
    power: 0.15 + 0.05 * at(5) + 0.05 * at(8) + 0.05 * e,
    haste: 0.1 + 0.05 * at(5) + 0.05 * e,
    resist: 0.1 + 0.025 * at(8) + 0.025 * e,
    vuln: 0.1 + 0.05 * at(7),
    hold: 0.55 + 0.25 * at(8),
    range: 485 + 150 * at(4),
  };
}
export function describe(i, l) {
  if (i >= 6) return description(i, l);
  const a = spell(i, l);
  return `${upgrades[i][l - 1]} · ${a.damage} dano · ${Number(a.cd.toFixed(2)).toLocaleString("pt-BR")} s`;
}
export const potion = "Cura que tirei do cu";
export const prize = [
  "O Sábio de Yuno",
  "Conhecimento é Poder",
  "Fome Insaciável",
  "O Domínio dos Elementos",
  "Caligromancia Proibida",
  "O Último Mandamento",
  "Sabedoria sob a Lua de Sangue",
  "Conhecimento de Origem Duvidosa",
];
export const conditions = [
  "Termine uma jornada com Vaelan.",
  "Assimile seu primeiro conhecimento.",
  "Assimile cinco conhecimentos em uma jornada.",
  "Torne 100 inimigos ressonantes.",
  "Ative a Caligromancia Proibida.",
  "Evolua as seis magias de Vaelan na mesma jornada.",
  "Vença na Lua de Sangue com Vaelan.",
  "Use a poção rara de uma elite.",
];
