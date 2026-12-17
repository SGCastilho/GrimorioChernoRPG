import { profile } from "../systems/ascension";
import { milestones, elements } from "../data/vaelan";
import { Terrain } from "./terrain";

const zeros = () => Array(6).fill(0);
const dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (p, a, r) => ({
  x: p.x + r * Math.cos(a),
  y: p.y + r * Math.sin(a),
});

// Hitbox orientada, compartilhada pelas pinceladas e pelas ligações.
function line(g, p, a, len, width, visit) {
  const c = Math.cos(a),
    s = Math.sin(a);
  g.grid.visit(
    p.x + (c * len) / 2,
    p.y + (s * len) / 2,
    Math.hypot(len / 2, width),
    (e) => {
      const x = e.x - p.x,
        y = e.y - p.y,
        d = x * c + y * s;
      if (d >= -e.r && d <= len + e.r && Math.abs(x * s - y * c) < width + e.r)
        visit(e);
    },
  );
}
export function chill(e, time, amount, slow, duration) {
  e.slow = Math.max(e.slow, duration);
  e.chill = Math.max(e.chill, slow * (e.boss ? 0.35 : e.elite ? 0.65 : 1));
  if (e.boss || time < e.thaw) return;
  if (time >= e.coldUntil) e.cold = 0;
  e.coldUntil = time + 5;
  e.cold += amount;
  if (e.cold >= (e.elite ? 6 : 3)) {
    e.cold = 0;
    e.freeze = Math.max(e.freeze, e.elite ? 0.4 : 1.15);
    e.thaw = time + e.freeze + (e.elite ? 4 : 2.5);
  }
}
export function rareChance(g) {
  return (
    (0.03 * (1 + g.s.luck) * Math.min(1.2, g.tier.heal)) /
    Math.max(1, g.tier.elite / 1.2)
  );
}
export class Arcana {
  terrain = new Terrain();
  cd = zeros();
  stacks = zeros();
  choices = [];
  count = 0;
  essence = 0;
  nextSpecial = 0;
  marks = [];
  pending = [];
  bolts = [];
  burns = new Map();
  resonant = 0;
  echoes = 0;
  extraDamage = 0;
  forceEcho = false;
  get next() {
    return milestones[this.count] ?? 80;
  }
  get ready() {
    return this.count < 5 && this.essence >= this.next;
  }
  get charge() {
    return 1 + 0.05 * this.count;
  }
  get seals() {
    return this.terrain.active.filter((z) => z.kind === "seal");
  }
  get domain() {
    return this.terrain.active.find((z) => z.kind === "lava")?.buff;
  }
  adjust(g) {
    const n = Math.min(10, Math.floor(g.xp.level / 5)),
      b = this.domain;
    g.s.damage += 0.03 * n + 0.03 * this.stacks[5] + (b?.power ?? 0);
    g.s.area += 0.02 * n;
    g.s.cd = Math.max(0.28, g.s.cd / (1 + (b?.haste ?? 0)));
  }
  drop(g, e) {
    if (this.count === 5 || this.essence >= 80) return;
    let n = e.boss ? (e.k === 10 ? 10 : 6) : e.elite ? 3 : 0;
    // Um portador por intervalo, independente do número de inimigos por onda.
    if (!n && e.k >= 2 && g.progress >= this.nextSpecial) {
      n = 1;
      this.nextSpecial = g.progress + 30;
    }
    if (n) g.drop(e, 7, n);
  }
  absorb(g, n) {
    if (this.count >= 5 || n <= 0) return;
    this.essence = Math.min(80, this.essence + n);
    this.mark("ink", g, 72, 0.48);
    g.emit("essence");
  }
  offer(g) {
    const weights = [
      g.l[0] || g.l[3],
      g.l[2],
      g.l[1],
      g.l[4] || g.l[5],
      g.l[4] || g.l[5],
      1,
    ];
    this.choices = weights
      .map((w, i) => ({ i, key: Math.random() ** (w ? 0.55 : 1) }))
      .sort((a, b) => b.key - a.key)
      .slice(0, 3)
      .map((x) => x.i);
    g.state = "assimilate";
    g.emit("pages");
  }
  learn(g, index) {
    const i = this.choices[index];
    if (g.state !== "assimilate" || !this.ready || i === undefined)
      return false;
    this.stacks[i]++;
    this.count++;
    this.choices = [];
    g.refresh();
    g.emit("learn");
    g.next();
    return true;
  }
  mark(kind, p, r, life, angle = 0, width = r, echo = false) {
    if (this.marks.length < 90)
      this.marks.push({
        kind,
        x: p.x,
        y: p.y,
        r,
        life,
        max: life,
        angle,
        width,
        echo,
      });
  }
  damage(g, e, i, base, echo = false, angle = undefined, tick = undefined) {
    if (e.hp <= 0) return;
    const now = g.time,
      element = elements[i],
      ink = element === "Caligromancia";
    if (!ink) {
      if (e.lastElement !== element && e.elementUntil > now) {
        e.resonance = now + 3;
        if (!e.resonated) {
          e.resonated = true;
          this.resonant++;
        }
      }
      e.lastElement = element;
      e.elementUntil = now + 3;
    }
    const mult =
      1 +
      (e.resonance > now ? 0.15 : 0) +
      (e.sealed > now ? e.vulnerability : 0) +
      0.05 * (ink ? this.stacks[4] : element === "Fogo" ? this.stacks[0] : 0);
    const before = g.damage[i];
    g.hit(
      e,
      base * g.s.damage * mult * (echo ? 0.5 : 1),
      i,
      undefined,
      angle,
      tick,
    );
    if (echo) this.extraDamage += g.damage[i] - before;
  }
  activate(g) {
    g.awakening = 0.6;
    g.inv = Math.max(0.75, g.inv);
    g.emit("forbidden");
  }
  rupture(g) {
    g.form = g.hero.special.time;
    g.refresh();
    g.impact = 0.27;
    this.mark("wave", g, 630, 0.56);
    g.emit("rupture");
    g.grid.visit(g.x, g.y, 315, (e) => {
      if (!e.elite && !e.boss) e.guard = 0;
      this.damage(g, e, 6, 300);
      g.push(e, 125);
    });
  }
  // Amostragem limitada a oito candidatos, priorizando concentrações.
  // Procura linhas que cruzam mais de um alvo sem ignorar ameaças imediatas.
  aim(g, first) {
    if (!first || distance(g, first) < 85) return first;
    let best = first,
      score = 0,
      checked = 0;
    g.grid.visit(g.x, g.y, 300, (e) => {
      if (checked++ >= 6) return;
      let n = 0;
      line(g, g, dir(g, e), 480, 12 * g.s.area, () => n++);
      const rank = Math.min(n, 4) * 100 - distance(g, e);
      if (rank > score) {
        best = e;
        score = rank;
      }
    });
    return best;
  }
  target(g, cluster) {
    const first = g.nearest(g);
    if (!first || !cluster) return first;
    let best = first,
      score = 0,
      n = 0;
    g.grid.visit(g.x, g.y, 425, (e) => {
      if (n++ >= 8) return;
      let total = 0;
      g.grid.visit(e.x, e.y, 86, () => total++);
      if (total > score) {
        best = e;
        score = total;
      }
    });
    return best;
  }
  cast(g, i, target) {
    if (!g.l[i]) return;
    const ev = g.evolved[i],
      p = profile(g, i),
      a = target ? dir(g, target) : g.left ? Math.PI : 0;
    const r = p.radius * g.s.area * (i === 1 ? 1 + 0.05 * this.stacks[2] : 1);
    this.cd[i] = p.cd * g.s.cd;
    if (g.cast <= 0) {
      g.cast = 0.4;
      g.casting = i !== 0 && i !== 5;
      g.castLeft = Math.cos(a) < 0;
    }
    g.emit("v" + i);
    const echo = g.form > 0 && (this.forceEcho || Math.random() < 0.35);
    if (echo) this.echoes++;
    // Apenas o lançamento primário sorteia. A fila contém impactos, nunca chamadas a cast.
    const mirrored =
      echo && ((i === 0 && ev) || i === 3 || i === 4 || (i === 2 && ev));
    const count = p.count + (i === 0 ? g.s.mult : 0);
    for (let j = 0; j < count; j++) {
      const angle =
        a +
        (i === 0
          ? ([0, 0.115, -0.115, 0.06, -0.06, 0.175][j] ??
            (j % 2 ? 1 : -1) * (0.175 + 0.04 * Math.floor((j - 5) / 2)))
          : (j - (count - 1) / 2) * [0, 0.6, 0, 0, 1.7, 0.45][i]);
      const center = i === 1 ? (target ?? point(g, a, 100)) : g;
      const spot = point(
        center,
        angle,
        i === 4
          ? p.count === 1
            ? 58
            : r * 0.89
          : i === 1 && j
            ? Math.min(2, j) * r * 0.55
            : 0,
      );
      const job = {
        i,
        p,
        r,
        ev,
        angle,
        spot,
        extra: false,
        mirrored,
        wait: j * (i === 1 ? 0.18 : i === 0 ? 0.075 : 0.05),
      };
      if (!j) this.execute(g, job);
      else if (this.pending.length < 96) this.pending.push(job);
      if (echo && (!mirrored || i === 0) && this.pending.length < 96) {
        this.pending.push({ ...job, extra: true, wait: job.wait + 0.12 });
      }
    }
  }
  execute(g, { i, p, r, ev, angle, spot, extra, mirrored }) {
    g.signal({ h: "vaelan", i, ev, event: "release" });
    const hit = (e) => this.damage(g, e, i, p.damage, extra);
    const zone = (kind, limit, duration, interval, opts = {}) =>
      this.terrain.add({
        kind,
        owner: g,
        x: spot.x,
        y: spot.y,
        r,
        limit,
        duration: duration * g.s.duration,
        interval,
        i,
        p,
        extra,
        ev,
        mirrored,
        ...opts,
      });
    switch (i) {
      case 0:
        if (this.bolts.length < 96)
          this.bolts.push({
            x: g.x,
            y: g.y,
            angle,
            p,
            extra,
            ev,
            mirrored,
            r,
            life: 1.2,
            trail: 0,
            hit: new Set(),
          });
        break;
      case 1:
        this.mark("pillar", spot, r, 0.62, angle, r, extra);
        g.grid.visit(spot.x, spot.y, r, (e) => {
          hit(e);
          g.push(e, (g.l[1] >= 4 ? 74 : 42) * p.force);
        });
        break;
      case 2:
        if (ev) {
          const c = point(g, angle, r * 0.46);
          zone("frost", 3, 2.45, 0.65, { ...c, r: r * 0.65 });
        } else {
          this.mark("cone", g, r, 0.48, angle, 2 * r * Math.sin(p.arc), extra);
          g.grid.visit(g.x, g.y, r, (e) => {
            if (Math.cos(dir(g, e) - angle) < Math.cos(p.arc)) return;
            this.freeze(g, e, p);
            hit(e);
          });
        }
        break;
      case 3:
        {
          zone("lava", 1, p.duration, 1, {
            anchor: g,
            buff: p,
            renew: true,
            onExit: () => g.refresh(),
          });
          g.refresh();
        }
        break;
      case 4:
        zone("seal", 4, p.duration * (1 + 0.05 * this.stacks[3]), 1);
        break;
      case 5:
        this.mark(
          "stroke",
          g,
          p.range,
          p.duration * (1 + 0.05 * this.stacks[3]) * g.s.duration,
          angle,
          2 * r,
          extra,
        );
        line(g, g, angle, p.range, r, (e) => {
          if (!e.elite && !e.boss) e.guard = 0;
          const low = ev && e.hp < e.max * 0.25 && !e.boss;
          this.damage(
            g,
            e,
            i,
            p.damage * (low ? (e.elite ? 1.25 : 1.65) : 1),
            extra,
          );
        });
    }
  }
  freeze(g, e, p) {
    chill(
      e,
      g.time,
      p.cold,
      Math.min(0.58, p.slow * (1 + 0.05 * this.stacks[1])),
      p.duration * g.s.duration,
    );
  }
  pulse(g, z) {
    const { kind, p, r, i, extra, ev } = z;
    const impact = (e, damage) => {
      const angle = Math.atan2(e.y - z.y, e.x - z.x);
      this.damage(g, e, i, damage, extra, angle, true);
      if (z.mirrored && e.hp > 0)
        this.damage(g, e, i, damage, true, angle, true);
    };
    let eruption;
    g.grid.visit(z.x, z.y, r, (e) => {
      if (kind === "trail") {
        if (e.trailUntil > g.time) return;
        e.trailUntil = g.time + 0.48;
      }
      if (kind === "seal") {
        if (e.sealed <= g.time) e.vulnerability = 0;
        e.sealed = g.time + 1.15;
        e.vulnerability = Math.max(e.vulnerability, p.vuln);
        if (!e.boss && g.time >= e.unbound) {
          e.freeze = Math.max(e.freeze, p.hold * (e.elite ? 0.35 : 1));
          e.unbound = g.time + (e.elite ? 5 : 3);
        }
        if (e.sealTick > g.time) return;
        e.sealTick = g.time + 0.85;
      }
      if (kind === "frost") this.freeze(g, e, p);
      if (kind === "lava" && ev && !eruption) eruption = e;
      impact(
        e,
        p.damage * (kind === "trail" ? 0.16 : kind === "frost" ? 0.54 : 1),
      );
    });
    if (eruption) {
      this.mark("eruption", eruption, 65, 0.45);
      g.grid.visit(eruption.x, eruption.y, 58, (e) =>
        impact(e, p.damage * 1.6),
      );
    }
    if (kind === "seal" && ev) {
      for (const b of this.terrain.active) {
        if (b.kind !== "seal" || b.id >= z.id || distance(z, b) > r * 4)
          continue;
        line(g, z, dir(z, b), distance(z, b), 9, (e) => {
          e.slow = Math.max(e.slow, 1);
          e.chill = Math.max(e.chill, e.boss ? 0.08 : 0.22);
        });
      }
    }
  }
  missiles(g, dt) {
    for (let j = this.bolts.length - 1; j >= 0; j--) {
      const b = this.bolts[j],
        speed = 540 * g.s.projectile * b.p.velocity;
      b.x += Math.cos(b.angle) * speed * dt;
      b.y += Math.sin(b.angle) * speed * dt;
      if (b.ev && !b.extra && (b.trail -= dt) <= 0) {
        b.trail = 0.14;
        this.terrain.add({
          kind: "trail",
          owner: g,
          x: b.x,
          y: b.y,
          r: 44 * g.s.area,
          duration: 1.4 * g.s.duration * b.p.persistence,
          limit: 30,
          interval: 0.5,
          i: 0,
          p: b.p,
          extra: false,
          mirrored: b.mirrored,
        });
      }
      g.grid.visit(b.x, b.y, b.r, (e) => {
        if (b.hit.size >= b.p.pierce || b.hit.has(e)) return;
        b.hit.add(e);
        this.damage(g, e, 0, b.p.damage, b.extra, b.angle);
        this.mark("ember", e, 40, 0.28);
        if (e.hp > 0) {
          // Cada origem renova somente a própria queimadura no mesmo alvo.
          const burn = this.burns.get(e) ?? { primary: null, echo: null };
          const source = b.extra ? "echo" : "primary";
          burn[source] = {
            damage: b.p.burn,
            next: burn[source]?.next ?? g.time + 1,
            end: g.time + b.p.duration * g.s.duration,
          };
          this.burns.set(e, burn);
        }
      });
      if ((b.life -= dt) <= 0 || b.hit.size >= b.p.pierce)
        this.bolts.splice(j, 1);
    }
    for (const [e, burn] of this.burns) {
      for (const key of ["primary", "echo"]) {
        const b = burn[key];
        if (!b) continue;
        if (e.hp <= 0 || b.next > b.end + 1e-7) {
          burn[key] = null;
          continue;
        }
        if (g.time >= b.next) {
          b.next++;
          this.damage(g, e, 0, b.damage, key === "echo", undefined, true);
        }
      }
      if (!burn.primary && !burn.echo) this.burns.delete(e);
    }
  }
  step(g, dt) {
    for (let i = this.marks.length - 1; i >= 0; i--)
      if ((this.marks[i].life -= dt) <= 0) this.marks.splice(i, 1);
    for (let j = this.pending.length - 1; j >= 0; j--)
      if ((this.pending[j].wait -= dt) <= 0)
        this.execute(g, this.pending.splice(j, 1)[0]);
    this.missiles(g, dt);
    this.terrain.step(dt, (z) => this.pulse(g, z));
    for (let i = 0; i < 6; i++) {
      if (!g.l[i] || (this.cd[i] -= dt) > 0) continue;
      const target =
        i === 0 ? this.aim(g, g.nearest(g)) : this.target(g, i === 1);
      if (!target && i !== 3 && i !== 4) {
        this.cd[i] = 0.1;
        continue;
      }
      this.cast(g, i, target);
    }
  }
  clear() {
    this.terrain.clear();
    this.burns.clear();
    this.marks.length = this.pending.length = this.bolts.length = 0;
  }
}
