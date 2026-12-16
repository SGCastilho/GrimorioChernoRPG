import { waves, enemies } from "../data/enemies";
import { Enemy, tau } from "../entities/enemy";
import type { Run } from "../core/run";
import { equip } from "../combat/affix";
import { corruption } from "../data/difficulty";
export class Director {
  credit = 5;
  event = 90;
  elite = waves.elite;
  boss = 0;
  id = 0;
  burst = 0;
  pressure = 0;
  spawn(
    g: Run,
    k: number,
    elite = false,
    a = Math.random() * tau,
    r?: number,
    affix = -1,
  ) {
    r ??= Math.min(
      (g.w / 2 + 50) / Math.abs(Math.cos(a)),
      (g.h / 2 + 50) / Math.abs(Math.sin(a)),
    );
    const m = Math.min(20, g.progress / 60),
      q = g.tier;
    const e = new Enemy(
      ++this.id,
      k,
      g.x + Math.cos(a) * r,
      g.y + Math.sin(a) * r,
      elite && k < 8,
      0,
    );
    g.seen[k] = 1;
    g.mobs.push(e);
    if (e.boss) {
      e.hp = e.max = Math.round(e.max * q.bossHP);
      e.damage *= q.bossDamage;
      g.notice(enemies[k][0]);
      g.emit("boss");
      g.impact = 0.25;
    } else {
      e.hp = e.max = Math.round(
        e.max *
          (q.hp <= 1 ? q.hp : 1 + (q.hp - 1) * Math.min(1, m / 1.5)) *
          (1 + (waves.hp(m) - 1) * q.growth),
      );
      e.damage *= q.damage * (1 + (waves.damage(m) - 1) * Math.sqrt(q.growth));
      e.speed = Math.min(159, e.speed * waves.speed(m) * q.speed);
      if (e.elite)
        equip(
          e,
          affix >= 0 ? 1 : q.affixes - +(q.id === 2 && Math.random() < 0.55),
          affix,
        );
    }
    return e;
  }
  step(g: Run, dt: number) {
    const t = g.progress,
      m = Math.min(t / 60, 20),
      q = g.tier,
      final = t >= 1200;
    if (q.id === 4) {
      const stage = Math.min(4, 1 + Math.floor(t / 300));
      if (stage !== g.corruption) {
        g.corruption = stage;
        g.notice(corruption[stage]);
        g.emit("corrupt");
      }
    }
    if (t >= waves.boss[this.boss]) this.spawn(g, 8 + this.boss++);
    const n = waves.starts.filter(
      (a) => t >= a * (q.id === 0 ? 1.1 : 1 - 0.06 * (q.id - 1)),
    ).length;
    if (t >= this.elite && !final) {
      this.spawn(g, Math.floor(Math.random() * n), true);
      this.elite =
        t +
        Math.max(
          8,
          Math.max(18, 46 - m * 1.5) /
            (q.elite * (g.corruption >= 2 ? 1.08 : 1)),
        );
    }
    if (t >= this.event && !final) {
      const siege = q.id >= 3 && Math.random() < 0.48;
      const k = siege ? 0 : Math.floor(Math.random() * (n === 8 ? 5 : 4));
      this.event = t + q.event - (g.corruption >= 3 ? 8 : 0);
      g.notice(waves.events[k]);
      this.burst = t + 7 + q.id;
      const count = 14 + q.id * 5 + (siege ? 12 : 0);
      for (let j = 0; j < count; j++) {
        if (g.mobs.length >= q.cap) {
          this.credit = Math.min(28, this.credit + 1);
          continue;
        }
        const e = this.spawn(
          g,
          siege ? j % n : [0, 1, n - 1, Math.min(2, n - 1), 7][k],
          k === 2 && j === 0 && m >= 4,
          (tau * j) / count,
          siege ? 345 : undefined,
        );
        if (k === 1) e.speed = Math.min(176, e.speed * 1.42);
      }
    }
    const phase = Math.min(4, Math.floor(m / 4));
    const rate = final
      ? 0.9 + q.id * 0.36
      : waves.rate(m) *
        (1 + (q.growth - 1) * phase * 0.1) *
        (t < this.burst ? 1.6 : 1) *
        (g.boss ? 0.55 + 0.06 * q.id : 1);
    this.credit +=
      dt *
      rate *
      (q.spawn <= 1
        ? q.spawn
        : 1 + (q.spawn - 1) * Math.min(1, 0.16 + m / 2.25));
    if (g.mobs.length >= q.cap) {
      this.pressure = Math.min(
        12,
        this.pressure + Math.max(0, this.credit - 28),
      );
      this.credit = Math.min(28, this.credit);
      return;
    }
    for (let j = 0; j < 5 && this.credit >= 1 && g.mobs.length < q.cap; j++) {
      this.credit--;
      const strong =
        this.pressure >= 1 ||
        Math.random() < q.special + 0.012 * phase + g.corruption * 0.012;
      const k = final
        ? q.id >= 2 && strong
          ? 6
          : 2
        : strong && n >= 4
          ? Math.random() < 0.5
            ? 2
            : n - 1
          : Math.floor(Math.random() * n);
      if (this.pressure >= 1) this.pressure--;
      this.spawn(g, k, false, Math.random() * tau, t < 0.1 ? 390 : undefined);
      if (k === 3)
        for (let i = 0; i < 2 && g.mobs.length < q.cap; i++)
          this.spawn(g, k, false, g.time + i * 0.05);
    }
  }
}
