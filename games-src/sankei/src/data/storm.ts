import { skills, description } from "./skills";
export const arts = [
  "raio-azul",
  "corrente",
  "pilar-raijin",
  "orbita",
  "guardiao",
  "apice",
];
export const gear = ["gema", "ren", "arashi", "daichi"];
export const names = [
  [
    "Relâmpago Azul",
    "Corrente Galvânica",
    "Pilar do Trovão",
    "Órbita de Condução",
    "Guardião da Tempestade",
    "Tempestade do Ápice",
  ],
  [
    "Corte Carmesim",
    "Investida Carmesim",
    "Ruptura da Tempestade",
    "Dança das Lâminas",
    "Guarda da Vingança",
    "Flagelo Carmesim",
  ],
].map((row) => [
  ...row,
  ...skills.slice(6),
  "Gema do Ápice",
  "Legado de Ren",
  "Memórias de Arashi",
  "Pulseira de Daichi",
]);
export const evo = [
  "Raijin-Ken · Lâminas da Tempestade",
  "Tempestade Encadeada",
  "Julgamento de Raijin",
  "Círculo da Tempestade",
  "Legado de Arashi",
  "Soberania do Trovão",
];
export const effects = [
  [
    "Raios perfurantes em leque com descargas secundárias.",
    "Mais saltos, cada um com descarga de área.",
    "Pilares sucessivos atingem grupos próximos.",
    "Correntes entre orbes atingem alvos no caminho.",
    "A barreira pulsa até se romper ou expirar.",
    "Tempestade densa com impactos ampliados.",
  ],
  [
    "Combo em três tempos com lâmina de longo alcance na finalização.",
    "Projeções em série cortam grupos de alvos.",
    "Explosões concêntricas erguem lâminas elétricas.",
    "Giro de lâminas com cadência acelerada.",
    "Cada retaliação produz um segundo corte.",
    "Rajada de cortes com finalização circular.",
  ],
];
export const talents = [
  [
    "Herdeira da Tempestade",
    "Kimi ganha 15% de alcance e velocidade de projéteis. Akane ganha 15% de frequência e área.",
  ],
  [
    "Aquela que Dorme",
    "Por 10% de vida ausente, +5% de carga com Kimi ou +3% de dano com Akane. Até 9 acúmulos.",
  ],
  [
    "Duas Consciências",
    "Cada troca libera uma descarga e aumenta a frequência em 20% por 3 s.",
  ],
];
export const memories = [
  "Uma lembrança do poder que repousa no coração da tempestade.",
  "A verdadeira força também reside em saber quando proteger.",
  "A tempestade carrega consigo as lembranças daqueles que vieram antes.",
  "Mesmo dentro da tempestade, algumas lembranças permanecem serenas.",
];
export const summary = [
  [
    "Dispara raios no alvo mais próximo.",
    "A descarga salta entre alvos distintos.",
    "Relâmpagos verticais buscam grupos.",
    "Orbes elétricos giram e atingem por contato.",
    "Absorve dano e descarrega ao romper ou expirar.",
    "Raios sucessivos caem sobre a horda.",
  ],
  [
    "Corta em arco e repele os inimigos.",
    "Projeções avançam entre alvos sem mover Akane.",
    "A katana rompe o chão e repele em área.",
    "Cortes em círculo acompanham o movimento.",
    "Reduz o dano e revida a cada 0,8 s ao receber golpes.",
    "Alterna direções em uma sequência de cortes.",
  ],
];
export function describe(i: number, l: number, red = false) {
  if (i >= 17)
    return (
      [
        "+6% de dano elétrico",
        "+1 de armadura e +3% de duração",
        "+5% de XP e +4% de carga",
        "+4% de vida máxima e +2% de resistência",
      ][i - 17] + " por nível."
    );
  if (i >= 6) return description(i, l);
  const p = manifest(i, l, false, red);
  return (
    summary[+red][i] +
    " " +
    p.damage +
    " de dano a cada " +
    p.cd.toLocaleString("pt-BR") +
    " s."
  );
}
// Raw values before the shared character sheet. All six indices survive a swap.
export function manifest(i: number, l: number, e: boolean, red: boolean) {
  const late = +(l >= 8),
    plus = +(l >= 5),
    early = +(l >= 3),
    mid = +(l >= 4);
  const base = (red ? [48, 45, 95, 22, 70, 65] : [24, 30, 75, 12, 50, 55])[i];
  const damage = Math.round(
    base *
      (1 +
        0.36 * +(l >= 2 && i !== 4) +
        0.36 * +(i === 4 ? l >= 3 : l >= 7) +
        0.35 * late +
        0.38 * +e),
  );
  const cd = [red ? 0.75 : 0.85, 3, 5, 8, 15, 10][i] * (l >= 6 ? 0.83 : 1);
  const count = [
    1 + plus + (e ? 2 : 0),
    1 + plus,
    1 + plus + late + 2 * +e,
    (red ? 1 : 2) + early + late + 2 * +e,
    1,
    1 + early + late + +e,
  ][i];
  const radius =
    [
      (red ? 116 : 14) + early * (red ? 24 : 4) + (red ? 30 * +(l >= 7) : 0),
      red ? 55 : 34,
      (red ? 145 : 86) + early * 28,
      110 + plus * 28,
      150 + plus * 35,
      (red ? 162 : 80) + mid * 28,
    ][i] + (e ? 16 : 0);
  return {
    damage,
    cd,
    count,
    radius,
    range: [480 + early * 65, 160 + mid * 55, 440 + mid * 90, 0, 0, 410][i],
    speed: 625 + mid * 140,
    angle: ((110 + early * 18 + late * 20) * Math.PI) / 180,
    pierce: +(l >= 7) + 3 * +e,
    links: (red ? 3 : 4) + early + late + 3 * +e,
    duration: [0, 0, 0, 5 + mid, 5 + mid, 4 + plus][i],
    pulse: [
      0,
      0,
      0,
      (red ? 0.5 : 0.4) * (l >= 7 ? 0.8 : 1) * (e ? 0.8 : 1),
      0.8,
      e ? 0.38 : 0.5,
    ][i],
    guard:
      (red ? 0.15 : 0.12) +
      0.03 * +(l >= 2) +
      0.03 * +(l >= 7) +
      0.02 * late +
      0.04 * +e,
    push: i === 2 ? 52 + mid * 32 : 34,
  };
}
