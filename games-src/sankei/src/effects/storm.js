const frames = [
  [4, 4, 5, 4, 4, 4, 6, 5, 5, 5, 5, 6],
  [4, 4, 4, 5, 4, 4, 6, 5, 6, 6, 5, 8],
];
export const atlas = ["kimi", "akane"].flatMap((name, red) => {
  const normal = {
    idle: red ? 4 : 6,
    walk: 4,
    hurt: 4,
    death: 3,
    rise: red ? 6 : 6,
    return: 4,
  };
  const art = frames[red].map((n, i) => ["art" + i, n]);
  return [
    ...Object.entries(normal),
    ...art,
    ...art.map(([id]) => ["fx" + id, 4]),
    ...[0, 1, 2, 3].map((i) => ["fxphase" + i, 4]),
  ].map(([id, n]) => ({
    name,
    id,
    n,
    key: name + "-" + id,
    path:
      "characters/" +
      name +
      "/" +
      (id.startsWith("fx") ? "effects/" + id.slice(2) : "sprites/" + id),
  }));
});
export const stormSheets = Object.fromEntries(
  atlas.map((s) => [s.key, [s.path, 128]]),
);
export function poseStorm(g, death) {
  const m = g.storm,
    red = +(g.form > 0),
    a = m.pose;
  const use = (id, n, q, flip = g.left) => ({
    key: (red ? "akane-" : "kimi-") + id,
    frame: Math.max(0, Math.min(n - 1, Math.floor(n * q))),
    flip,
    alpha: 1,
  });
  if (death) return use("death", 3, death / 500);
  if (g.awakening) return use("rise", 6, 1 - g.awakening / 0.72);
  if (m.turn)
    return use(red ? "rise" : "return", red ? 6 : 4, 1 - m.turn / 0.39);
  if (g.hurtPose > 0.12) return use("hurt", 4, 1 - g.hurtPose / 0.24);
  if (a) {
    const i =
      red && a.index % 6 === 5 && a.variant
        ? [a.index, 0, 6][a.variant]
        : a.index;
    return use("art" + i, frames[red][i], a.t / a.life, Math.cos(a.a) < 0);
  }
  return use(
    g.moving ? "walk" : "idle",
    g.moving || red ? 4 : 6,
    (g.time * (g.moving ? 2.9 : 0.9)) % 1,
  );
}
export function paintStorm(f, g, visible) {
  const m = g.storm,
    t = g.time,
    red = g.form > 0,
    alpha =
      (f.opt.opacity / 100) *
      Math.min(1, 0.25 + (0.75 * f.opt.intensity) / 100) *
      Math.max(0.38, 1 - m.fx.length / 120),
    loop = Math.floor(t * 16) % 4;
  const fx = (r, id, k, x, y, w, h = w, a = 0, o = 1, z = 1100) =>
    f.img(
      (r ? "akane" : "kimi") + "-fx" + id,
      k,
      x,
      y,
      w,
      z,
      o * alpha,
      0xffffff,
      a,
      false,
      h,
    );
  const arc = (o, b, k) =>
    fx(
      false,
      "art1",
      k,
      (o.x + b.x) / 2,
      (o.y + b.y) / 2,
      33,
      Math.hypot(b.x - o.x, b.y - o.y) * 1.2,
      Math.atan2(b.y - o.y, b.x - o.x) - Math.PI / 2,
      0.68,
    );
  if (g.awakening || m.turn || red) {
    const q = g.awakening ? 1 - g.awakening / 0.72 : 1;
    fx(
      red,
      "phase3",
      loop,
      g.x,
      g.y,
      red && !m.turn ? 79 : 90 + 110 * q,
      red && !m.turn ? 37 : 74,
      t * 2,
      0.65,
      22,
    );
    if (g.awakening && q > 0.46) {
      f.img(
        "akane-rise",
        Math.min(5, Math.floor(q * 6)),
        g.x + 15,
        g.y - 40,
        135,
        24,
        0.6 * q,
        0xff829d,
        0,
        g.left,
      );
      fx(true, "phase2", loop, g.x, g.y - 23, 140, 125, -t, 0.85);
    }
  }
  if (m.guard)
    fx(
      red,
      red ? "phase3" : "art4",
      loop,
      g.x,
      g.y - 15,
      107,
      108,
      t * 1.7,
      0.57,
    );
  for (const z of m.zones) {
    const p = z.p;
    if (p.red || p.i !== 3) continue;
    const pos = (j) => {
      const a = z.phase + (j * 2 * Math.PI) / p.count;
      return {
        x: g.x + Math.cos(a) * p.radius,
        y: g.y + Math.sin(a) * p.radius,
      };
    };
    for (let j = 0; j < p.count; j++) {
      const o = pos(j);
      if (p.ev) arc(o, pos(j + 1), loop);
      for (let k = 2; k >= 0; k--) {
        const b = pos(j - k * 0.029 * p.count);
        fx(
          false,
          p.ev ? "art9" : "art3",
          (loop + j) % 4,
          b.x,
          b.y,
          51 - 8 * k,
          51 - 8 * k,
          t * 5,
          1 / (k + 1),
        );
      }
    }
  }
  for (const b of m.bolts)
    if (visible(b.x, b.y, 125)) {
      const k = Math.floor(b.age * 24) % 4;
      fx(false, b.p.ev ? "art6" : "art0", k, b.x, b.y, 102, 50, b.a);
      fx(
        false,
        "phase0",
        (k + 3) % 4,
        b.x - 38 * Math.cos(b.a),
        b.y - 38 * Math.sin(b.a),
        71,
        24,
        b.a,
        0.48,
      );
    }
  for (const v of m.fx) {
    if (!visible(v.x, v.y, 390)) continue;
    const { x, y, r, red: R, a, kind } = v,
      q = v.t / v.life,
      k = Math.min(3, Math.floor(q * 4)),
      fade = Math.min(1, (1 - q) * 3),
      id = "art" + v.index;
    if (kind === "link") {
      if (!R) arc(v, v.end, k);
      else {
        fx(
          true,
          id,
          k,
          (x + v.end.x) / 2,
          (y + v.end.y) / 2,
          r + 55,
          60,
          a,
          fade,
        );
        for (let j = 2; j >= 0; j--) {
          const d = r * Math.max(0, Math.min(1, q * 1.55 - j * 0.19));
          f.img(
            "akane-art1",
            k,
            x + d * Math.cos(a),
            y - 17 + d * Math.sin(a),
            87,
            1150,
            (0.56 * fade) / (1 + j),
            0xff657a,
            0,
            Math.cos(a) < 0,
          );
        }
      }
    } else if (kind === "bolt") {
      fx(false, id, k, x, y - r * 1.3, 1.95 * r, 3.05 * r, 0, fade);
      fx(false, "phase3", k, x, y, 2 * r, r, 0, fade, 21);
    } else if (kind === "slash") {
      fx(
        true,
        id,
        k,
        x + Math.cos(a) * r * 0.45,
        y + Math.sin(a) * r * 0.45,
        1.42 * r,
        1.92 * r,
        a + (q - 0.5) * (v.variant === 1 ? -1 : 1),
        fade * 0.67,
        24,
      );
    } else if (kind === "quake" || kind === "spin" || kind === "burst") {
      fx(
        R,
        kind === "burst" ? "phase3" : id,
        k,
        x,
        y,
        r * 2,
        r * 2,
        a + q * (kind === "spin" ? 2 : 0.23),
        fade * 0.53,
        23,
      );
      if (kind === "quake" && v.index >= 6)
        for (let j = 0; j < 3; j++)
          fx(
            true,
            "phase0",
            k,
            x + Math.cos(a + j * 2) * r * 0.62,
            y + Math.sin(a + j * 2) * r * 0.62,
            r,
            r,
            -Math.PI / 2,
            0.64 * fade,
          );
    } else if (kind === "mark")
      fx(false, "phase3", k, x, y, 2 * r, r, 0, 0.54, 21);
    else fx(R, "phase2", k, x, y - 12, r, r, a + t * 2, fade);
  }
}
