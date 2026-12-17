import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const source = (n) => "references/storm/" + n + ".png";
const blank = (w, h) =>
  sharp({
    create: { width: w, height: h, channels: 4, background: "#00000000" },
  });
const png = (s) => s.png().toBuffer();
async function cells(n, side, body = false) {
  const data = await sharp(source(n))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = data.info;
  const out = [];
  for (let k = 0; k < 16; k++) {
    const col = k % 4,
      row = k >> 2;
    const left = Math.round((w * col) / 4),
      top = Math.round((h * row) / 4);
    const width = Math.round((w * (col + 1)) / 4) - left,
      height = Math.round((h * (row + 1)) / 4) - top;
    const input = await sharp(source(n))
      .extract({ left, top, width, height })
      .ensureAlpha()
      .raw()
      .toBuffer();
    // Keep components with a central anchor. Remove stray slivers from neighboring cells.
    const keep = new Set(),
      pending = [];
    for (let y = height >> 2; y < height * 0.75; y++)
      for (let x = width >> 2; x < width * 0.75; x++)
        if (input[(x + y * width) * 4 + 3] > 75) pending.push(x + y * width);
    while (pending.length) {
      const a = pending.pop();
      if (keep.has(a) || !(input[a * 4 + 3] > 15)) continue;
      keep.add(a);
      if (a % width) pending.push(a - 1);
      if ((a + 1) % width) pending.push(a + 1);
      pending.push(a - width, a + width);
    }
    for (let i = 0; i < width * height; i++)
      if (
        !keep.has(i) &&
        (body ||
          i % width < 10 ||
          i % width > width - 11 ||
          i < width * 10 ||
          i > width * (height - 10))
      )
        input[i * 4 + 3] = 0;
    let buf = await png(sharp(input, { raw: { width, height, channels: 4 } }));
    if (body) buf = await png(sharp(buf).trim({ threshold: 15 }));
    const picture = await sharp(buf)
      .resize({
        width: body ? 126 : side - 6,
        height: body ? 116 : side - 6,
        fit: "inside",
      })
      .png()
      .toBuffer({ resolveWithObject: true });
    out.push(
      await png(
        blank(side, side).composite([
          {
            input: picture.data,
            left: Math.floor((side - picture.info.width) / 2),
            top: body
              ? 122 - picture.info.height
              : Math.floor((side - picture.info.height) / 2),
          },
        ]),
      ),
    );
  }
  return out;
}
async function strip(path, images, size = 128) {
  await blank(size * images.length, size)
    .composite(images.map((input, j) => ({ input, left: j * size, top: 0 })))
    .png()
    .toFile(path + ".png");
}
const root = "public/assets/characters/";
const seq = [
  [
    [4, 5, 6, 7],
    [8, 25, 26, 27],
    [21, 22, 9, 10, 11],
    [8, 11, 14, 11],
    [4, 8, 12, 7],
    [21, 22, 23, 10],
    [4, 8, 5, 6, 26, 27],
    [24, 25, 6, 26, 11],
    [8, 9, 10, 23, 14],
    [21, 11, 10, 14, 11],
    [24, 25, 12, 26, 27],
    [13, 21, 22, 23, 10, 14],
  ],
  [
    [4, 20, 21, 7],
    [13, 22, 10, 7],
    [28, 29, 30, 31],
    [22, 24, 25, 26, 27],
    [12, 20, 6, 7],
    [8, 9, 6, 23],
    [20, 21, 8, 9, 5, 7],
    [4, 22, 26, 10, 23],
    [28, 5, 29, 30, 8, 31],
    [27, 24, 25, 26, 11, 6],
    [12, 5, 6, 8, 9],
    [20, 21, 24, 25, 8, 9, 6, 23],
  ],
];
for (const [red, name] of ["kimi", "akane"].entries()) {
  const dir = root + name + "/";
  for (const d of ["sprites", "effects", "icons", "artwork", "portraits"])
    await mkdir(dir + d, { recursive: true });
  const src = source(name);
  await sharp(src)
    .resize(960, 1280)
    .webp({ quality: 94 })
    .toFile(dir + "artwork/" + name + "-selection-halfbody.webp");
  const face = await png(
    sharp(src)
      .extract({ left: red ? 210 : 245, top: 0, width: 670, height: 670 })
      .resize(512),
  );
  await sharp(face)
    .webp({ quality: 94 })
    .toFile(dir + "portraits/" + name + "-portrait.webp");
  await sharp(face)
    .resize(128)
    .toFile(dir + "portraits/" + name + "-icon.png");
  const icons = await cells(red ? "crimson" : "azure", 256);
  for (let k = 0; k < 16; k++)
    await sharp(icons[k])
      .resize(230)
      .extend({
        top: 13,
        right: 13,
        left: 13,
        bottom: 13,
        background: "#00000000",
      })
      .toFile(
        dir +
          "icons/" +
          name +
          "-" +
          (k < 12 ? "skill" + k : (red ? "sigil" : "item") + (k - 12)) +
          "-icon.png",
      );
  const frames = [
    ...(await cells(name + "-poses", 128, true)),
    ...(await cells(name + "-motion", 128, true)),
  ];
  const rows = {
    idle: red ? [0, 27, 0, 12] : [28, 29, 30, 31, 30, 29],
    walk: [16, 17, 18, 19],
    hurt: [0, 3, 13, 3],
    death: [3, 13, 15],
    rise: red ? [13, 5, 14, 20, 21, 7] : [4, 8, 21, 22, 23, 14],
    return: red ? [7, 12, 4, 13] : [13, 14, 11, 7],
    ...Object.fromEntries(seq[red].map((v, i) => ["art" + i, v])),
  };
  for (const [id, indices] of Object.entries(rows))
    await strip(
      dir + "sprites/" + id,
      indices.map((i) => frames[i]),
    );
  const fx = await cells(red ? "redfx" : "bluefx", 128);
  for (let j = 0; j < 4; j++)
    await strip(dir + "effects/phase" + j, fx.slice(4 * j, 4 * j + 4));
  // Each manifestation has a dedicated animated effect. Layer the evolved charge and secondary arcs.
  for (let j = 0; j < 12; j++) {
    const k =
      [
        [0, 1, 1, 2, 3, 1],
        [0, 1, 2, 3, 0, 0],
      ][red][j % 6] * 4;
    const phases = [];
    for (let t = 0; t < 4; t++) {
      const layers = [{ input: fx[k + t], left: 0, top: 0 }];
      if (
        j >= 6 ||
        j % 6 === 5 ||
        (!red && j % 6 === 1) ||
        (red && j % 6 === 4)
      ) {
        const radius = j >= 6 ? 88 : 58;
        const echo = await png(
          sharp(fx[(k + (j % 6 === 4 ? 12 : 0) + ((t + 1) % 4)) % 16])
            .flop()
            .resize(radius),
        );
        for (const x of [0, 128 - radius])
          layers.unshift({
            input: echo,
            left: x,
            top: Math.floor((128 - radius) / 2),
          });
      }
      phases.push(await png(blank(128, 128).composite(layers)));
    }
    await strip(dir + "effects/art" + j, phases);
  }
}
await sharp(source("cover"))
  .resize(1920, 1080)
  .webp({ quality: 93 })
  .toFile("public/assets/ui/crimson.webp");
