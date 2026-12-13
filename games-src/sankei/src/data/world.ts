export const zoneNames = [
  "Pátio central",
  "Entrada do santuário",
  "Jardim das sakuras",
  "Bosque corrompido",
  "Altar abandonado",
  "Lago espiritual",
];
export const zone = (a: number, b: number) =>
  a === 0 && b === 0
    ? 0
    : b === 1 && !a
      ? 1
      : a === -1 && !b
        ? 2
        : a === 1 && !b
          ? 3
          : b === -1 && !a
            ? 4
            : a === -1 && b === 1
              ? 5
              : 1 + (Math.abs(a * 3 + b * 7) % 5);
export type Prop = [number, number, number, number];
export function scenery(a: number, b: number) {
  const z = zone(a, b),
    props: Prop[] = [];
  let seed = (a * 3109 + b * 173 + 2201) >>> 0;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const add = (k: number, x: number, y: number, size: number) =>
    props.push([k, x + a * 1200, y + b * 1200, size]);
  if (z === 0 || z === 1) {
    add(0, 0, -154, 238);
    for (const d of [-1, 1]) {
      add(7, 209 * d, -140, 165);
      add(4, 159 * d, -111, 87);
      add(1, 253 * d, -70, 86);
      add(2, d * 440, -54, d === 1 ? 292 : 335);
      add(1, d * 238, 236, 84);
      add(13, d * 311, 237, 86);
      add(11, d * 413, 267, 150);
      add(14, d * 514, 275, 182);
      add(7, d * 409, 327, 180);
      add(15, d * 121, -169, 54);
      add(12, d * 500, -13, 69);
      add(2, d * 550, 482, 279);
    }
    if (z === 1) add(6, 0, 430, 360);
  } else if (z === 4) {
    add(6, 0, 0, 460);
    add(5, 0, 250, 154);
    add(4, -162, 215, 111);
    add(4, 162, 215, 111);
  } else if (z === 5) {
    add(8, 0, 250, 580);
    add(9, 10, 100, 240);
  } else if (z === 3) {
    add(3, 0, -25, 360);
    add(10, 120, 80, 151);
    add(13, 25, 80, 146);
  } else {
    add(2, 0, -20, 345);
    add(5, 170, 50, 138);
  }
  const pool = [
    [2, 5, 3, 11, 14, 14, 13, 12],
    [1, 7, 14, 11, 4, 0, 14, 13],
    [2, 2, 2, 1, 4, 14, 13, 8],
    [3, 3, 10, 13, 13, 11, 12],
    [1, 5, 7, 10, 3, 4, 14],
    [8, 14, 12, 11, 1, 2],
  ][z];
  for (let i = 0; i < 60; i++) {
    const x = rand() * 1160 - 580,
      y = rand() * 1160 - 580;
    if ((z === 0 && Math.abs(y) < 345) || Math.hypot(x, y) < 265) continue;
    const k = pool[Math.floor(rand() * pool.length)],
      size =
        [
          222, 86, 265, 224, 94, 140, 280, 155, 240, 182, 110, 94, 76, 71, 103,
          65,
        ][k] *
        (0.7 + rand() * 0.54);
    if (
      props.some(
        (p) =>
          Math.hypot(p[1] - a * 1200 - x, p[2] - b * 1200 - y) <
          (p[3] + size) * 0.39,
      )
    )
      continue;
    add(k, x, y, size);
  }
  return props;
}
