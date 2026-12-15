// Empacota os originais transparentes da ficha, sem redesenhar as animações.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { ids, evoIds, lore } from "../src/data/vaelan.js";
const dest = "public/assets/characters/vaelan/";
const src = (id) => sharp("references/" + id + ".png");
for (const dir of ["icons", "artwork", "portraits", "sprites", "effects"])
  await mkdir(dest + dir, { recursive: true });
await src("half")
  .resize(1536, 2048)
  .png()
  .toFile("references/vaelan-master.png");
await src("half")
  .resize(960, 1280)
  .webp({ quality: 93 })
  .toFile(dest + "artwork/vaelan-selection-halfbody.webp");
const face = () =>
  src("half").extract({ left: 273, top: 0, width: 536, height: 536 });
await face().resize(512).png().toFile("references/vaelan-portrait.png");
await face()
  .resize(512)
  .webp({ quality: 94 })
  .toFile(dest + "portraits/vaelan-portrait.webp");
await face()
  .resize(128)
  .png()
  .toFile(dest + "portraits/vaelan-icon.png");
const blank = (width, height) =>
  sharp({ create: { width, height, channels: 4, background: "#00000000" } });
const tile = async (file, i, cols, size) => {
  const edge = Math.floor((await src(file).metadata()).width / cols);
  const left = (i % cols) * edge,
    top = Math.floor(i / cols) * edge;
  const pixels = await src(file)
    .extract({ left, top, width: edge, height: edge })
    .raw()
    .toBuffer();
  let x0 = edge,
    y0 = edge,
    x1 = 0,
    y1 = 0;
  for (let y = 0; y < edge; y++)
    for (let x = 0; x < edge; x++) {
      const offset = (y * edge + x) * 4 + 3;
      if (pixels[offset] < size) {
        pixels[offset] = 0;
        continue;
      }
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  if (x0 === 0 && x1 === edge - 1 && y0 === 0 && y1 === edge - 1 && cols === 4)
    throw Error("Revise o alfa de " + file);
  return {
    pixels,
    raw: { width: edge, height: edge, channels: 4 },
    box: { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 },
  };
};
const icons = [
  ...ids,
  ...evoIds,
  "acumulado",
  "ressonancia",
  "vinculo",
  "proibida",
  ...lore.map((l) => l[0]),
  "pocao",
  "conquista",
];
for (const [i, name] of icons.entries()) {
  const { pixels, raw, box } = await tile("icons", i, 4, 42);
  const { data, info } = await sharp(pixels, { raw })
    .extract(box)
    .resize(198, 198, { fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
  await blank(256, 256)
    .composite([
      {
        input: data,
        left: Math.floor((256 - info.width) / 2),
        top: Math.floor((256 - info.height) / 2),
      },
    ])
    .png()
    .toFile(dest + "icons/vaelan-" + name + "-icon.png");
}
for (const [name, file, start, n] of [
  ["idle", "a", 0, 8],
  ["walk", "c", 0, 8],
  ["attack", "a", 16, 8],
  ["casting", "b", 0, 8],
  ["hurt", "b", 8, 4],
  ["death", "c", 8, 8],
  ["ultimate", "b", 16, 8],
]) {
  const layers = [];
  for (let i = 0; i < n; i++) {
    const { pixels, raw, box } = await tile(file, start + i, 4, 125);
    const scale = (file === "c" ? 126 : 121) / raw.width;
    const width = Math.round(box.width * scale),
      height = Math.round(box.height * scale);
    const input = await sharp(pixels, { raw })
      .extract(box)
      .resize(width, height, { fit: "fill" })
      .png()
      .toBuffer();
    layers.push({
      input,
      left: (i % 4) * 128 + Math.floor((128 - width) / 2),
      top: Math.floor(i / 4) * 128 + 121 - height,
    });
  }
  await blank(512, (128 * n) / 4)
    .composite(layers)
    .png({ palette: true, colours: 128, dither: 0 })
    .toFile(dest + "sprites/" + name + ".png");
}
const cuts = [
  [0, 0, 418, 406],
  [418, 0, 418, 406],
  [836, 0, 418, 406],
  [0, 410, 417, 402],
  [421, 410, 389, 402],
  [815, 492, 439, 244],
  [0, 865, 418, 305],
  [418, 826, 394, 402],
  [818, 809, 436, 445],
];
for (const [i, name] of [
  "lava",
  "caldera",
  "seal",
  "frost",
  "pillar",
  "stroke",
  "lance",
  "cone",
  "command",
].entries()) {
  const [left, top, width, height] = cuts[i];
  await src("fx")
    .extract({ left, top, width, height })
    .webp({ quality: 93 })
    .toFile(dest + "effects/" + name + ".webp");
}
