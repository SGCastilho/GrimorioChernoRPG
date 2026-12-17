import { profile } from "../systems/ascension";
const tau = Math.PI * 2,
  dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const at = (p, a, r) => ({
  x: p.x + Math.cos(a) * r,
  y: p.y + Math.sin(a) * r,
});
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const slot = (i, p) => i + 6 * +p.ev;
export class Storm {
  cd = Array(6).fill(0);
  damage = Array(14).fill(0);
  kills = 0;
  seconds = 0;
  surge = 0;
  duration = 15;
  queue = [];
  bolts = [];
  fx = [];
  zones = [];
  /** @type {{left:number,hp:number,strength:number,next:number}|null} */
  guard = null;
  counter = 0;
  pose = null;
  turn = 0;
  sequence = 0;
  lastHit = 0;
  // Detached strikes keep their original form, geometry, owner and damage.
  sheet(g, i) {
    const p = profile(g, i);
    return {
      ...p,
      i,
      red: g.form > 0,
      ev: !!g.evolved[i],
      damage: p.damage * g.s.damage,
      cd: p.cd * g.s.cd,
      radius: p.radius * g.s.area,
      duration: p.duration * g.s.duration,
      speed: p.speed * g.s.projectile,
    };
  }
  visual(p, kind, o, r, a = 0, life = 0.27, extra = {}) {
    if (
      (kind === "spin" || kind === "quake" || kind === "slash") &&
      this.fx.some(
        (f) =>
          f.kind === kind &&
          f.index === slot(p.i, p) &&
          f.t < 0.07 &&
          dist(f, o) < 20,
      )
    )
      return;
    if (this.fx.length >= 96) this.fx.shift();
    this.fx.push({
      red: p.red,
      index: slot(p.i, p),
      kind,
      x: o.x,
      y: o.y,
      r,
      a,
      life,
      t: 0,
      ...extra,
    });
  }
  swap(g, red) {
    const fraction = this.cd.map((t, i) =>
      g.l[i] ? t / this.sheet(g, i).cd : 0,
    );
    g.form = red ? this.duration : 0;
    if (red) {
      g.hp = Math.min(g.s.max, g.hp + g.s.max * 0.15);
      g.inv = Math.max(0.75, g.inv);
    }
    this.surge = 3;
    g.refresh();
    for (let i = 0; i < 6; i++)
      if (g.l[i]) this.cd[i] = Math.max(0, fraction[i]) * this.sheet(g, i).cd;
    this.queue = this.queue.filter((e) => e.detached);
    this.pose = null;
    this.turn = 0.39;
    for (const z of this.zones) z.p = this.sheet(g, z.p.i);
    if (this.guard) this.guard.strength = this.sheet(g, 4).guard;
    this.fx = this.fx.filter((f) => !f.bound);
    const burst = {
      red,
      i: 6,
      ev: false,
      damage: (red ? 250 : 100) * g.s.damage,
      radius: red ? 255 : 175,
    };
    this.visual(burst, "burst", g, burst.radius, 0, 0.55);
    this.radial(g, burst, g, burst.radius, 1, 90);
    g.emit(red ? "awakenRed" : "awakenBlue");
    g.impact = 0.2;
  }
  hit(g, p, e, scale = 1, push = 0, angle = undefined) {
    if (e.hp <= 0) return;
    g.hit(e, p.damage * scale, p.i, p.red, angle);
    if (push) g.push(e, push);
    if (g.time >= this.lastHit) {
      this.lastHit = g.time + 0.035;
      this.visual(p, "hit", e, 44, Math.random() * tau, 0.19);
      g.emit(p.red ? "steelHit" : "arcHit");
    }
  }
  radial(g, p, o, r, scale = 1, push = 0) {
    g.grid.visit(o.x, o.y, r, (e) => this.hit(g, p, e, scale, push, dir(o, e)));
  }
  arc(g, p, a, r, angle, scale = 1) {
    const threshold = Math.cos(angle / 2);
    g.grid.visit(g.x, g.y, r, (e) => {
      if (Math.cos(dir(g, e) - a) >= threshold || dist(g, e) < e.r)
        this.hit(g, p, e, scale, p.push, a);
    });
  }
  gesture(g, p, a = 0, variant = 0) {
    if (this.pose && this.pose.t < this.pose.life * 0.65) return;
    this.pose = {
      t: 0,
      life: p.i === 2 ? 0.39 : 0.28,
      a,
      index: slot(p.i, p),
      variant,
    };
    this.visual(p, "focus", g, 42, a, 0.14, { bound: true });
  }
  // Sample occupied cells rather than scanning all pairs.
  cluster(g, p) {
    let best = null,
      max = 0;
    const len = g.mobs.length,
      start = Math.floor(Math.random() * len);
    for (let j = 0; j < Math.min(len, 12); j++) {
      const e =
        g.mobs[(start + Math.floor((j * len) / Math.min(len, 12))) % len];
      if (e.hp <= 0 || dist(e, g) > p.range) continue;
      let score = Math.random() * 2;
      g.grid.visit(e.x, e.y, p.radius, () => score++);
      if (score > max) {
        max = score;
        best = e;
      }
    }
    return best ?? g.nearest(g);
  }
  schedule(delay, fire, detached = false) {
    this.queue.push({ delay, fire, detached });
  }
  cast(g, i) {
    const p = this.sheet(g, i),
      target = g.nearest(g),
      a = target ? dir(g, target) : g.left ? Math.PI : 0;
    if (!target && i !== 4) return false;
    this.gesture(g, p, a);
    if (i === 0 && p.red && this.pose?.index === slot(i, p))
      this.pose.life = Math.min(0.28, p.cd) / p.velocity;
    g.emit((p.red ? "ak" : "ki") + i + (p.ev ? "E" : ""));
    if (i === 0) {
      if (p.red) {
        const gap = Math.min(0.15, p.cd / p.count);
        for (let n = 0; n < p.count; n++)
          this.schedule(0.1 / p.velocity + n * gap, () => {
            const t = g.nearest(g),
              b = t ? dir(g, t) : a,
              last = p.ev && n === p.count - 1;
            if (n) {
              this.gesture(g, p, b, n % 3);
              if (this.pose?.index === slot(i, p))
                this.pose.t = Math.max(0.1, this.pose.t);
            }
            g.signal({ h: "akane", i, ev: p.ev, event: "swing" });
            const r = p.radius * (last ? 1.55 : 1);
            this.visual(p, "slash", g, r, b, 0.21, { variant: n % 3 });
            this.arc(g, p, b, r, p.angle, last ? 1.6 : 1);
            if (last) g.emit("finisher");
          });
      } else
        this.schedule(0.11, () => {
          g.signal({ h: "kimi", i, ev: p.ev, event: "release" });
          for (let n = 0; n < p.count; n++)
            this.bolts.push({
              x: g.x,
              y: g.y,
              a: a + (n - (p.count - 1) / 2) * 0.092,
              p,
              age: 0,
              seen: new Set(),
              left: p.range,
            });
        });
    } else if (i === 1) {
      for (let n = 0; n < p.count; n++)
        this.schedule(0.11 + n * 0.055, () =>
          this.chain(g, p, { x: g.x, y: g.y }, new Set(), true),
        );
    } else if (i === 2) {
      for (let n = 0; n < p.count; n++)
        this.schedule(0.05 + n * 0.145, () => {
          if (!p.red) this.strike(g, p);
          else {
            this.gesture(g, p, a, n % 2);
            this.schedule(0.15, () => {
              const r = p.radius * (p.ev ? 1 + n * 0.05 : 1);
              g.signal({ h: "akane", i: 2, ev: p.ev, event: "swing" });
              this.visual(p, "quake", g, r, n * 0.83, 0.35);
              this.radial(g, p, g, r, 1, p.push);
              g.emit("quake");
            });
          }
        });
    } else if (i === 4) {
      if (this.guard && !p.red) this.discharge(g);
      this.guard = {
        left: p.duration,
        hp: (p.guard - (p.red ? 0.03 : 0)) * g.s.max,
        strength: p.guard,
        next: 1.25,
      };
    } else {
      this.zones = this.zones.filter((z) => z.p.i !== i);
      this.zones.push({
        p,
        left: p.duration,
        next: 0.15,
        phase: 0,
        hits: new Map(),
        n: 0,
      });
    }
    return true;
  }
  chain(g, p, o, seen, first = false) {
    let target = null,
      best = first ? (p.red ? 265 : g.targetRange) : p.range;
    g.grid.visit(o.x, o.y, best, (e) => {
      if (!seen.has(e) && dist(e, o) < best) {
        target = e;
        best = dist(e, o);
      }
    });
    if (!target) return;
    seen.add(target);
    const end = { x: target.x, y: target.y },
      a = dir(o, end),
      time = p.red ? 0.105 : 0.075;
    this.visual(p, "link", o, best, a, time + 0.065, { end });
    this.schedule(
      time,
      () => {
        if (p.red) {
          this.visual(p, "slash", end, p.radius, a, 0.16);
          this.radial(g, p, end, p.radius);
        } else {
          this.hit(g, p, target);
          if (p.ev) this.radial(g, p, end, p.radius, 0.28);
        }
        if (first)
          g.signal({
            h: p.red ? "akane" : "kimi",
            i: 1,
            ev: p.ev,
            event: p.red ? "swing" : "release",
          });
        g.signal({
          h: p.red ? "akane" : "kimi",
          i: 1,
          ev: p.ev,
          event: "chain",
        });
        if (seen.size < p.links) this.chain(g, p, end, seen);
      },
      true,
    );
  }
  strike(g, p) {
    const t = this.cluster(g, p);
    if (!t) return;
    const o = { x: t.x, y: t.y };
    this.visual(p, "mark", o, p.radius, 0, 0.18);
    this.schedule(
      0.18,
      () => {
        if (p.i === 2)
          g.signal({ h: "kimi", i: 2, ev: p.ev, event: "release" });
        this.visual(p, "bolt", o, p.radius, 0, 0.31);
        this.radial(g, p, o, p.radius);
        g.emit("thunder");
      },
      true,
    );
  }
  discharge(g) {
    const p = this.sheet(g, 4);
    this.guard = null;
    for (let j = 0; j < p.count; j++)
      this.schedule(j * 0.065, () => {
        this.visual(p, "burst", g, p.radius, j, 0.31);
        this.radial(g, p, g, p.radius);
      });
  }
  block(g, d) {
    if (!this.guard) return d;
    const p = this.sheet(g, 4);
    this.visual(p, "hit", g, 88, 0.4);
    g.signal({
      h: p.red ? "akane" : "kimi",
      i: 4,
      ev: p.ev,
      event: !p.red && this.guard.hp <= d ? "shield-break" : "shield-hit",
    });
    if (!p.red) {
      const used = Math.min(d, this.guard.hp);
      this.guard.hp -= used;
      if (this.guard.hp <= 0) this.discharge(g);
      return d - used;
    }
    if (this.counter <= 0) {
      this.counter = 0.8;
      this.gesture(g, p, 0);
      g.emit("parry");
      for (let n = 0; n < p.count + +p.ev; n++)
        this.schedule(0.075 + n * 0.066, () => {
          this.visual(p, "spin", g, p.radius, n * 2);
          this.radial(g, p, g, p.radius);
        });
    }
    return d;
  }
  orbit(g, z, dt) {
    const { p } = z;
    z.phase += dt * (p.ev ? 3.4 : 2.65);
    for (let j = 0; j < p.count; j++) {
      const a = z.phase + (j * tau) / p.count,
        o = at(g, a, p.radius);
      const contact = (e) => {
        if ((z.hits.get(e) ?? 0) > g.time) return;
        z.hits.set(e, g.time + p.pulse);
        this.hit(g, p, e);
      };
      g.grid.visit(o.x, o.y, 19, contact);
      if (p.ev) {
        const b = at(g, a + tau / p.count, p.radius);
        const steps = Math.ceil(dist(o, b) / 24);
        for (let k = 1; k < steps; k++)
          g.grid.visit(
            o.x + ((b.x - o.x) * k) / steps,
            o.y + ((b.y - o.y) * k) / steps,
            10,
            contact,
          );
      }
    }
    if (g.frame % 60 === 0)
      for (const [e, t] of z.hits) if (t <= g.time) z.hits.delete(e);
  }
  pulse(g, z) {
    const p = z.p;
    if (!p.red) {
      for (let n = 0; n < p.count; n++)
        this.schedule((n * p.pulse) / p.count, () => this.strike(g, p));
      return;
    }
    for (let n = 0; n < p.count; n++)
      this.schedule((n * p.pulse) / p.count, () => {
        const t = g.nearest(g),
          a = (t ? dir(g, t) : 0) + ((z.n % 3) - 1) * 0.56;
        this.gesture(g, p, a, z.n % 3);
        if (this.pose?.index === slot(p.i, p))
          this.pose.t = Math.max(0.1, this.pose.t);
        if (p.i === 3) {
          this.visual(p, "spin", g, p.radius, z.n, 0.22);
          this.radial(g, p, g, p.radius);
        } else {
          this.visual(p, "slash", g, p.radius, a, 0.24, { variant: z.n % 3 });
          this.arc(g, p, a, p.radius, Math.PI * 0.86);
        }
        z.n++;
      });
  }
  step(g, dt) {
    this.counter -= dt;
    this.turn = Math.max(0, this.turn - dt);
    if (this.surge > 0)
      this.surge = this.surge <= dt + 1e-8 ? 0 : this.surge - dt;
    if (
      this.missing !== Math.floor(10 * (1 - g.hp / g.s.max) + 1e-8) ||
      this.fast !== !!this.surge
    ) {
      this.missing = Math.floor(10 * (1 - g.hp / g.s.max) + 1e-8);
      this.fast = !!this.surge;
      g.refresh();
    }
    if (this.pose && (this.pose.t += dt) >= this.pose.life) this.pose = null;
    this.fx = this.fx.filter((f) => (f.t += dt) < f.life);
    if (this.guard) {
      const b = this.guard;
      b.left -= dt;
      if (b.left <= 0) {
        if (!g.form) this.discharge(g);
        else this.guard = null;
      } else if (!g.form && g.evolved[4] && (b.next -= dt) <= 0) {
        b.next += 1.25;
        const p = this.sheet(g, 4);
        this.radial(g, p, g, p.radius, 0.5);
        this.visual(p, "burst", g, p.radius, 0, 0.29);
      }
    }
    this.zones = this.zones.filter((z) => {
      const p = z.p;
      z.left -= dt;
      if (z.left <= 0) {
        if (p.red && p.i === 5 && p.ev) {
          this.visual(p, "spin", g, p.radius * 1.35, 0, 0.42);
          this.radial(g, p, g, p.radius * 1.35, 2);
          g.emit("finisher");
        }
        return false;
      }
      if (!p.red && p.i === 3) this.orbit(g, z, dt);
      else if ((z.next -= dt) <= 0) {
        z.next += p.pulse;
        this.pulse(g, z);
      }
      return true;
    });
    for (let i = 0; i < 6; i++)
      if (g.l[i] && (this.cd[i] -= dt) <= 0 && g.awakening <= 0) {
        const p = this.sheet(g, i);
        if ((i === 4 && this.guard) || this.zones.some((z) => z.p.i === i)) {
          this.cd[i] = 0;
          continue;
        }
        this.cd[i] = this.cast(g, i) ? p.cd : 0.08;
      }
    for (let n = this.queue.length - 1; n >= 0; n--) {
      const e = this.queue[n];
      if ((e.delay -= dt) <= 0) {
        this.queue.splice(n, 1);
        e.fire();
      }
    }
    this.bolts = this.bolts.filter((b) => {
      const { p } = b,
        d = p.speed * dt;
      b.age += dt;
      b.left -= d;
      const o = at(b, b.a, d);
      b.x = o.x;
      b.y = o.y;
      g.grid.visit(b.x, b.y, p.radius, (e) => {
        if (b.seen.size > p.pierce || b.seen.has(e)) return;
        b.seen.add(e);
        this.hit(g, p, e, 1, 0, b.a);
        if (p.ev) this.radial(g, p, e, 58, 0.3);
      });
      return b.left > 0 && b.age < 3 && b.seen.size <= p.pierce;
    });
  }
}
