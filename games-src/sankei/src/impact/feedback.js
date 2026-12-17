import {
  profiles,
  deathType,
  texture,
  frame,
  lifetime,
  presets,
} from "./profiles";
export function displacement(age, power, a, opt) {
  const t = Math.max(0, Math.min(1, age / 0.115)),
    q = (power * opt.force) / 100;
  const shift = opt.recoil ? Math.sin(Math.PI * Math.sqrt(t)) * q * 2.5 : 0;
  const shake = opt.hitShake ? Math.sin(t * 22) * q * 1.35 * (1 - t) : 0;
  return [Math.cos(a) * shift + shake, Math.sin(a) * shift - shake * 0.47];
}
export class Feedback {
  opt = { ...presets[1], flash: true };
  active = [];
  free = [];
  reused = 0;
  hits = 0;
  particles = 0;
  dropped = 0;
  clock = 0;
  lastShake = -1;
  /** @type {any} */
  last = null;
  alternate = -1;
  sparks = 0;
  configure(opt) {
    this.opt = opt;
  }
  put(priority, life, death = false) {
    if (!death && this.sparks >= Math.max(4, this.opt.fxLimit)) {
      // Pulsos de prioridade zero nunca substituem outro efeito.
      const i =
        priority <= 0
          ? -1
          : this.active.findIndex((f) => !f.death && f.priority < priority);
      if (i < 0) {
        this.dropped++;
        return;
      }
      this.remove(i);
    }
    if (death && this.active.length - this.sparks >= 540) {
      const i = this.active.findIndex((f) => f.death && f.priority < 5);
      if (i < 0) return;
      this.remove(i);
    }
    const f = this.free.pop();
    if (f) this.reused++;
    const out = Object.assign(f ?? {}, { age: 0, life, priority, death });
    this.active.push(out);
    if (!death) this.sparks++;
    return out;
  }
  remove(i) {
    const f = this.active[i],
      end = this.active.pop();
    if (i < this.active.length) this.active[i] = end;
    if (!f.death) this.sparks--;
    this.free.push(f);
  }
  advance(dt) {
    this.clock += dt;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const f = this.active[i];
      if ((f.age += dt) >= f.life) this.remove(i);
    }
  }
  confirm(g, e, index, amount, critical, red, angle, periodic) {
    const hero = g.storm && red ? "akane" : g.hero.id;
    const p = profiles[hero][index] ?? profiles[hero][6],
      fatal = e.hp <= 0,
      tick = periodic ?? p.periodic;
    const power = Math.min(
      4,
      critical
        ? Math.max(3, p.power)
        : tick
          ? 0.6
          : p.power + 0.35 * Number(!!g.evolved[index]),
    );
    const row = g.debug && this.alternate >= 0 ? this.alternate : p.row;
    const a = angle ?? Math.atan2(e.y - g.y, e.x - g.x);
    const profile = deathType(e);
    const evt = {
      attacker: hero,
      id: e.id,
      index,
      skill: index === 6 ? "ultimate" : g.hero.ids[index],
      evolved: !!g.evolved[index],
      amount,
      critical,
      fatal,
      periodic: tick,
      angle: a,
      power,
      row,
      profile,
      x: e.x,
      y: e.y,
      knockback: 0,
      kind: fatal ? "fatal" : critical ? "critical" : "hit",
    };
    this.last = evt;
    this.hits++;
    g.signal(evt);
    const o = this.opt;
    if (
      Math.abs(e.x - g.x) > g.w * 0.5 + e.size ||
      Math.abs(e.y - g.y) > g.h * 0.5 + e.size
    )
      return;
    if (fatal && o.dissolve) {
      const f = this.put(e.boss ? 6 : e.elite ? 5 : 1, lifetime[profile], true);
      if (f)
        Object.assign(f, {
          profile,
          key: "death-" + texture(e.k),
          frame: frame(e, g.time),
          flip: e.x > g.x,
          x: e.x,
          y: e.y - e.size * 0.12,
          size: e.size,
          a,
          power,
        });
    }
    if (
      !fatal &&
      this.clock - (e.reaction?.at ?? -1) <
        (tick ? 0.245 : Math.max(p.interval, 0.145))
    )
      return;
    e.reaction = {
      at: this.clock,
      power: power * (e.boss ? 0.27 : e.elite ? 0.6 : 1),
      a,
    };
    if (o.hitFX && o.force > 0 && o.fxLimit > 0) {
      const f = this.put(
        fatal && e.boss
          ? 6
          : e.elite
            ? 5
            : critical
              ? 4
              : tick
                ? 0
                : p.priority,
        p.duration,
      );
      if (f)
        Object.assign(f, {
          row,
          critical,
          power,
          x: e.x,
          y: e.y - e.size * 0.13,
          size:
            (tick && !critical ? 32 : 48) *
            p.scale *
            (critical ? 1.34 : 1) *
            (0.4 + o.force * 0.008),
          a: p.orientation ? a : 0,
        });
    }
  }
  defend(g, blocked) {
    const kind = blocked ? "block" : "immune";
    if (this.clock - (this[kind] ?? -1) < 0.32) return;
    this[kind] = this.clock;
    const event = { kind, x: g.x, y: g.y, power: 1 };
    g.signal(event);
    if (!this.opt.hitFX) return;
    const f = this.put(3, 0.22);
    if (f)
      Object.assign(f, {
        ...event,
        row: blocked ? 8 : 4,
        size: blocked ? 75 : 36,
        critical: false,
        a: 0,
      });
  }
  paint(scene, pressure = 0) {
    const o = this.opt;
    const fragmentLimit = Math.round(o.fragments * 2 * (1 - 0.68 * pressure));
    this.particles = 0;
    for (const f of this.active) {
      const u = f.age / f.life;
      if (f.death) {
        if (!o.dissolve) continue;
        const n = 1 + Math.min(8, Math.floor(u * 9)),
          glow = o.hitFlash && o.flash && u < 0.13;
        const [dx, dy] = displacement(f.age, f.power, f.a, o);
        scene.img(
          f.key,
          10 * f.frame + n,
          f.x + dx,
          f.y + dy,
          f.size,
          1120,
          Math.min(1, (1 - u) * 4),
          0xffffff,
          0,
          f.flip,
        );
        if (glow)
          scene.img(
            f.key,
            f.frame * 10,
            f.x + dx,
            f.y + dy,
            f.size,
            1121,
            0.64 * (1 - u / 0.13) * (1 - 0.66 * pressure),
            0xffffff,
            0,
            f.flip,
          );
        if (f.priority >= 5)
          scene.img(
            "contact",
            8 * (f.profile === "elite" ? 8 : 6) + Math.floor(u * 8),
            f.x,
            f.y,
            f.size * 1.9,
            1122,
            0.95,
            0xffffff,
            u * 0.8,
          );
        if (this.particles >= fragmentLimit) continue;
        const count = Math.min(
          fragmentLimit - this.particles,
          Math.round(o.fragments * 0.02 * f.priority),
        );
        for (let j = 0; j < count; j++) {
          const a = f.frame + j * 2.4,
            r = f.size * (0.23 + u * 0.49);
          scene.lines
            .fillStyle(
              f.profile === "corrupted" || f.profile === "boss"
                ? 0xff3156
                : f.priority >= 5
                  ? 0xffcd60
                  : 0xacfbff,
              1 - u,
            )
            .fillRect(
              f.x + r * Math.cos(a),
              f.y + r * Math.sin(a) - u * f.size * 0.53,
              3,
              3,
            );
          this.particles++;
        }
      } else if (o.hitFX) {
        const n = Math.min(7, Math.floor(u * 8));
        const strength = 1 - pressure * (f.priority >= 5 ? 0.18 : 0.55);
        scene.img(
          "contact",
          f.row * 8 + n,
          f.x,
          f.y,
          f.size,
          1130,
          strength * (o.flash ? 1 : 0.59),
          0xffffff,
          f.a,
        );
        if (f.critical)
          scene.img(
            "contact",
            88 + n,
            f.x,
            f.y,
            f.size * 1.13,
            1131,
            strength * (o.flash ? 0.94 : 0.48),
            0xffffff,
            f.a,
          );
      }
    }
  }
}
