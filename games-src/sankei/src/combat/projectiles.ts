import { dist, Enemy, Point } from "../entities/enemy";
import type { Run } from "../core/run";
export class Shot {
  x = 0;
  y = 0;
  a = 0;
  speed = 0;
  life = 0;
  r = 0;
  dmg = 0;
  pierce = 0;
  k = 0;
  hit = new Set<number>();
  target?: Enemy;
}
export class Shots {
  list: Shot[] = [];
  pool: Shot[] = [];
  fire(
    p: Point,
    a: number,
    speed: number,
    k: number,
    dmg: number,
    r: number,
    pierce = 0,
    life = 2,
    target?: Enemy,
  ) {
    if (this.list.length > 600) return;
    const b = this.pool.pop() || new Shot();
    b.x = p.x;
    b.y = p.y;
    b.speed = speed;
    b.k = k;
    b.dmg = dmg;
    b.a = a;
    b.r = r;
    b.pierce = pierce;
    b.life = life;
    b.hit.clear();
    b.target = target;
    this.list.push(b);
  }
  update(g: Run, dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      b.life -= dt;
      if (b.target && b.target.hp > 0)
        b.a = Math.atan2(b.target.y - b.y, b.target.x - b.x);
      b.x += Math.cos(b.a) * dt * b.speed;
      b.y += Math.sin(b.a) * dt * b.speed;
      if (b.k < 0) {
        if (dist(b, g) < (b.r + 10) ** 2) {
          g.hurt(b.dmg);
          b.life = 0;
        }
      } else
        g.grid.visit(b.x, b.y, b.r, (e) => {
          if (b.life <= 0 || b.hit.has(e.id)) return;
          b.hit.add(e.id);
          g.hit(e, b.dmg, b.k === 6 ? 0 : b.k, undefined, b.a);
          if (!g.fox && b.k === 0 && g.evolved[0]) {
            const t = g.nearest(b, e);
            if (t) this.fire(b, 0, 540, 6, b.dmg * 0.65, 10, 0, 0.75, t);
          }
          if (--b.pierce < 0) b.life = 0;
        });
      if (b.life <= 0) {
        this.pool.push(b);
        this.list[i] = this.list[this.list.length - 1];
        this.list.pop();
      }
    }
  }
}
