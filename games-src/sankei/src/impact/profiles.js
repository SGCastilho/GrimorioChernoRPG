export const elements = [
  "physical",
  "fire",
  "ice",
  "earth",
  "wind",
  "lightning-blue",
  "lightning-crimson",
  "spiritual",
  "arcane",
  "ink",
  "shadow",
  "critical",
];
export const titles = [
  "Aço",
  "Fogo",
  "Gelo",
  "Terra",
  "Vento",
  "Raio azul",
  "Raio carmesim",
  "Espiritual",
  "Arcano",
  "Caligromancia",
  "Sombra",
  "Crítico",
];
// Elemento, força de 1 a 4 e evento de execução. Mesmos índices da ficha.
const defs = {
  hinako: [
    [7, 1],
    [1, 1],
    [7, 2],
    [4, 1],
    [7, 3],
    [7, 3],
    [7, 4],
  ],
  okami: [
    [1, 1],
    [4, 2],
    [7, 2],
    [7, 2],
    [1, 3],
    [4, 3],
    [7, 4],
  ],
  vaelan: [
    [1, 1],
    [3, 3],
    [2, 2],
    [1, 1],
    [9, 2],
    [9, 3],
    [9, 4],
  ],
  mo_feng: [[0, 2], [8, 1], [1, 2], [10, 2], null, null, [8, 4]],
  kimi: [
    [5, 1],
    [5, 1],
    [5, 3],
    [5, 1],
    [5, 2],
    [5, 3],
    [5, 4],
  ],
  akane: [
    [6, 3],
    [6, 3],
    [6, 3],
    [6, 2],
    [6, 3],
    [6, 3],
    [6, 4],
  ],
};
export const profiles = Object.fromEntries(
  Object.entries(defs).map(([h, arr]) => [
    h,
    arr.map((p, i) => {
      if (!p) return null;
      const [element, power] = p;
      return {
        element: elements[element],
        row: element,
        power,
        scale: 0.65 + power * 0.23,
        duration: 0.14 + power * 0.028,
        priority: power,
        interval: power === 1 ? 0.12 : 0.085,
        orientation: [0, 4, 5, 6, 10].includes(element),
        periodic: {
          hinako: [1],
          okami: [3],
          mo_feng: [2],
          vaelan: [3, 4],
          kimi: [3, 4, 5],
          akane: [3, 5],
        }[h].includes(i),
        event:
          h === "akane" || (h === "mo_feng" && i === 0) ? "swing" : "release",
      };
    }),
  ]),
);
export const deaths = [
  "spectral",
  "common",
  "spectral",
  "physical",
  "corrupted",
  "corrupted",
  "physical",
  "physical",
  "miniboss",
  "miniboss",
  "boss",
];
export const lifetime = {
  common: 0.32,
  spectral: 0.39,
  physical: 0.36,
  corrupted: 0.46,
  elite: 0.72,
  miniboss: 0.96,
  boss: 1.38,
};
export const deathType = (e) => (e.elite && !e.boss ? "elite" : deaths[e.k]);
export function frame(e, t) {
  return e.boss
    ? (e.k - 8) * 3 + (e.delay > 0 ? 1 : e.dash > 0 || e.next > 2 ? 2 : 0)
    : (e.k % 4) * 4 + (Math.floor(t * 7 + e.id) % 4);
}
export const texture = (k) => (k >= 8 ? "boss" : k < 4 ? "a" : "b");
export const presets = [
  {
    hitFlash: false,
    hitShake: false,
    recoil: true,
    hitFX: true,
    dissolve: true,
    force: 42,
    cameraForce: 0,
    fragments: 20,
    fxLimit: 25,
  },
  {
    hitFlash: true,
    hitShake: true,
    recoil: true,
    hitFX: true,
    dissolve: true,
    force: 74,
    cameraForce: 48,
    fragments: 60,
    fxLimit: 60,
  },
  {
    hitFlash: true,
    hitShake: true,
    recoil: true,
    hitFX: true,
    dissolve: true,
    force: 100,
    cameraForce: 87,
    fragments: 100,
    fxLimit: 100,
  },
];
