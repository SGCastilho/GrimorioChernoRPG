import type { Run } from "../core/run";
import { Enemy } from "../entities/enemy";
export const affixes = [
  ["Veloz", 0x65bfff, "Acelera e ataca mais cedo."],
  ["Colossal", 0xffca6d, "Maior, com mais vida e resistência à repulsão."],
  ["Corrompido", 0xed284b, "Marca o chão com maldições."],
  ["Explosivo", 0xff8235, "Explode após o aviso de morte."],
  [
    "Guardião",
    0x83f8cb,
    "Protege criaturas comuns próximas por dois segundos.",
  ],
  ["Regenerador", 0xb7e161, "Recupera até 15% da vida ao longo da luta."],
  ["Invocador", 0xca91ff, "Chama um par de espíritos a cada oito segundos."],
] as const;
export function equip(e: Enemy, count: number, first = -1) {
  const options = affixes.map((_, i) => i);
  while (e.affixes.length < count && options.length) {
    const i = options.splice(
      first >= 0 ? first : Math.floor(Math.random() * options.length),
      1,
    )[0];
    first = -1;
    if ([1, 4, 5].includes(i) && e.affixes.some((x) => [1, 4, 5].includes(x)))
      continue;
    e.affixes.push(i);
    if (i === 0) {
      e.speed = Math.min(172, e.speed * 1.24);
      e.next *= 0.7;
    }
    if (i === 1) {
      e.max = e.hp = Math.round(e.hp * 1.35);
      e.size *= 1.18;
      e.r *= 1.18;
    }
  }
}
export function deathAffix(g: Run, e: Enemy) {
  if (e.affixes.includes(3))
    g.hazards.push({
      x: e.x,
      y: e.y,
      r: 96,
      web: false,
      life: 1.25,
      power: e.damage,
      active: 0.14,
    });
}
export function ability(g: Run, e: Enemy, dt: number) {
  if (e.affixes.includes(5) && e.hp < e.max && e.regen < 0.15) {
    const inc = Math.min(dt * 0.006, 0.15 - e.regen, (e.max - e.hp) / e.max);
    e.regen += inc;
    e.hp += inc * e.max;
  }
  if ((e.ability -= dt) > 0) return;
  e.ability = 8;
  if (e.affixes.includes(2))
    g.hazards.push({
      x: g.x,
      y: g.y,
      r: 78,
      life: 1.1,
      web: false,
      active: 0.15,
      power: e.damage,
    });
  if (e.affixes.includes(4)) {
    g.grid.visit(e.x, e.y, 135, (u) => {
      if (!u.boss && !u.elite) u.guard = 2;
    });
    e.guard = -2;
  }
  if (e.affixes.includes(6))
    for (let j = 0; j < 2 && g.mobs.length < g.tier.cap; j++)
      g.director.spawn(g, 0, false, Math.random() * 6.28, 290);
}
