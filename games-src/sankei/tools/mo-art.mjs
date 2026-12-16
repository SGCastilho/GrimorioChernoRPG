import sharp from "sharp";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const base = "public/assets/characters/mo_feng/",
  ref = "references/mo/";
const blank = (w, h = w) =>
  sharp({
    create: { width: w, height: h, channels: 4, background: "#00000000" },
  });
for (const dir of ["icons", "sprites", "effects", "artwork", "portraits"])
  await fs.mkdir(base + dir, { recursive: true });
const illustration = sharp(ref + "half.png");
await illustration
  .clone()
  .resize(1536, 2048)
  .png()
  .toFile(ref + "master.png");
await illustration
  .clone()
  .resize(960, 1280)
  .webp({ quality: 93 })
  .toFile(base + "artwork/mo_feng-selection-halfbody.webp");
const portrait = illustration
  .clone()
  .extract({ left: 198, top: 0, width: 615, height: 615 });
await portrait
  .clone()
  .resize(512)
  .webp({ quality: 92 })
  .toFile(base + "portraits/mo_feng-portrait.webp");
await portrait
  .clone()
  .resize(128)
  .png()
  .toFile(base + "portraits/mo_feng-icon.png");
const manifest = {};
const atlas = [];
const keys =
  "corte misseis sopro dardos horizonte constelacao abissal ecos bainha contas escama memorias percepcao disciplina memoria silencio".split(
    " ",
  );
async function cell(source, row, col, body = false) {
  const n = source === "dragon" ? 2 : 4;
  const img = sharp(ref + source + ".png");
  const { width: w, height: h, hasAlpha } = await img.metadata();
  assert(hasAlpha);
  const xs =
    source === "body" && row === 2
      ? [0, 300, 590, 945, w]
      : source === "body2" && row === 3
        ? [0, 300, 598, 920, w]
        : Array.from({ length: n + 1 }, (_, i) => Math.round((w * i) / n));
  const ys =
    source === "vfx"
      ? [0, 350, 600, 932, h]
      : Array.from({ length: n + 1 }, (_, i) => Math.round((h * i) / n));
  const width = xs[col + 1] - xs[col],
    height = ys[row + 1] - ys[row];
  const raw = await img
    .extract({ left: xs[col], top: ys[row], width, height })
    .ensureAlpha()
    .raw()
    .toBuffer();
  let l = width,
    t = height,
    r = 0,
    b = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const k = 4 * (y * width + x) + 3,
        edge = Math.min(x, width - x - 1, y, height - y - 1);
      if (!body)
        raw[k] = Math.round(raw[k] * Math.min(1, edge / (n === 2 ? 34 : 12)));
      if (raw[k] < 12) raw[k] = 0;
      if (raw[k] > 55) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
    }
  assert(r > l && b > t, "Quadro vazio " + source);
  if (body && Math.min(l, t, width - 1 - r, height - 1 - b) < 2)
    console.warn("Conferir recorte", source, row, col, l, t, r, b);
  const crop = sharp(raw, { raw: { width, height, channels: 4 } });
  if (body || source === "icons")
    crop.extract({ left: l, top: t, width: r - l + 1, height: b - t + 1 });
  if (source === "vfx" && row === 0) crop.flop();
  return crop;
}
for (let i = 0; i < keys.length; i++) {
  const c = await cell("icons", i >> 2, i % 4);
  const input = await c
    .resize(208, 208, { fit: "contain", background: "#0000" })
    .png()
    .toBuffer();
  await blank(256)
    .composite([{ input }])
    .png()
    .toFile(base + "icons/mo_feng-" + keys[i] + "-icon.png");
}
const sizes = { dragon: 256, head: 256 };
async function sheet(name, source, row, body = false, order = [0, 1, 2, 3]) {
  const size = sizes[name] ?? 128,
    frames = [],
    hashes = new Set();
  for (let k = 0; k < order.length; k++) {
    const c = await cell(source, row, order[k], body);
    const bound = body
      ? Math.min(
          118,
          Math.round((row === 2 && source === "body" ? 0.34 : 0.365) * 290),
        )
      : size - 6;
    const { data: input, info } = await c
      .resize(body ? 118 : bound, bound, { fit: "inside" })
      .png()
      .toBuffer({ resolveWithObject: true });
    const top = body ? 121 - info.height : Math.floor((size - info.height) / 2);
    const buffer = await blank(size)
      .composite([{ input, top, left: Math.floor((size - info.width) / 2) }])
      .raw()
      .toBuffer();
    const hash = createHash("sha256").update(buffer).digest("hex");
    assert(!hashes.has(hash), name + " duplicado");
    hashes.add(hash);
    let mass = 0;
    for (let i = 3; i < buffer.length; i += 4) {
      const x = (i >> 2) % size,
        y = Math.floor((i >> 2) / size);
      if (x === 0 || y === 0 || x === size - 1 || y === size - 1)
        assert.equal(buffer[i], 0, name + " cortado");
      mass += buffer[i];
    }
    assert(mass > 5000);
    frames.push(buffer);
  }
  const dir = body ? "sprites/" : "effects/";
  const layers = frames.map((input, i) => ({
    input,
    raw: { width: size, height: size, channels: 4 },
    left: size * i,
    top: 0,
  }));
  const strip = await blank(size * frames.length, size)
    .composite(layers)
    .png({ palette: body, colours: 256 })
    .toBuffer();
  await fs.writeFile(base + dir + name + ".png", strip);
  if (body) atlas.push({ input: strip, left: 0, top: atlas.length * 128 });
  const loop = ["idle", "walk", "flow", "missile", "dart"].includes(name);
  const delta = (a, b) =>
    a.reduce((v, p, i) => v + Math.abs(p - b[i]), 0) / a.length;
  const changes = frames.slice(1).map((f, i) => delta(f, frames[i]));
  if (loop)
    assert(
      delta(frames.at(-1), frames[0]) < Math.max(...changes) * 3,
      name + " loop",
    );
  manifest[name] = {
    file: dir + name + ".png",
    size,
    frames: frames.length,
    anchorY: body ? 121 : size / 2,
    loop,
  };
}
for (const [i, n] of "idle walk attack casting channel hurt death ultimate"
  .split(" ")
  .entries())
  await sheet(n, i < 4 ? "body" : "body2", i % 4, true);
for (const [i, n] of ["slash", "missile", "flow", "dart"].entries()) {
  await sheet(n, "vfx", i);
  await sheet("hit" + i, "hits", i);
}
for (const [name, src, row, order] of [
  ["dragon", "dragon", 0, [0, 1]],
  ["head", "dragon", 1, [0, 1]],
  ["breath-start", "vfx", 2, [0, 1]],
  ["extension", "vfx", 2, [2, 3]],
  ["breath-end", "vfx", 2, [3, 2, 1, 0]],
  ["gather", "hits", 1, [3, 2, 1, 0]],
  ["focus", "hits", 3, [3, 2, 1, 0]],
])
  await sheet(name, src, row, false, order);
await blank(512, 1024)
  .composite(atlas)
  .png()
  .toFile(ref + "preview.png");
await fs.writeFile(
  ref + "atlas.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(
  "Mo Feng",
  Object.keys(manifest).length,
  "folhas",
  Object.values(manifest).reduce((v, x) => v + x.frames, 0),
  "quadros",
  keys.length,
  "ícones",
);
