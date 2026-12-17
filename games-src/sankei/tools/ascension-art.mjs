import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const source = "references/ascension.png",
  dir = "public/assets/shared/icons/";
await mkdir(dir, { recursive: true });
const { width, height, hasAlpha } = await sharp(source).metadata();
assert(hasAlpha);
const edges = [0, 0.323, 0.675, 1].map((x) => Math.round(width * x));
for (const [i, key] of ["standard", "manual", "auto"].entries()) {
  const png = await sharp(source)
    .extract({ left: edges[i], top: 0, width: edges[i + 1] - edges[i], height })
    .resize(222, 222, { fit: "contain", background: "#0000" })
    .extend({ top: 17, left: 17, right: 17, bottom: 17, background: "#0000" })
    .png()
    .toBuffer();
  const m = await sharp(png).metadata();
  assert.equal(m.width, 256);
  assert.equal(m.height, 256);
  assert(m.hasAlpha);
  await sharp(png).toFile(dir + "asc-" + key + ".png");
}
