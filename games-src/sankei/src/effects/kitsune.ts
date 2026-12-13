import type { Field } from "../scenes/field";
import type { Run } from "../core/run";
import { stage, colors } from "../data/spirits";
import { tau } from "../entities/enemy";
const { sin, cos, min, max } = Math;
export function tails(
  f: Field,
  x: number,
  y: number,
  scale: number,
  t: number,
  alpha: number,
  heading: number,
) {
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.42 + 0.05 * sin(t * 3 + j * 1.53) + heading;
    const length = scale * (1 - 0.042 * Math.abs(j) + 0.031 * sin(4 * t + j));
    f.img(
      "spirit",
      1,
      x + sin(a) * length * 0.49,
      y - cos(a) * length * 0.49,
      length * 0.57,
      16 - Math.abs(j),
      alpha,
      0xffffff,
      a,
      j < 0,
      length,
    );
  }
}
export function paint(f: Field, g: Run) {
  const { x, y, time: t, spirits: s } = g,
    o = f.opt,
    q = o.quality,
    alpha = (o.opacity / 100) * (0.51 + (0.49 * o.intensity) / 100),
    intensity = o.intensity / 100,
    particles = o.density / 100;
  const L = f.magic;
  const fire = (
    x: number,
    y: number,
    size: number,
    tone: number,
    a = 0,
    power = 1,
  ) => f.img("spirit", 3 + tone, x, y, size, 1450, alpha * power, 0xffffff, a);
  const petal = (x: number, y: number, a: number, size: number, v: number) =>
    f.img("fx", 8, x, y, size, 1500, v * alpha, 0xffffff, a);
  const seal = (x: number, y: number, r: number, a: number, tone: number) => {
    if (q > 0) {
      for (let j = 0; j < 6; j++) {
        const angle = (j * tau) / 6 - t * 0.31;
        L.lineStyle(1.3, colors[tone], a * 0.46).strokeCircle(
          x + r * 0.51 * cos(angle),
          y + r * 0.51 * sin(angle),
          r * 0.42,
        );
      }
    }
    L.lineStyle(2.1, colors[tone], a).strokeCircle(x, y, r);
    L.lineStyle(0.8, colors[tone], a * 0.64).strokeCircle(x, y, r * 0.93);
    for (let j = 0; j < 6 + tone; j++) {
      const angle = (j * tau) / (6 + tone) + t * 0.82,
        c = cos(angle),
        d = sin(angle);
      if (q > 0)
        L.lineStyle(1.35, colors[tone], a * 0.52).lineBetween(
          x + c * r,
          y + d * r,
          x + cos(angle + (tau * 2) / (6 + tone)) * r,
          y + sin(angle + (tau * 2) / (6 + tone)) * r,
        );
      fire(
        x + r * c,
        y + r * d - 10,
        37 + tone * 4,
        tone === 3 ? j % 4 : tone,
        sin(t * 5 + j) * 0.23,
        0.96,
      );
    }
  };
  const sign = g.left ? -1 : 1;
  if (!g.form) {
    const a = -sign * (1.28 + 0.17 * sin(t * 3.2));
    f.img(
      "spirit",
      2,
      x + sin(a) * 21,
      y - cos(a) * 21 - 2,
      42,
      18,
      1,
      0xffffff,
      a,
      !g.left,
      47,
    );
  } else {
    const fade = min(1, g.form * 2.3, (12 - g.form) * 5);
    tails(f, x, y + 3, 96, t, fade * 0.91, sign * -0.08);
    f.img(
      "mandala",
      0,
      x,
      y + 19,
      118,
      -60,
      0.62 * alpha * fade,
      0xffffff,
      0,
      false,
      56,
    );
    if (
      g.moving &&
      q &&
      particles &&
      g.frame % 4 === 0 &&
      s.lastTrail !== g.frame
    ) {
      s.lastTrail = g.frame;
      s.mark(g, 10, 30, 0.34, 3);
    }
  }
  if (g.awakening > 0 || g.form > 11.5) {
    const p =
      g.awakening > 0 ? (0.55 - g.awakening) / 0.55 : 1 + (12 - g.form) * 2;
    const fade = min(1, p * 2.6, 2 - p);
    f.img(
      "mandala",
      0,
      x,
      y + 14,
      208 + 70 * p,
      -61,
      fade * alpha,
      0xffffff,
      t * 2,
      false,
      140,
    );
    const h = min(1, p * 1.4);
    tails(f, x, y - 59, 235 * h, t, fade * 0.97, 0);
    f.img("spirit", 0, x, y - 49 - 59 * h, 188 * h, 19, fade, 0xffffff, 0);
    for (let j = 0; j < 24 * particles; j++) {
      const a = j * 2.4 + p,
        r = 135 * p;
      petal(x + r * cos(a), y + r * sin(a) - p * 75, a, 18, fade);
    }
  }
  if (g.awakening || (g.form && g.cast > 0))
    fire(x + (g.castLeft ? -1 : 1) * 23, y - 35, 34, g.awakening ? 0 : 3);
  if (s.aura > 0)
    seal(x, y, s.radius, 0.88 * alpha, stage(g.l[3], g.evolved[3]));
  for (const m of s.marks) {
    const { i, r, x, y, tone, a, span } = m,
      z = m.life / m.total,
      p = 1 - z,
      c = colors[tone],
      v = alpha * min(1, z * 1.6),
      d = r * (1 - z * z);
    if (i === 1) {
      const radius = r * (0.6 + 0.4 * (1 - z * z));
      for (let k = 0; k < 2 + tone; k++) {
        const rr = radius * (1 - k * 0.053);
        L.lineStyle(
          k === 0 ? 4 : 1.5,
          k === 1 ? 0xfffdec : tone === 3 ? colors[k % 4] : c,
          v,
        )
          .beginPath()
          .arc(
            x,
            y,
            rr,
            a - span * 0.5 + k * 0.07,
            a + span * 0.5 - k * 0.07,
            false,
          )
          .strokePath();
      }
      for (let k = 0; k <= 12; k++) {
        const angle = a - span * 0.5 + (span * k) / 12;
        L.lineStyle(1.5, c, v * 0.42).lineBetween(
          x + cos(angle) * radius * 0.14,
          y + sin(angle) * radius * 0.14,
          x + cos(angle) * radius,
          y + sin(angle) * radius,
        );
        if (q && k < 12 * particles)
          petal(
            x + cos(angle) * radius,
            y + sin(angle) * radius,
            t + angle,
            18,
            v,
          );
      }
    } else if (i === 2) {
      const u = cos(a),
        w = sin(a);
      // Parallel bands have flat ends at exactly the two planes tested by the beam.
      for (const k of [1, 0.68, 0.26]) {
        L.lineStyle(
          r * 2 * k,
          k === 0.26 ? 0xffffff : c,
          v * (k === 1 ? 0.36 : 0.86),
        ).lineBetween(x, y, x + span * u, y + span * w);
      }
      for (let k = 0; k < 6 + tone * 2; k++) {
        const h = span * ((k * 0.16 + p) % 1);
        fire(
          x + h * u,
          y + h * w,
          2 * r,
          tone === 3 ? k % 4 : tone,
          a + 1.57,
          v,
        );
      }
    } else if (i === 7) {
      L.lineStyle(1.6, c, 0.52 * alpha).strokeCircle(x, y, r * 0.85);
      if (m.life <= 0.32) {
        const h = m.life / 0.32;
        fire(x + h * 102, y - h * 270, 80, tone, 0.38);
      }
    } else if (i === 8) {
      f.img(
        "spirit",
        0,
        x + cos(a) * p * 87,
        y + sin(a) * p * 87,
        r,
        23,
        v * 0.7,
        0xffffff,
      );
    } else if (i === 10) {
      fire(x, y + 5, r, Math.floor(m.total * 100 + x) & 3, 0, z * 0.53);
    } else {
      const big = i === 6;
      if (i === 9 && r <= 22) {
        fire(x, y, 52, tone, 0, v);
        continue;
      }
      if (i === 4 || i === 9 || big) {
        if (o.flash && q)
          L.fillStyle(c, 0.15 * z * intensity).fillCircle(x, y, d);
        fire(x, y - r * 0.25, min(120, r * 1.5), tone, 0, v * 0.88);
        if ((i === 9 && q > 1) || big)
          f.img("mandala", 0, x, y, d * 2, 12, 0.55 * v, 0xffffff, t);
      }
      for (let j = 0; j < (i === 5 || big ? 3 : 1); j++) {
        L.lineStyle(
          j ? 1 : 2 + intensity * 2,
          j && tone === 3 ? colors[j - 1] : c,
          v * 0.83,
        ).strokeCircle(x, y, d * (1 - 0.12 * j));
      }
      if (i !== 3 && q > 0)
        for (let j = 0; j < (big ? 32 : i === 9 ? 2 : 7) * particles; j++) {
          const a = j * 2.399 + p * 0.5;
          petal(x + cos(a) * d, y + sin(a) * d, a + t, 12 + tone * 2, z);
        }
    }
  }
}
