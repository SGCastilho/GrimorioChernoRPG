export const poses = [
  "idle",
  "walk",
  "attack",
  "casting",
  "channel",
  "hurt",
  "death",
  "ultimate",
];
export const magic = [
  "slash",
  "missile",
  "dart",
  "flow",
  "breath-start",
  "extension",
  "breath-end",
  "gather",
  "focus",
  "dragon",
  "head",
  "hit0",
  "hit1",
  "hit2",
  "hit3",
];
export const moSheets = Object.fromEntries(
  [...poses, ...magic].map((n) => [
    "mo-" + n,
    [
      "characters/mo_feng/" + (poses.includes(n) ? "sprites/" : "effects/") + n,
      ["head", "dragon"].includes(n) ? 256 : 128,
    ],
  ]),
);
export function paintWanderer(f, g, visible) {
  const m = g.mo,
    alpha = f.opt.opacity / 100,
    light = f.opt.intensity / 100;
  const image = (key, frame, x, y, w, h, a = 0, opacity = 1, depth = 1200) =>
    f.img(
      "mo-" + key,
      frame,
      x,
      y,
      w,
      depth,
      alpha * opacity,
      0xffffff,
      a,
      false,
      h,
    );
  const ahead = (key, frame, a, d, w, h, opacity = 1, depth = 1120) =>
    image(
      key,
      frame,
      g.x + Math.cos(a) * d,
      g.y + Math.sin(a) * d,
      w,
      h,
      a,
      opacity,
      depth,
    );
  for (const b of m.bolts) {
    if (!visible(b.x, b.y, 155)) continue;
    const key = ["slash", "missile", "", "dart"][b.i],
      frame = Math.floor(b.age * 18) % 4;
    const w = b.i === 0 ? 84 : b.i === 1 ? 59 : 69;
    for (let j = 0; j < Math.min(b.trail.length, 1 + f.opt.quality); j++) {
      const p = b.trail[j];
      image(
        key,
        (frame + 3 - j) % 4,
        p.x,
        p.y,
        w,
        w * 0.87,
        p.a,
        0.29 * light * (1 - j / 5),
        1080,
      );
    }
    image(
      key,
      frame,
      b.x - Math.cos(b.a) * w * 0.24,
      b.y - Math.sin(b.a) * w * 0.24,
      w,
      w,
      b.a,
    );
  }
  // Em hordas, priorize a leitura da arma e das áreas sobre faíscas repetidas.
  let impacts = g.mobs.length > 170 ? 10 + f.opt.quality * 6 : 90;
  for (const e of m.bursts) {
    if (!visible(e.x, e.y, e.size)) continue;
    if (e.name.startsWith("hit") && e.size < 100 && impacts-- <= 0) continue;
    const q = 1 - e.life / e.span,
      fade = Math.min(1, 4 * (1 - q)),
      frame = Math.min(3, Math.floor(q * 4));
    if (e.name === "dragon") {
      image(
        "dragon",
        q < 0.52 ? 0 : 1,
        e.x,
        e.y,
        e.size * (0.55 + q * 0.62),
        e.size * (0.55 + q * 0.62),
        q * 2.8,
        fade * 0.82,
        14,
      );
    } else if (e.name === "head")
      ahead(
        "head",
        q < 0.24 ? 0 : 1,
        e.a,
        48,
        e.size,
        e.size * 0.9,
        fade,
        1320,
      );
    else if (e.name === "breath-start")
      ahead(e.name, frame >> 1, e.a, 36, e.size, e.size, 0.75);
    else
      image(
        e.name,
        frame,
        e.x,
        e.y,
        e.size,
        e.name === "slash" ? e.size * 1.27 : e.size,
        e.a,
        fade,
      );
  }
  const c = m.channel;
  if (c && c.elapsed >= 0) {
    const d = c.range,
      a = c.a,
      h = 2 * d * Math.sin(c.p.angle / 2),
      k = Math.floor(c.elapsed * 16) % 4;
    ahead("flow", k, a, d * 0.49, d * 1.05, h * 1.24, 0.86);
    ahead("extension", k % 2, a, d * 0.69, d * 0.63, h * 1.14, 0.45 * light);
    if (c.ev) ahead("head", 1, a, 42, 124, 110, 0.88, 1260);
  }
  if (g.awakening > 0) {
    const q = 1 - g.awakening / 0.42;
    image(
      "dragon",
      0,
      g.x,
      g.y,
      115 + q * 185,
      115 + q * 185,
      q * 3.3,
      0.4 + 0.54 * q,
      18,
    );
  }
  if (g.form > 0) {
    const side = m.remaining > 0 ? m.facing : g.left;
    image(
      "gather",
      Math.floor(g.time * 9) % 4,
      g.x + (side ? -16 : 16),
      g.y - 12,
      41,
      48,
      g.time,
      0.72,
      1250,
    );
  }
}
