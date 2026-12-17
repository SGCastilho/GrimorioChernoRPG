import type { Run } from "../core/run";
import { zero } from "../storage/save";
import { Point, dist, tau } from "../entities/enemy";
import { priestessProfile as profile } from "../systems/ascension";
type Field = Point & {
  r: number;
  time: number;
  next: number;
  dmg: number;
  k: number;
};
export class Skills {
  cd = zero(6);
  orbs: Point[] = [];
  fields: Field[] = [];
  step(g: Run, dt: number) {
    const s = g.s;
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i];
      f.time -= dt;
      f.next -= dt;
      if (f.next <= 0) {
        g.area(f, f.r, f.dmg, f.k);
        f.next = 0.45;
        if (f.k === 4) g.fx.add(f, "ring", f.r, 0.5, 0xffeda2);
      }
      if (f.time < 0) this.fields.splice(i, 1);
    }
    for (let i = 0; i < 6; i++) {
      const l = g.l[i],
        ev = g.evolved[i];
      if (!l) continue;
      this.cd[i] -= dt;
      if (i !== 1 && this.cd[i] > 0) continue;
      const {
          damage,
          cd,
          n: base,
          radius,
          velocity,
          persistence,
          extraPierce,
        } = profile(g, i),
        n = base + ([0, 1, 3].includes(i) ? s.mult : 0),
        r = radius * s.area,
        dmg = damage * s.damage * (ev ? (i === 3 ? 1.2 : 1.45) : 1);
      if (i === 1) {
        this.orbs.length = n;
        for (let j = 0; j < this.orbs.length; j++) {
          const outer = ev && j >= 4,
            angle =
              g.time *
                (2.2 + l * 0.26) *
                s.projectile *
                velocity *
                (outer ? -1 : 1) +
              (tau * (outer ? j - 4 : j)) / (ev ? (outer ? n - 4 : 4) : n);
          const p = (this.orbs[j] ??= { x: 0, y: 0 });
          p.x = g.x + Math.cos(angle) * r * (outer ? 1.4 : 1);
          p.y = g.y + Math.sin(angle) * r * (outer ? 1.4 : 1);
          g.grid.visit(p.x, p.y, 18 * s.area, (e) => {
            if (e.orb <= g.time) {
              g.hit(e, dmg, i);
              e.orb = g.time + Math.max(0.15, cd * s.cd);
              g.emit("s1");
            }
          });
        }
        continue;
      }
      const target = g.nearest(g, undefined, i === 5);
      if (!target) {
        this.cd[i] = 0.08;
        continue;
      }
      this.cd[i] = cd * s.cd;
      g.emit("s" + i);
      const a = Math.atan2(target.y - g.y, target.x - g.x);
      if (i === 0) {
        g.cast = 0.32;
        g.castLeft = target.x < g.x;
        for (let j = 0; j < n; j++) {
          const t = j
            ? (g.mobs.find(
                (e) =>
                  e.hp > 0 &&
                  e !== target &&
                  dist(e, g) < (250 + j * 50) ** 2 &&
                  e.id % n === j,
              ) ?? target)
            : target;
          g.shots.fire(
            g,
            a,
            485 * s.projectile * velocity,
            i,
            dmg,
            10 * s.area,
            Math.floor(l / 3) + extraPierce,
            1.6 * s.duration,
            t,
          );
        }
      } else if (i === 2) {
        g.area(g, r, dmg, i);
        g.fx.add(g, "seal", r, 0.56);
        if (ev && this.fields.filter((f) => f.k === i).length < 2)
          this.fields.push({
            x: g.x,
            y: g.y,
            r,
            time: 1.65 * s.duration * persistence,
            next: 0.45,
            dmg: dmg * 0.35,
            k: i,
          });
      } else if (i === 3) {
        const count = n;
        for (let j = 0; j < count; j++)
          g.shots.fire(
            g,
            a + (ev ? (j * tau) / count : (j - Math.floor(n / 2)) * 0.33),
            (330 + (j % 3) * 40) * s.projectile * velocity,
            i,
            dmg,
            r,
            20 + extraPierce,
            1.8 * s.duration,
          );
      } else if (i === 4) {
        g.area(g, r, dmg, i);
        g.fx.add(g, "ring", r, 0.54, ev ? 0x97edff : 0xffdc86);
        if (n > 1)
          this.fields.push({
            x: g.x,
            y: g.y,
            r,
            time: (n - 1) * 0.45,
            next: 0.42,
            dmg,
            k: i,
          });
      } else {
        const targets = [
          target,
          ...g.mobs
            .filter((e) => e !== target && e.hp > 0 && dist(e, g) < 500 ** 2)
            .slice(0, n - 1),
        ];
        for (const t of targets) {
          g.fx.add(t, "bolt", r, 0.4, 0xff2255);
          g.area(t, r, dmg, i);
          if (ev)
            this.fields.push({
              x: t.x,
              y: t.y,
              r,
              time: 1.4 * s.duration * persistence,
              next: 0.35,
              dmg: dmg * 0.4,
              k: i,
            });
        }
      }
    }
  }
}
