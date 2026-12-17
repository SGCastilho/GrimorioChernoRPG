import { ability } from "./affix";
import type { Run } from "../core/run";
import { dist, Enemy, tau } from "../entities/enemy";
export type Hazard = {
  x: number;
  y: number;
  life: number;
  duration?: number;
  r: number;
  web: boolean;
  power: number;
  active: number;
};
function warn(g: Run, e: Enemy, web = false, offset = 0) {
  g.hazards.push({
    x: g.x + offset,
    y: g.y,
    life: (web ? 0.75 : 1.12) * g.tier.warning,
    r: web ? 70 : 82,
    web,
    power: e.damage,
    active: web ? 3 : 0.2,
  });
}
function begin(g: Run, e: Enemy, a: number) {
  const k = e.k;
  e.turn++;
  e.action =
    k === 8
      ? ["dash", "slam", "bomb"][e.turn % 3]
      : k === 9
        ? ["bomb", "fan", "dash"][e.turn % 3]
        : k === 10
          ? ["nova", "summon", "bomb", "fan"][e.turn % 4]
          : e.elite
            ? "fan"
            : k === 6
              ? "dash"
              : k === 5
                ? "web"
                : k === 7
                  ? "slam"
                  : "spark";
  const rank = g.tier.id;
  if (e.boss) {
    if (!rank && e.action === "nova") e.action = "fan";
    if (rank >= 2 && e.turn % 3 === 0 && e.action !== "bomb") warn(g, e);
    if (rank >= 3 && e.action === "dash") e.combo = 1;
    if (rank === 4 && e.turn % 4 === 0)
      for (let j = 0; j < 4 && g.mobs.length < g.tier.cap; j++)
        g.director.spawn(g, j % 2 ? 2 : 3, false, j * 1.57);
  }
  e.delay = (e.boss ? 0.94 : 0.68) * g.tier.warning;
  e.ax = Math.cos(a);
  e.ay = Math.sin(a);
  e.next = e.boss
    ? Math.max(1.45, (3.4 - 0.49 * e.phase) / g.tier.frequency)
    : e.elite
      ? e.affixes.includes(0)
        ? 3.3
        : 4.5
      : 6 + (e.id % 4) - g.corruption * 0.38;
  if (e.action === "bomb" || e.action === "web") {
    warn(g, e, e.action === "web");
    if (rank > 0 && (e.phase >= 2 || rank >= 3)) {
      warn(g, e, false, -176);
      warn(g, e, false, 176);
    }
  }
}
function release(g: Run, e: Enemy) {
  const a = Math.atan2(e.ay, e.ax);
  switch (e.action) {
    case "dash":
      e.dash = 0.48;
      break;
    case "slam":
      g.fx.add(e, "ring", e.boss ? 155 : 85, 0.37, 0xf42757);
      if (dist(e, g) < (e.boss ? 155 : 85) ** 2) g.hurt(e.damage);
      g.impact = 0.12;
      break;
    case "summon":
      for (
        let i = 0;
        i < (3 + g.tier.id) * e.phase && g.mobs.length < g.tier.cap;
        i++
      )
        g.director.spawn(g, i % 2 ? 0 : 2, false, i * 2.4);
      break;
    case "fan":
    case "nova":
    case "spark": {
      const n =
        (e.boss ? (g.tier.id - 1) * 2 : 0) +
        (e.action === "spark"
          ? 1
          : e.action === "nova"
            ? 12 + 4 * e.phase
            : 3 + e.phase * 2);
      for (let i = 0; i < n; i++)
        g.shots.fire(
          e,
          a + (e.action === "nova" ? (tau * i) / n : (i - (n - 1) / 2) * 0.28),
          125 + e.phase * 16,
          -1,
          e.damage,
          7,
          0,
          4,
        );
      break;
    }
  }
  if (e.boss) g.emit("boom");
}
export function ai(g: Run, dt: number) {
  for (let i = g.hazards.length - 1; i >= 0; i--) {
    const h = g.hazards[i];
    h.duration ??= h.life;
    h.life -= dt;
    if (h.life <= 0) {
      if (dist(h, g) < h.r * h.r) {
        if (h.web) g.snare = 0.24;
        else g.hurt(h.power);
      }
      if (h.life < -h.active) g.hazards.splice(i, 1);
    }
  }
  for (const e of g.mobs) {
    if (e.hp <= 0) continue;
    const k = e.k,
      dx = g.x - e.x,
      dy = g.y - e.y,
      d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    if (d > Math.max(g.w, g.h) * 1.5 + 350) {
      if (!e.boss && !e.elite) {
        e.hp = -1;
        continue;
      }
      e.x = g.x - (dx / d) * g.w * 0.7;
      e.y = g.y - (dy / d) * g.w * 0.7;
      continue;
    }
    e.flash -= dt;
    e.guard -= dt;
    e.poise = Math.max(0, e.poise - dt * 1.24);
    if (e.elite) ability(g, e, dt);
    if (e.boss && g.tier.id >= 3 && k !== 10 && e.hp < e.max * 0.5) e.phase = 2;
    e.freeze -= dt;
    e.slow -= dt;
    if (e.slow <= 0) e.chill = 0;
    e.next -= dt;
    if (e.freeze > 0) continue;
    if (e.k === 10) {
      const phase =
        1 + Number(e.hp < e.max * 0.67) + Number(e.hp < e.max * 0.33);
      if (phase !== e.phase) {
        e.phase = phase;
        g.notice(
          phase === 2 ? "Eclipse dos espíritos" : "Fúria das nove caudas",
        );
        g.emit("boss");
        g.fx.add(e, "ring", 260, 0.65, 0xff1f46);
      }
    }
    if (e.delay > 0) {
      e.delay -= dt;
      if (e.delay <= 0) release(g, e);
    } else if (e.dash > 0) {
      e.dash -= dt;
      if (e.dash <= 0 && e.combo) {
        e.combo--;
        e.delay = 0.88;
        e.ax = dx / d;
        e.ay = dy / d;
        e.next = 2.1;
        continue;
      }
      e.x += e.ax * 620 * dt;
      e.y += e.ay * 620 * dt;
    } else {
      let v =
        e.speed *
        (e.slow > 0
          ? e.chill
            ? 1 - e.chill
            : e.boss
              ? 0.82
              : e.elite
                ? 0.66
                : 0.48
          : 1) *
        (1 + 0.12 * (e.phase - 1));
      const weave =
        k === 1
          ? 0.85 * Math.sin(g.time * 6 + e.id)
          : k === 2
            ? 0.64 * Math.cos(g.time * 3 + e.id)
            : 0;
      if (e.boss && d > 260) v = Math.max(v * 2.9, g.s.speed * 1.4);
      if (k === 3 && d < 150) v *= 1.36;
      if ((k === 2 || k === 5 || k === 10) && d < 155) v *= 0.14;
      if (d > e.r + 5) {
        e.x += ((dx - dy * weave) / d) * v * dt;
        e.y += ((dy + dx * weave) / d) * v * dt;
      }
      if (
        (k === 2 || k >= 5 || e.elite) &&
        e.next <= 0 &&
        d < (k === 7 ? 85 : k === 6 ? 300 : 350)
      )
        begin(g, e, Math.atan2(dy, dx));
    }
    if (d < e.r + 10) g.hurt(e.damage);
    if ((g.frame + e.id) % 3 === 0 && !e.boss && d < 700 && !e.dash) {
      let sx = 0,
        sy = 0;
      g.grid.visit(e.x, e.y, e.r, (o) => {
        if (o === e) return;
        const dx = e.x - o.x,
          dy = e.y - o.y,
          len = Math.sqrt(dx * dx + dy * dy) || 1;
        const factor = Math.max(0, (e.r + o.r - len) / len);
        sx += dx * factor;
        sy += dy * factor;
      });
      e.x += Math.max(-4, Math.min(4, sx * 0.4));
      e.y += Math.max(-4, Math.min(4, sy * 0.4));
    }
  }
}
