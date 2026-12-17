import { spiritProfile as profile } from "../systems/ascension";
import { bonus } from "../data/meta";
import type { Run } from "../core/run";
import { Point, dist } from "../entities/enemy";
import { spell, stage } from "../data/spirits";
type Mark = Point & {
  i: number;
  r: number;
  life: number;
  total: number;
  tone: number;
  a: number;
  span: number;
};
type Attack = Point & {
  i: number;
  wait: number;
  j: number;
  d: number;
  p: ReturnType<typeof spell>;
  a: number;
  tone: number;
};
export class Spirits {
  lastTrail = -1;
  cd = Array<number>(6).fill(0);
  pending: Attack[] = [];
  marks: Mark[] = [];
  pool: Mark[] = [];
  aura = 0;
  radius = 0;
  tick = 0;
  pulse = 0;
  mark(
    pos: Point,
    i: number,
    r: number,
    life: number,
    tone: number,
    a = 0,
    span = 0,
  ) {
    if (this.marks.length >= 96) return;
    const m = this.pool.pop() || ({} as Mark);
    Object.assign(m, {
      x: pos.x,
      y: pos.y,
      i,
      r,
      life,
      total: life,
      tone,
      a,
      span,
    });
    this.marks.push(m);
  }
  cast(g: Run, i: number) {
    const level = g.l[i],
      ev = g.evolved[i],
      tone = stage(level, ev),
      p = profile(g, i);
    const target = g.nearest(g);
    if (!level || !target) return false;
    p.radius *= g.s.area;
    if (
      (i === 1 || i === 5 || i === 3) &&
      dist(g, target) > (p.radius + target.r + 18) ** 2
    )
      return false;
    const a = Math.atan2(target.y - g.y, target.x - g.x);
    if (g.cast <= 0 || i === 1 || i === 2) {
      g.cast = 0.36;
      g.casting = i > 1;
      g.castLeft = target.x < g.x;
    }
    this.cd[i] = p.cd;
    g.emit("o" + i);
    if (i === 3) {
      this.aura = p.duration * g.s.duration;
      this.radius = p.radius;
      this.tick = 0;
      this.pulse = 0;
      return true;
    }
    // Bias meteors toward a sampled dense group while retaining independent scattered hits.
    const count = p.n + (i === 0 || i === 4 ? g.s.mult : 0);
    const targets =
      i === 4 || (i === 0 && count > 1)
        ? g.mobs
            .filter(
              (e) =>
                e.hp > 0 &&
                Math.abs(e.x - g.x) < g.w * 0.46 &&
                Math.abs(e.y - g.y) < g.h * 0.46 &&
                dist(g, e) < 500 ** 2,
            )
            .sort((u, v) => dist(g, u) - dist(g, v))
        : [target];
    if (!targets.length) targets.push(target);
    for (let j = 0; j < count && this.pending.length < 96; j++) {
      let t = targets[j % targets.length],
        wait =
          [0.045, 0.16, 0.23, 0, 0.09, 0.28][i] * j +
          (i === 1
            ? 0.11
            : i === 4
              ? 0.32 / ((1 + bonus(g.b, "projectile") / 100) * p.velocity)
              : 0);
      let x = t.x,
        y = t.y;
      if (i === 4) {
        let best = -1;
        for (let s = 0; s < (j % 3 ? 4 : 1); s++) {
          const u = targets[Math.floor(Math.random() * targets.length)];
          let score = Math.random();
          g.grid.visit(u.x, u.y, p.radius * 0.7, () => score++);
          if (score > best) {
            best = score;
            t = u;
          }
        }
        x = t.x + (Math.random() - 0.5) * p.radius * 0.65;
        y = t.y + (Math.random() - 0.5) * p.radius * 0.65;
        this.mark({ x, y }, 7, p.radius, wait, tone);
      }
      this.pending.push({
        i,
        j,
        x,
        y,
        wait,
        d: p.damage * g.s.damage,
        p,
        tone,
        a: i === 0 ? Math.atan2(y - g.y, x - g.x) : a,
      });
    }
    return true;
  }
  release(g: Run, b: Attack) {
    const { i, j, d, p, tone } = b,
      ev = tone === 3,
      r = p.radius,
      a = b.a + (i === 1 && ev ? [0, -0.48, 0.48][j] : 0),
      u = Math.cos(a),
      v = Math.sin(a);
    if (!i) {
      g.shots.fire(
        g,
        a,
        p.speed * g.s.projectile,
        0,
        d,
        r,
        p.pierce,
        1.35 * g.s.duration,
      );
      if (ev && j % 3 === 0) this.mark(g, 8, 54, 0.32, tone, a);
    } else if (i === 1 || i === 2) {
      const length = i === 1 ? r : p.range;
      this.mark(g, i, r, 0.33, tone, a, i === 1 ? p.angle : length);
      g.grid.visit(g.x, g.y, length, (e) => {
        const x = e.x - g.x,
          y = e.y - g.y,
          along = x * u + y * v,
          side = Math.abs(x * v - y * u);
        if (
          i === 1
            ? along >= Math.hypot(x, y) * Math.cos(p.angle / 2)
            : along >= 0 && along <= length && side <= r
        ) {
          g.hit(e, d, i, undefined, a);
          if (i === 1) g.push(e, p.push);
        }
      });
      if (i === 2 && ev)
        for (let l = 75; l <= length; l += 120) {
          const point = { x: g.x + u * l, y: g.y + v * l };
          g.area(point, 1.28 * r, d * 0.48, i);
          this.mark(point, 9, 1.28 * r, 0.4, tone);
        }
    } else if (i === 4) {
      g.area(b, r, d, 4);
      this.mark(b, 4, r, 0.42, tone);
      if (ev && j >= 0)
        this.pending.push({
          ...b,
          x: b.x + r * 0.42,
          y: b.y - r * 0.25,
          j: -1,
          wait: 0.25,
          d: d * 0.55,
        });
    } else if (i === 5) {
      const radius = r * (1 + (ev ? 0.18 : 0) * j);
      this.mark(g, 5, radius, 0.42, tone);
      g.grid.visit(g.x, g.y, radius, (e) => {
        g.hit(e, d, i);
        g.push(e, p.push);
      });
    }
  }
  step(g: Run, dt: number) {
    for (let j = this.marks.length - 1; j >= 0; j--)
      if ((this.marks[j].life -= dt) <= 0)
        this.pool.push(this.marks.splice(j, 1)[0]);
    for (let i = 0; i < 6; i++)
      if (g.l[i] && (this.cd[i] -= dt / g.s.cd) <= 0 && !this.cast(g, i))
        this.cd[i] = 0.08;
    for (let j = this.pending.length - 1; j >= 0; j--) {
      const b = this.pending[j];
      if ((b.wait -= dt) <= 0) {
        this.pending.splice(j, 1);
        this.release(g, b);
      }
    }
    if (this.aura > 0) {
      this.aura -= dt;
      if ((this.tick -= dt) <= 0) {
        const ev = g.evolved[3],
          p = profile(g, 3),
          tone = stage(g.l[3], ev);
        this.tick += p.tick;
        this.pulse++;
        g.area(g, this.radius, p.damage * g.s.damage, 3);
        this.mark(g, 3, this.radius, 0.34, tone);
        if (ev && this.pulse % 2 === 0) {
          let arcs = 0;
          g.grid.visit(g.x, g.y, this.radius, (e) => {
            g.hit(e, p.damage * g.s.damage, 3);
            if (arcs++ < 6) this.mark(e, 9, 22, 0.3, 3);
          });
        }
      }
    }
  }
}
