import { asset } from "../core/assets";
export function preloadArcana(f) {
  const base = "./assets/characters/vaelan/";
  for (const key of [
    "lava",
    "caldera",
    "seal",
    "frost",
    "pillar",
    "stroke",
    "lance",
    "cone",
    "command",
  ])
    f.load.image("v-" + key, asset(base + "effects/" + key + ".webp"));
  for (const key of [
    "pocao",
    "corrompido",
    "celestial",
    "acumulado",
    "vinculo",
    "proibida",
    "igneo",
    "glacial",
  ])
    f.load.image("v-" + key, asset(base + "icons/vaelan-" + key + "-icon.png"));
}
export function paintArcana(f, g, visible) {
  const a = g.arc,
    t = g.time,
    o = f.opt,
    amount = o.intensity / 100,
    opacity = o.opacity / 100;
  const dense = g.mobs.length > 170;
  const draw = (name, x, y, w, h = w, angle = 0, alpha = 1, depth = 1100) =>
    f.img(
      "v-" + name,
      0,
      x,
      y,
      w,
      depth,
      alpha * opacity,
      0xffffff,
      angle,
      false,
      h,
    );
  const spark = (x, y, n, r, color = 0xffb947) => {
    if (!o.quality || (dense && n < 10)) return;
    for (let i = 0; i < (n * o.density) / (dense ? 350 : 100); i++) {
      const phase = (t * 1.3 + i * 0.37) % 1,
        angle = i * 2.41 + t * 0.3;
      f.magic
        .fillStyle(color, (1 - phase) * opacity * amount)
        .fillCircle(
          x + Math.cos(angle) * r * (0.55 + phase * 0.45),
          y + Math.sin(angle) * r * 0.8 - phase * 35,
          2.4 - phase,
        );
    }
  };
  for (const z of a.terrain.active) {
    const { x, y, r, kind, ev } = z;
    if (!visible(x, y, r)) continue;
    const fade =
      Math.min(1, z.life * 3) *
      (0.55 + 0.3 * amount) *
      (kind === "seal" ? 0.68 : 1);
    if (z.mirrored) {
      draw("command", x, y, 2.08 * r, 2.08 * r, -t * 0.25, 0.56 * fade, -1410);
      draw("stroke", x, y, 1.8 * r, 0.43 * r, t * 0.5, 0.55 * fade, -1400);
    }
    if (kind === "seal" && ev) {
      for (const b of a.terrain.active) {
        if (
          b.kind !== "seal" ||
          b.id >= z.id ||
          Math.hypot(x - b.x, y - b.y) > r * 4
        )
          continue;
        f.magic
          .lineStyle(6, 0x170c23, 0.75 * opacity)
          .lineBetween(x, y, b.x, b.y)
          .lineStyle(1.5, 0xffcb68, opacity)
          .lineBetween(x, y, b.x, b.y);
      }
    }
    if (kind === "trail") {
      draw("lava", x, y, r * 2, r * 1.3, z.id, 0.4 * fade, -2360);
      spark(x, y, 2, r);
      continue;
    }
    const key = kind === "lava" && ev ? "caldera" : kind;
    draw(
      key,
      x,
      y,
      2.08 * r,
      2.08 * r,
      kind === "frost" ? t * 0.29 : 0,
      fade * (kind === "frost" ? 0.59 : 1),
      -2450,
    );
    if (!dense && ((ev && kind === "seal") || z.extra))
      draw("command", x, y, 2 * r, 2 * r, t * 0.35, 0.21 * fade, -2390);
    if (!dense && z.tick > 0.7 && o.flash)
      draw(
        "command",
        x,
        y,
        2 * r,
        2 * r,
        -t * 0.15,
        0.37 * (z.tick - 0.7) * amount,
        -2380,
      );
    spark(
      x,
      y,
      18,
      r,
      kind === "frost" ? 0xafffff : kind === "lava" ? 0xff8029 : 0xffcc74,
    );
    if (f.hitboxes) f.lines.lineStyle(1, 0x89ff9a, 0.8).strokeCircle(x, y, r);
  }
  for (const b of a.bolts) {
    const c = Math.cos(b.angle),
      s = Math.sin(b.angle);
    draw("lance", b.x - c * 38, b.y - s * 38, 118, 48, b.angle, 1);
    if (b.extra)
      draw("stroke", b.x - c * 58, b.y - s * 58, 150, 38, b.angle, 0.95);
  }
  for (const m of a.marks) {
    const { x, y, r, angle, width, kind, echo } = m,
      h = m.life / m.max,
      fade = Math.min(1, h * 3),
      rise = Math.min(1, (1 - h) * 5);
    if (!visible(x, y, r)) continue;
    const cx = x + (Math.cos(angle) * r) / 2,
      cy = y + (Math.sin(angle) * r) / 2;
    if (kind === "pillar") {
      draw("lava", x, y, 2 * r, r, 0, 0.55 * fade, -1750);
      draw(
        "pillar",
        x,
        y - r * 0.52 * rise,
        1.1 * r,
        1.55 * r * rise,
        0,
        fade * 0.9,
        5,
      );
      f.magic
        .lineStyle(3, 0xf5bf72, h * opacity)
        .strokeCircle(x, y, r * (1 - h * h));
      spark(x, y, 13, r);
    } else if (kind === "wave") {
      draw(
        "command",
        x,
        y,
        r * (1 - h * h),
        r * (1 - h * h),
        h,
        0.75 * fade,
        -1500,
      );
      if (o.flash)
        f.magic
          .lineStyle(7, 0xffdf84, h * opacity * amount)
          .strokeCircle(x, y, (r * (1 - h * h)) / 2);
    } else if (kind === "cone" || kind === "stroke") {
      draw(
        kind,
        cx,
        cy,
        r,
        width,
        angle,
        fade * (kind === "cone" ? 0.75 : 0.94),
      );
      if (f.hitboxes)
        f.lines
          .lineStyle(width, 0x5aff75, 0.18)
          .lineBetween(x, y, 2 * cx - x, 2 * cy - y);
    } else if (kind === "ink")
      draw("stroke", x, y, r * 2, r, -1 + h, 0.8 * fade);
    else {
      draw("igneo", x, y - r * (1 - h), r * 1.5, r * 2, 0, fade);
      spark(x, y, 8, r);
    }
    if (echo)
      draw(
        "stroke",
        kind === "cone" ? cx : x,
        kind === "cone" ? cy : y,
        Math.min(r * 1.5, 260),
        64,
        angle,
        0.82 * fade,
      );
  }
  if (g.form > 0 || g.awakening > 0) {
    const u = g.awakening > 0 ? 1 - g.awakening / 0.6 : 1,
      fade = g.awakening > 0 ? 1 : Math.min(1, g.form * 2);
    const size =
      g.awakening > 0 ? 590 * u : 204 + 390 * Math.max(0, g.form - 14);
    draw("command", g.x, g.y, size, size, 0.45 * t, 0.77 * fade, -1440);
    if (g.awakening > 0 || g.form > 14) {
      draw("acumulado", g.x, g.y - 94, 105, 105, 0, 1);
      draw("stroke", g.x, g.y - 55, 210, 65, u * 4 - 2, 0.84);
    }
    for (let n = 0; n < 5; n++) {
      const ang = n * 1.257 + 1.4 * t;
      draw(
        n === 0 ? "vinculo" : "celestial",
        g.x + Math.cos(ang) * 91,
        g.y + Math.sin(ang) * 76 - 7,
        n === 0 ? 65 : 30,
        undefined,
        ang,
        fade,
      );
    }
    spark(g.x, g.y, 28, 102);
  }
}
