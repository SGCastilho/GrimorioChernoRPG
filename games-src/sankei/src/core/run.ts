import { tiers } from "../data/difficulty";
import { max } from "../data/skills";
import { Spirits } from "../combat/spirits";
import { deathAffix } from "../combat/affix";
import { stats, hinako } from "../entities/character";
import { Enemy, Point, dist } from "../entities/enemy";
import { enemies } from "../data/enemies";
import { zero } from "../storage/save";
import { choices } from "../systems/upgrades";
import { Experience } from "../systems/experience";
import { eligible } from "../systems/evolution";
import { Director } from "../systems/horde";
import { Grid } from "../combat/collisions";
import { Shots } from "../combat/projectiles";
import { Skills } from "../combat/skills";
import { ai, Hazard } from "../combat/ai";
import { Effects } from "../effects/events";
type Drop = Point & { kind: number; value: number; speed: number };
import { Arcana, rareChance } from "../combat/arcana";
export class Run {
  arc?: Arcana;
  potions = 0;
  hurtPose = 0;
  state: "play" | "assimilate" | "level" | "chest" | "win" | "loss" = "play";
  x = 0;
  y = 0;
  w = 1280;
  h = 720;
  time = 0;
  frame = 0;
  impact = 0;
  stop = 0;
  cast = 0;
  inv = 0;
  snare = 0;
  form = 0;
  res = 0;
  forms = 0;
  hp: number;
  moving = false;
  vertical = 0;
  castLeft = false;
  left = false;
  message = "";
  ttl = 0;
  god = false;
  settled = false;
  l = [1, ...zero(13)];
  evolved: boolean[] = Array(6).fill(false);
  damage = zero(7);
  base = 0;
  victory = 0;
  taken = 0;
  spirits = new Spirits();
  casting = false;
  awakening = 0;
  corruption = 0;
  get fox() {
    return this.hero.id === "okami";
  }
  push(e: Enemy, force: number) {
    if (force <= 0 || e.hp <= 0) return;
    const dx = e.x - this.x,
      dy = e.y - this.y,
      d = Math.hypot(dx, dy) || 1;
    const move =
      (Math.min(130, force) *
        (e.boss ? 0.09 : e.elite ? (e.affixes.includes(1) ? 0.16 : 0.32) : 1)) /
      (1 + e.poise * 1.8);
    e.x += (dx / d) * move;
    e.y += (dy / d) * move;
    e.poise = Math.min(4, e.poise + 1);
  }
  refresh() {
    this.s = stats(this.b, this.l, this.form > 0, this.hero);
    this.arc?.adjust(this);
  }
  seen = zero(11);
  killed = zero(11);
  picks: number[] = [];
  reward = -1;
  bonus = 0;
  s: ReturnType<typeof stats>;
  jade = 0;
  kills = 0;
  elites = 0;
  bosses = 0;
  awards: number[] = [];
  records: string[] = [];
  fx = new Effects();
  xp = new Experience();
  director = new Director();
  grid = new Grid();
  shots = new Shots();
  skills = new Skills();
  mobs: Enemy[] = [];
  hazards: Hazard[] = [];
  drops: Drop[] = [];
  magnet = 0;
  emit = (sound: string) => {};
  constructor(
    public b = zero(8),
    public debug = false,
    public readonly hero = hinako,
    public readonly tier = tiers[1],
  ) {
    if (hero.id === "vaelan") this.arc = new Arcana();
    this.l[0] = 0;
    this.l[hero.initial] = 1;
    this.s = stats(b, this.l, false, hero);
    this.director.elite = Math.round(240 / Math.sqrt(tier.elite));
    this.hp = this.s.max;
  }
  get finished() {
    return this.state === "win" || this.state === "loss";
  }
  get boss() {
    return this.mobs.find((e) => e.boss && e.hp > 0);
  }
  notice(msg: string) {
    this.message = msg;
    this.ttl = 2.6;
  }
  nearest(p: Point, except?: Enemy, priority = false) {
    let best = 540 * 540,
      t: Enemy | undefined;
    for (const e of this.mobs) {
      if (e === except || e.hp <= 0) continue;
      let d = dist(e, p);
      if (
        d > (this.time < 55 ? 340 : 540) ** 2 ||
        Math.abs(e.y - this.y) > this.h * 0.49 ||
        Math.abs(e.x - this.x) > this.w * 0.49
      )
        continue;
      if (priority && (e.boss || e.elite)) d *= 0.001;
      if (d < best) {
        t = e;
        best = d;
      }
    }
    return t;
  }
  hurt(dmg: number) {
    if (this.god || this.inv > 0 || this.hp <= 0) return;
    dmg *= 1 - (this.arc?.domain?.resist ?? 0);
    this.hurtPose = 0.24;
    const before = this.hp;
    this.hp = Math.max(
      0,
      this.hp -
        Math.max(
          1,
          Math.round(((dmg - this.s.armor) * 100) / (100 + this.s.armor * 3)),
        ),
    );
    this.taken += before - this.hp;
    this.inv = 0.72;
    this.impact = 0.16;
    this.emit("hurt");
  }
  hit(e: Enemy, dmg: number, k: number) {
    if (e.hp <= 0) return;
    const crit = Math.random() < this.s.crit;
    const n = Math.max(
      1,
      Math.round(
        dmg * (!e.elite && e.guard > 0 ? 0.72 : 1) * (crit ? 2 : 1) -
          (e.k === 4 ? 4 : 0),
      ),
    );
    this.damage[k] += Math.round(Math.min(n, e.hp));
    e.hp -= n;
    e.flash = 0.09;
    this.fx.add(
      e,
      "number",
      crit ? 22 : 16,
      0.55,
      crit ? 0xffbc4c : 0xfff7d8,
      "" + n,
    );
    this.fx.add(e, "spark", crit ? 44 : 28, 0.22);
    if (!this.fox && !this.arc && (k === 2 || k === 4)) {
      this.push(e, k === 2 ? 31 : 25);
      if (k === 4) {
        e.slow = (e.boss ? 0.5 : 1.45) * this.s.duration;
        if (this.evolved[4] && !e.boss && !e.elite && e.poise < 2.6)
          e.freeze = 0.8 * this.s.duration;
      }
    }
    if (e.hp > 0) {
      this.emit("hit");
      return;
    }
    deathAffix(this, e);
    e.dead = 0.32;
    this.arc?.drop(this, e);
    if (e.elite && Math.random() < rareChance(this)) this.drop(e, 8);
    this.kills++;
    this.killed[e.k]++;
    if (this.form <= 0 && !this.awakening)
      this.res = Math.min(
        100,
        this.res +
          (this.arc?.charge ?? 1) *
            (e.boss
              ? 50
              : e.elite
                ? 14
                : Math.max(0.14, 1.1 - this.time / 390) /
                  Math.max(1, this.tier.spawn)),
      );
    this.fx.add(e, "dust", e.size, 0.44, 0x96e6ff);
    this.emit(e.boss ? "boom" : "kill");
    this.drop(
      e,
      0,
      (enemies[e.k][6] * (e.elite ? 4 : 1)) /
        (this.time < 15 || e.boss
          ? 1
          : Math.max(
              1,
              1 + (this.tier.spawn - 1) * Math.min(1, this.time / 125),
            ) *
            (1 + (0.22 * this.time) / 1200)),
    );
    if (e.elite || e.boss) {
      if (e.boss) this.bosses++;
      else this.elites++;
      this.stop = 0.065;
      this.impact = 0.24;
      if (e.k === 10) {
        this.state = "win";
        this.jade += 60;
        return;
      }
      this.drop(e, 1, e.boss ? 25 : 10);
    } else if (
      Math.random() <
      ((0.019 + this.s.crit * 0.035) * (1 + this.s.luck)) /
        Math.max(1, this.tier.spawn)
    ) {
      const kind = 2 + Math.floor(Math.random() * 5);
      if (kind !== 2 || Math.random() < this.tier.heal) this.drop(e, kind);
    } else if (
      this.tier.heal > 1 &&
      Math.random() < 0.004 * (this.tier.heal - 1)
    )
      this.drop(e, 2);
  }
  area(p: Point, r: number, d: number, k: number) {
    this.grid.visit(p.x, p.y, r, (e) => this.hit(e, d, k));
  }
  drop(p: Point, kind: number, value = 1) {
    if (this.drops.length > 520 && kind === 0) {
      const d = this.drops.find((d) => !d.kind && !d.speed);
      if (d) {
        d.value += value;
        d.x = p.x;
        d.y = p.y;
        return;
      }
    }
    if (kind > 1 && kind < 7 && this.drops.length > 590) return;
    this.drops.push({ kind, value, speed: 0, x: p.x, y: p.y });
  }
  collect(dt: number) {
    for (let i = this.drops.length - 1; i >= 0 && this.state === "play"; i--) {
      const d = this.drops[i],
        r = Math.sqrt(dist(d, this));
      if (
        !d.speed &&
        r >
          (d.kind === 7
            ? Infinity
            : d.kind === 0
              ? this.s.reach + (this.xp.level === 1 ? 290 : 0)
              : d.kind === 1
                ? 140
                : 58) &&
        !(this.magnet > 0 && !d.kind)
      )
        continue;
      d.speed = Math.min(1200, d.speed + dt * 1500);
      if (r > 17 + d.speed * dt) {
        d.x += ((this.x - d.x) * dt * d.speed) / r;
        d.y += ((this.y - d.y) * dt * d.speed) / r;
        continue;
      }
      this.drops.splice(i, 1);
      this.emit("xp");
      switch (d.kind) {
        case 7:
          this.arc?.absorb(this, d.value);
          break;
        case 8:
          this.potions++;
          this.hp = Math.min(this.s.max, this.hp + this.s.max * 0.5);
          this.snare = 0;
          this.inv = Math.max(this.inv, 2);
          this.emit("potion");
          this.notice(
            "+50% de Vida · Vaelan prefere não explicar a origem dessa magia.",
          );
          break;
        case 0:
          this.xp.add(d.value * this.s.xp);
          break;
        case 1:
          this.chest(d.value);
          return;
        case 2:
          this.grant(14);
          break;
        case 3:
          this.magnet = 1;
          break;
        case 4:
          this.jade += 5;
          break;
        case 5:
          this.area(this, 320, 300 * this.s.damage, 2);
          this.fx.add(this, "seal", 320, 0.55);
          break;
        case 6:
          this.grant(16);
          break;
      }
    }
  }
  grantId(id: string) {
    return this.grant(this.hero.ids.indexOf(id));
  }
  grant(i: number) {
    if (!Number.isInteger(i) || i < 0 || i > 16) return false;
    if (i < 14) {
      if (
        !this.hero.ids[i] ||
        this.l[i] >= max(i) ||
        (i >= 6 && !this.l[i] && this.l.slice(6).filter(Boolean).length >= 6)
      )
        return false;
      this.l[i]++;
    }
    if (i === 14) this.hp = Math.min(this.s.max, this.hp + 35);
    if (i === 15) this.jade += 15;
    if (i === 16 && this.form <= 0 && !this.awakening)
      this.res = Math.min(100, this.res + 40 * (this.arc?.charge ?? 1));
    this.refresh();
    return true;
  }
  chest(value = 10) {
    this.bonus = value;
    this.jade += value;
    const i = eligible(this.l, this.evolved, this.hero);
    if (i >= 0) {
      this.evolved[i] = true;
      this.reward = i;
      this.emit(this.arc ? "vEvo" : "evo");
    } else {
      this.reward = choices(this.l, Math.random, this.hero)[0];
      this.grant(this.reward);
      this.emit("chest");
    }
    this.state = "chest";
    this.fx.add(this, "seal", 180, 0.7);
  }
  next() {
    if (this.finished) return;
    if (this.arc?.ready) {
      this.arc.offer(this);
      return;
    }
    if (this.xp.queue) {
      this.state = "level";
      this.picks = choices(this.l, Math.random, this.hero);
      this.emit("level");
    } else this.state = "play";
  }
  choose(index: number) {
    if (this.state !== "level" || this.picks[index] === undefined) return;
    this.xp.queue--;
    this.grant(this.picks[index]);
    this.next();
  }
  transform() {
    if (
      this.awakening > 0 ||
      this.form > 0 ||
      this.res < 100 ||
      this.state !== "play"
    )
      return;
    this.forms++;
    this.res = 0;
    if (this.arc) {
      this.arc.activate(this);
      return;
    }
    if (this.fox) {
      this.awakening = 0.55;
      this.inv = 0.75;
      this.emit("foxen");
      return;
    }
    this.form = this.hero.special.time;
    this.refresh();
    this.inv = 0.7;
    this.emit("form");
    this.impact = 0.2;
    this.fx.add(this, "fox", 250, 0.85);
    this.fx.add(this, "ring", 290, 0.5, 0xff2351);
  }
  step(dt: number, dx = 0, dy = 0) {
    if (this.state !== "play") return;
    if (this.stop > 0) {
      this.stop -= dt;
      return;
    }
    this.frame++;
    this.time += dt;
    this.ttl -= dt;
    this.inv -= dt;
    this.hurtPose -= dt;
    this.cast -= dt;
    this.snare -= dt;
    this.impact -= dt;
    this.magnet -= dt;
    if (this.form > 0 && (this.form -= dt) <= 0) {
      this.form = 0;
      this.refresh();
    }
    if (this.hp > 0)
      this.hp = Math.min(this.s.max, this.hp + dt * this.s.regen);
    const speed =
      (this.s.speed * (this.snare > 0 ? 0.6 : 1) * dt) /
      (Math.hypot(dx, dy) || 1);
    this.x += dx * speed;
    this.y += dy * speed;
    this.moving = !!(dx || dy);
    this.vertical = Math.abs(dy) > Math.abs(dx) * 1.7 ? Math.sign(dy) : 0;
    if (dx) this.left = dx < 0;
    this.fx.step(dt);
    this.director.step(this, dt);
    this.grid.build(this.mobs);
    ai(this, dt);
    if (this.hp <= 0) {
      this.state = "loss";
      this.arc?.clear();
      return;
    }
    if (this.awakening > 0 && (this.awakening -= dt) <= 0) {
      this.awakening = 0;
      if (this.arc) this.arc.rupture(this);
      else {
        this.impact = 0.32;
        this.grid.visit(this.x, this.y, 318, (e) => {
          this.hit(e, 250 * this.s.damage, 6);
          this.push(e, 125);
        });
        this.form = this.hero.special.time;
        this.refresh();
        this.emit("eruption");
        this.spirits.mark(this, 6, 318, 0.62, 3);
      }
    }
    if (this.arc) this.arc.step(this, dt);
    else if (this.fox) this.spirits.step(this, dt);
    else this.skills.step(this, dt);
    this.shots.update(this, dt);
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const e = this.mobs[i];
      if (e.hp <= 0 && (e.dead -= dt) <= 0) {
        this.mobs[i] = this.mobs[this.mobs.length - 1];
        this.mobs.pop();
      }
    }
    if (this.state !== "play") {
      this.arc?.clear();
      return;
    }
    this.collect(dt);
    if (this.finished) {
      this.arc?.clear();
      return;
    }
    if (this.xp.queue && this.arc) this.refresh();
    if ((this.xp.queue || this.arc?.ready) && this.state === "play")
      this.next();
  }
}
