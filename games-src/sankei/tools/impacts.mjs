// Gera oito fases de cada impacto, em pixels inteiros. Não usa o RNG da partida.
import sharp from "sharp";
import { elements, deaths } from "../src/impact/profiles.js";
const w = 64,
  cols = 8,
  data = Buffer.alloc(w * cols * w * elements.length * 4);
const palettes = [
  ["fff9ca", "ffac4d", "cb4254"],
  ["fff698", "ff8b13", "ef2742"],
  ["d7ffff", "6aeaff", "4074fd"],
  ["fff1b5", "df9951", "995036"],
  ["defffc", "6effc2", "19acc2"],
  ["ecffff", "27c8ff", "423dff"],
  ["ffe8cd", "ff193a", "8e094a"],
  ["fffcf5", "ff91d6", "b14cfc"],
  ["ffffbd", "febd42", "ae58f5"],
  ["fbd668", "39223c", "150b25"],
  ["ebbcff", "9142e7", "220f46"],
  ["ffffc8", "ffdd48", "ff5830"],
];
const pi = Math.PI;
for (let k = 0; k < elements.length; k++)
  for (let f = 0; f < cols; f++) {
    let seed = 1029 + k * 17;
    const rnd = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const t = f / 7,
      reach = [0.13, 0.47, 0.82, 1, 1, 1, 1, 1][f],
      burst = [0.26, 0.7, 1, 0.88, 0.62, 0.4, 0.25, 0.1][f];
    const palette = ["ffffff", ...palettes[k]].map((s) => parseInt(s, 16));
    function pixel(x, y, c, a = 1) {
      x = Math.round(31.5 + x);
      y = Math.round(31.5 + y);
      if (x < 1 || x >= 63 || y < 1 || y >= 63) throw Error([k, f, x, y]);
      const j = ((k * w + y) * w * cols + f * w + x) * 4,
        alpha = Math.round(255 * a * (f > 5 ? 1 - 0.33 * (f - 5) : 1));
      if (data[j + 3] > alpha) return;
      data[j] = palette[c] >> 16;
      data[j + 1] = palette[c] >> 8;
      data[j + 2] = palette[c];
      data[j + 3] = alpha;
    }
    function dot(x, y, r, c, a = 1) {
      for (let i = -Math.ceil(r); i <= r; i++)
        for (let j = -Math.ceil(r); j <= r; j++)
          if (i * i + j * j <= r * r) pixel(x + i, y + j, c, a);
    }
    function line(x, y, u, v, r, c) {
      const n = Math.ceil(Math.hypot(u - x, v - y) * 1.6) + 1;
      for (let j = 0; j <= n; j++)
        dot(
          x + ((u - x) * j) / n,
          y + ((v - y) * j) / n,
          Math.max(0, r * (1 - j / n)),
          c,
        );
    }
    function shard(x, y, a, r, b, c) {
      for (let z = -r; z <= r; z += 0.5)
        dot(
          x + z * Math.cos(a),
          y + z * Math.sin(a),
          b * (1 - Math.abs(z) / r),
          z < 0 ? c : Math.min(3, c + 1),
        );
    }
    const polar = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
    const rays = k === 11 ? 16 : 10;
    for (let i = 0; i < rays; i++) {
      const a = ((i + rnd() * 0.73) * 2 * pi) / rays,
        l = 14 + rnd() * 10,
        dist = l * reach,
        [x, y] = polar(a, dist),
        r = (1.4 + 2 * rnd()) * burst;
      if (k === 5 || k === 6) {
        let u = x * t,
          v = y * t;
        for (let j = 1; j <= 5; j++) {
          const drift = Math.sin(27 * a + f * 3 + j * 4) * 3 * burst,
            xx = u + (x - u) / (6 - j) - drift * Math.sin(a),
            yy = v + (y - v) / (6 - j) + drift * Math.cos(a);
          line(u, v, xx, yy, r * 0.85, 3);
          line(u, v, xx, yy, r * 0.55, 2);
          line(u, v, xx, yy, 0, 1);
          if (j === 3)
            line(
              xx,
              yy,
              xx + Math.cos(a + 0.8) * 6 * burst,
              yy + Math.sin(a + 0.8) * 6 * burst,
              1,
              2,
            );
          u = xx;
          v = yy;
        }
      } else if (k === 1 || k === 9) {
        const cy = y * 0.65 - 7 * t;
        line(x * t, cy * t, x, cy, r * 1.8, k === 1 ? 3 : 2);
        dot(x, cy, r + 0.2, k === 1 ? 2 : 3);
        dot(x, cy - r, r * 0.54, 1);
        if (k === 1) shard(x, cy - r, -pi / 2, r * 1.9, r * 0.65, 1);
      } else if (k === 2 || k === 3) {
        if (k === 2) shard(x * 0.82, y * 0.82, a, 6 * burst + 0.1, r * 0.82, 1);
        else {
          const cy = y * 0.52 - 10 * 4 * t * (1 - t) + 4 * t;
          dot(x, cy, r * 1.55, 3);
          dot(x, cy - r * 0.43, r * 1.15, 2);
          line(x - r, cy - r, x + r, cy - r, 0.7, 1);
        }
      } else if (k === 4 || k === 10) {
        for (let n = 0; n < 18; n++) {
          const angle = a + t * 3 + n * 0.034,
            [u, v] = polar(angle, dist * (0.7 + n * 0.016));
          dot(u, v, (r * n) / 20, n < 14 ? 3 : 1);
        }
      } else if (k === 8 || k === 7) {
        const size = 4 * burst + 0.23;
        for (let j = 0; j < 4; j++) {
          const [u, v] = polar((j * pi) / 2 + (k === 8 ? pi / 4 : 0) + t, size);
          line(x, y, x + u, y + v, r * 0.6, j % 2 ? 1 : 2);
        }
        if (k === 8) line(x, y, ...polar(a + pi / 5, dist), 0, 3);
      } else {
        line(x * t, y * t, x, y, r, 3);
        line(x * t, y * t, x * 0.9, y * 0.9, r * 0.55, 1);
      }
      dot(x * 0.97, y * 0.97, r * 0.41, i % 2 ? 1 : 2);
    }
    if ([0, 6, 11].includes(k))
      for (let n = -25; n <= 25; n++) {
        const x = n * reach,
          y = -x * 0.46 + Math.sin(n * 0.11) * 2;
        dot(x, y, Math.max(0, 3.5 * burst * (1 - Math.abs(n) / 25)), 2);
        pixel(x, y, 0);
        if (k === 11) dot(x, -y, burst * 2, 1);
      }
    if (f < 6) {
      for (let r = 13 * burst; r > 1; r -= 1) dot(0, 0, r, 2, 0.08);
      dot(0, 0, 7 * burst, 2);
      dot(0, 0, 5 * burst, 1);
      dot(0, 0, 3 * burst, 0);
      for (let j = 0; j < 4; j++)
        line(0, 0, ...polar((j * pi) / 2 + 0.38, burst * 13), burst * 2, 0);
    }
  }
