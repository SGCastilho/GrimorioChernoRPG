import { profile } from "../systems/ascension";
import { dist } from "../entities/enemy";
const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
function steer(a, b, max) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + Math.max(-max, Math.min(max, d));
}
const closest = (g, p, r, ignore) => {
  let target,
    best = Infinity;
  g.grid.visit(p.x, p.y, r, (e) => {
    const d = dist(e, p);
    if (d <= r * r && d < best && !ignore?.has(e.id)) {
      best = d;
      target = e;
    }
  });
  return target;
};
export class Wanderer {
  cd = [0, 0, 0, 0];
  ready = false;
  lock = 0;
  /** @type {any} */
  channel = null;
  jobs = [];
  bolts = [];
  pool = [];
  bursts = [];
  recycled = [];
  pose = "";
  remaining = 0;
  duration = 0;
  facing = false;
  pulses = 0;
  clear() {
    this.jobs.length = 0;
    this.channel = null;
    this.bolts.length =
      this.bursts.length =
      this.pool.length =
      this.recycled.length =
        0;
    this.pose = "";
  }
  act(pose, duration, a) {
    this.pose = pose;
    this.duration = this.remaining = duration;
    this.facing = Math.cos(a) < 0;
  }
  effect(name, p, size, life, a = 0) {
    if (this.bursts.length >= 90) {
      if (name.startsWith("hit")) return;
      const expendable = this.bursts.findIndex((b) => b.name.startsWith("hit"));
      if (expendable < 0) return;
      this.recycled.push(this.bursts.splice(expendable, 1)[0]);
    }
    const item = this.recycled.pop() ?? {};
    Object.assign(item, { name, x: p.x, y: p.y, size, a, life, span: life });
    this.bursts.push(item);
  }
  rupture(g) {
    g.form = g.hero.special.time;
    g.refresh();
    g.impact = 0.24;
    this.act("ultimate", 0.18, g.left ? Math.PI : 0);
    this.effect("dragon", g, 520 * g.s.area, 0.82);
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * 0.4 * k;
      this.effect(
        "slash",
        {
          x: g.x + Math.cos(a) * 165 * g.s.area,
          y: g.y + Math.sin(a) * 165 * g.s.area,
        },
        315 * g.s.area,
        0.46,
        a,
      );
    }
    g.grid.visit(g.x, g.y, 288 * g.s.area, (e) => {
      g.hit(e, 250 * g.s.damage, 6);
      g.push(e, 110);
    });
    g.emit("moRoar");
  }
  cast(g, i, t) {
    if (!g.l[i] || i > 3 || !t || t.hp <= 0) return false;
    const ev = g.evolved[i],
      p = profile(g, i),
      a = direction(g, t);
    if (!i && dist(g, t) > (p.range * g.s.area + t.r) ** 2) return false;
    const boosted = i > 0 && this.ready;
    if (boosted) this.ready = false;
    const damage = p.damage * g.s.damage * (boosted ? 1.15 : 1);
    this.cd[i] = p.cd * g.s.cd;
    const job = {
      i,
      p,
      damage,
      ev,
      a,
      t,
      range: p.range * (i % 2 ? 1 : g.s.area),
      duration: g.s.duration,
      speed: p.speed * g.s.projectile,
    };
    if (i === 0) {
      // A sequência inteira cabe entre duas ativações, inclusive sob o efeito da Ultimate.
      const beat = Math.min(0.24, this.cd[0] / p.count);
      for (let n = 0; n < p.count; n++)
        this.jobs.push({ ...job, n, beat, at: n * beat, phase: 0 });
    } else if (i === 2) {
      this.channel = {
        ...job,
        elapsed: -0.16,
        next: 0,
        end: p.duration * g.s.duration,
      };
      this.cd[i] = Math.max(this.cd[i], this.channel.end + 0.34);
      this.effect("breath-start", g, 92, 0.24, a);
      if (ev) this.effect("head", g, 148, 0.65, a);
    } else {
      this.jobs.push({ ...job, at: 0.14, n: 0, phase: 1 });
      this.effect(i === 1 ? "gather" : "focus", g, 84, 0.22, a);
      if (this.remaining <= 0) this.act("casting", 0.31, a);
    }
    g.emit(["moSlash", "moSpell", "moFire", "moDart"][i]);
    return true;
  }
  cone(g, j, r, fn) {
    const threshold = Math.cos(j.p.angle / 2),
      x = Math.cos(j.a),
      y = Math.sin(j.a);
    g.grid.visit(g.x, g.y, r, (e) => {
      if (
        (e.x - g.x) * x + (e.y - g.y) * y >=
        Math.sqrt(dist(e, g)) * threshold
      )
        fn(e);
    });
  }
  cut(g, j) {
    g.signal({ h: "mo_feng", i: 0, ev: j.ev, event: "swing" });
    const fin = j.ev && j.n === 2,
      r = j.range * (fin ? 1.38 : 1);
    const a = j.a;
    this.effect(
      "slash",
      { x: g.x + Math.cos(a) * r * 0.5, y: g.y + Math.sin(a) * r * 0.5 },
      r * 1.26,
      0.21,
      a + (j.n === 1 ? 0.29 : 0),
    );
    let hits = 0;
    this.cone(g, j, r, (e) => {
      g.hit(e, j.damage, 0);
      g.push(e, 24);
      if (hits++ < 6) this.effect("hit0", e, 54, 0.21, a);
    });
    if (hits) {
      g.emit("moSteel");
      if (this.lock <= 0) {
        this.lock = 3;
        this.ready = true;
      }
    }
    if (fin) this.launch(g, j, j.t, a);
  }
  launch(g, j, target, a) {
    if (j.i !== 0)
      g.signal({ h: "mo_feng", i: j.i, ev: j.ev, event: "release" });
    if (this.bolts.length >= 192) return;
    const b = this.pool.pop() ?? { hit: new Set(), trail: [] };
    b.hit.clear();
    b.trail.length = 0;
    Object.assign(b, {
      x: g.x,
      y: g.y,
      a,
      i: j.i,
      target,
      speed: j.speed,
      life: Math.min(5, 2.5 * j.duration),
      remaining: j.i === 0 ? 480 : j.range,
      damage: j.damage,
      ev: j.ev,
      age: 0,
      turn: j.p.turn,
      bounces: j.p.bounces,
      r: (j.i === 0 ? 38 : 9) * g.s.area,
    });
    this.bolts.push(b);
  }
  volley(g, j) {
    const targets = [];
    g.grid.visit(g.x, g.y, g.targetRange, (e) => {
      if (targets.length < 32 && dist(g, e) <= g.targetRange ** 2)
        targets.push(e);
    });
    targets.sort((a, b) => dist(g, a) - dist(g, b));
    if (!targets.length && j.t.hp > 0) targets.push(j.t);
    for (let n = 0; n < j.p.count && targets.length; n++) {
      const t = targets[n % targets.length];
      const spread =
        j.i === 1 ? (n - (j.p.count - 1) / 2) * (j.ev ? 0.42 : 0.21) : 0;
      this.launch(g, j, t, direction(g, t) + spread);
    }
  }
  move(g, b, dt) {
    if (b.i === 1) {
      if (!b.target || b.target.hp <= 0) b.target = closest(g, b, 470);
      if (b.target) b.a = steer(b.a, direction(b, b.target), b.turn * dt);
    }
    if (Math.floor(b.age * 36) !== Math.floor((b.age + dt) * 36)) {
      const p = b.trail.length >= 6 ? b.trail.pop() : {};
      p.x = b.x;
      p.y = b.y;
      p.a = b.a;
      b.trail.unshift(p);
    }
    b.age += dt;
    b.life -= dt;
    const step = b.speed * dt;
    b.remaining -= step;
    b.x += Math.cos(b.a) * step;
    b.y += Math.sin(b.a) * step;
    let ended = false;
    g.grid.visit(b.x, b.y, b.r, (e) => {
      if (ended || b.hit.has(e.id)) return;
      b.hit.add(e.id);
      g.hit(e, b.damage, b.i, undefined, b.a);
      this.effect("hit" + b.i, e, b.ev ? 91 : 52, 0.27, b.i === 0 ? b.a : 0);
      if (b.i === 0) return;
      if (b.i === 3 && b.bounces > 0) {
        const next = closest(g, e, 235, b.hit);
        if (next) {
          b.bounces--;
          b.target = next;
          b.a = direction(b, next);
          g.emit("moBounce");
          return;
        }
      }
      ended = true;
      g.emit("moCrystal");
      if (b.ev) {
        const radius = (b.i === 1 ? 62 : 98) * g.s.area;
        g.area(e, radius, b.damage * (b.i === 1 ? 0.46 : 0.78), b.i);
        this.effect("hit" + b.i, e, radius * 2, 0.36);
      }
    });
    if (
      !ended &&
      (b.life <= 0 ||
        b.remaining <= 0 ||
        Math.abs(b.x - g.x) > g.w * 0.65 + 160 ||
        Math.abs(b.y - g.y) > g.h * 0.65 + 160)
    ) {
      this.effect("hit" + b.i, b, 36, 0.15);
      ended = true;
    }
    return ended;
  }
  breathe(g, dt) {
    const c = this.channel;
    c.elapsed += dt;
    const t = closest(g, g, c.range);
    if (t) c.a = steer(c.a, direction(g, t), 2.65 * dt);
    while (c.next < c.end - 1e-7 && c.elapsed + 1e-7 >= c.next) {
      if (!c.next)
        g.signal({ h: "mo_feng", i: 2, ev: g.evolved[2], event: "release" });
      c.next += c.p.interval;
      this.pulses++;
      let hits = 0;
      this.cone(g, c, c.range, (e) => {
        g.hit(e, c.damage, 2);
        if (hits++ < 4) this.effect("hit2", e, 58, 0.24);
      });
    }
    if (c.elapsed >= c.end) {
      this.effect(
        "breath-end",
        {
          x: g.x + Math.cos(c.a) * c.range * 0.5,
          y: g.y + Math.sin(c.a) * c.range * 0.5,
        },
        c.range,
        0.3,
        c.a,
      );
      this.channel = null;
    }
  }
  step(g, dt) {
    this.lock -= dt;
    this.remaining -= dt;
    for (let n = this.bursts.length - 1; n >= 0; n--)
      if ((this.bursts[n].life -= dt) <= 0)
        this.recycled.push(this.bursts.splice(n, 1)[0]);
    for (let i = 0; i < 4; i++) {
      this.cd[i] -= dt;
      if (
        !g.l[i] ||
        this.cd[i] > 1e-7 ||
        g.awakening > 0 ||
        (i === 2 && this.channel)
      )
        continue;
      const candidate = g.nearest(g);
      if (!this.cast(g, i, candidate)) this.cd[i] = 0.065;
    }
    for (let n = this.jobs.length - 1; n >= 0; n--) {
      const j = this.jobs[n];
      if ((j.at -= dt) > 1e-7) continue;
      if (!j.phase) {
        if (j.t.hp <= 0) j.t = g.nearest(g) ?? j.t;
        j.a = direction(g, j.t);
        this.act("attack", j.beat, j.a);
        j.at = j.beat * 0.5;
        j.phase = 1;
        continue;
      }
      if (!j.i) this.cut(g, j);
      else this.volley(g, j);
      this.jobs.splice(n, 1);
    }
    if (this.channel) this.breathe(g, dt);
    for (let n = this.bolts.length - 1; n >= 0; n--)
      if (this.move(g, this.bolts[n], dt)) {
        const b = this.bolts.splice(n, 1)[0];
        b.target = null;
        this.pool.push(b);
      }
  }
}