await sharp(data, {
  raw: { width: w * cols, height: w * elements.length, channels: 4 },
})
  .png()
  .toFile("public/assets/vfx/impacts.png");

// Cada fileira preserva um quadro do bestiário. A coluna zero é a máscara do flash.
for (const [key, size, count] of [
  ["a", 96, 16],
  ["b", 96, 16],
  ["boss", 256, 9],
]) {
  const { data: src, info } = await sharp(
    "public/assets/" + (key === "boss" ? "bosses/" : "enemies/") + key + ".png",
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(size * size * count * 10 * 4),
    stride = info.width / size;
  if (!Number.isInteger(stride) || stride * info.height !== size * count)
    throw Error("Atlas inválido " + key);
  for (let f = 0; f < count; f++) {
    const profile =
      deaths[
        key === "boss"
          ? 8 + Math.floor(f / 3)
          : (key === "a" ? 0 : 4) + Math.floor(f / 4)
      ];
    const spectral = profile === "spectral",
      corrupt = profile === "corrupted",
      heavy = profile === "physical",
      boss = key === "boss";
    const tint = spectral
      ? [128, 229, 255]
      : corrupt
        ? [255, 39, 68]
        : heavy
          ? [255, 190, 99]
          : boss
            ? [255, 95, 132]
            : [255, 197, 237];
    const unit = boss ? 9 : 4;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const j =
          ((Math.floor(f / stride) * size + y) * info.width +
            (f % stride) * size +
            x) *
          4;
        if (!src[j + 3]) continue;
        const u = Math.floor(x / unit),
          v = Math.floor(y / unit);
        const a = Math.sin(71 * u + 87 * v + f) * 4332,
          b = Math.sin(141 * u + 39 * v) * 5123,
          noise = a - Math.floor(a),
          spin = b - Math.floor(b);
        const start =
          (0.64 * noise + 0.36 * (spectral ? 1 - y / size : y / size)) * 0.65;
        for (let frame = 0; frame < 10; frame++) {
          const t = Math.max(0, (frame - 1) / 8),
            p = Math.max(0, (t - start) / (1 - start));
          if (p > 0.62 + spin * 0.38) continue;
          const X = Math.round(
            x +
              p *
                size *
                ((spin - 0.5) * 0.31 + (x / size - 0.5) * (boss ? 0.96 : 0.56)),
          );
          const Y = Math.round(
            y +
              size * (heavy ? 0.11 * t : 0) +
              p *
                size *
                (heavy
                  ? 0.15
                  : spectral
                    ? -0.28
                    : boss
                      ? (y / size - 0.5) * 0.85
                      : -0.19 * noise),
          );
          if (X < 0 || X >= size || Y < 0 || Y >= size) continue;
          const i = ((size * f + Y) * size * 10 + frame * size + X) * 4;
          const glow = p === 0 ? 0 : Math.min(0.93, 0.12 + p * 1.4);
          for (let c = 0; c < 3; c++)
            out[i + c] = !frame
              ? 255
              : src[j + c] * (1 - glow) + tint[c] * glow;
          out[i + 3] = src[j + 3] * (1 - p) * (spectral ? 1 - t * 0.4 : 1);
        }
      }
  }
  await sharp(out, {
    raw: { width: size * 10, height: size * count, channels: 4 },
  })
    .png()
    .toFile("public/assets/vfx/death-" + key + ".png");
}
