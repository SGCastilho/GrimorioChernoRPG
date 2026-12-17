import { Feedback } from "../impact/feedback";
import { tiers } from "../data/difficulty";
import { max } from "../data/skills";
import { Spirits } from "../combat/spirits";
import { deathAffix } from "../combat/affix";
import { stats, hinako } from "../entities/character";
import { Enemy, Point, dist } from "../entities/enemy";
import { enemies } from "../data/enemies";
import { zero } from "../storage/save";
import { bonus, catalog } from "../data/meta";
import { choices, poolFor } from "../systems/upgrades";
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
import { Wanderer } from "../combat/wanderer";
import { memoryRadius } from "../data/wanderer";
import { Ascension, rules } from "../systems/ascension";
import { Storm } from "../combat/storm";
import { akane } from "../entities/character";
import { Clarity, isOverkill } from "../impact/clarity";
export class Run {
  readonly clarity = new Clarity();
  storm?: Storm;
  get aspect() {
    return this.storm && this.form > 0 ? akane : this.hero;
  }
  private resumeAfterRevive: Run["state"] = "play";
  readonly asc = new Ascension();
  mo?: Wanderer;
  get jadeFactor() {
    return (
      (this.tier.jade * (100 + this.s.prosperity)) / (this.turbo ? 200 : 100)
    );
  }
  get pickupRange() {
    return this.s.reach + (this.xp.level === 1 ? 290 : 0);
  }
  get movement() {
    return this.s.speed * (this.snare > 0 ? 0.6 : 1);
  }
  get resist() {
    return this.storm
      ? Math.min(
          0.65,
          this.s.resistance +
            (this.form > 0 ? (this.storm.guard?.strength ?? 0) : 0),
        )
      : (this.arc?.domain?.resist ?? 0);
  }
  get targetRange() {
    return (
      (this.progress < 55 ? 340 : 540) *
      (this.mo ? 1.25 : this.storm && !this.form ? 1.15 : 1)
    );
  }
  arc?: Arcana;
  potions = 0;
  prizeJade = 0;
  revivals = 0;
  revives: number;
  shield: number;
  uses: { skip: number; reroll: number; ban: number };
  banned = new Set<number>();
  get progress() {
    return this.time * (this.turbo ? 2 : 1);
  }
  get mode() {
    return this.turbo ? "Turbo" : "Normal";
  }
  get chargeRate() {
    return (this.arc?.charge ?? 1) * this.s.charge;
  }

  accentAt = 0;
  hurtPose = 0;
  state: "revive" | "play" | "assimilate" | "level" | "chest" | "win" | "loss" =
    "play";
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
    const event = this.feedback.last;
    if (event && event.id === e.id) event.knockback = move;
    e.x += (dx / d) * move;
    e.y += (dy / d) * move;
    e.poise = Math.min(4, e.poise + 1);
  }
  refresh() {
    this.s = stats(
      this.b,
      this.l,
      this.form > 0,
      this.hero,
      !!this.storm?.surge,
      this.hp,
    );
    this.arc?.adjust(this);
    this.asc.adjust(this.s);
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
  feedback = new Feedback();
  signal: (event: any) => void = () => {};
  emit = (sound: string) => {};
  constructor(
    public b = zero(catalog.length),
    public debug = false,
    public readonly hero = hinako,
    public readonly tier = tiers[1],
    public readonly turbo = false,
  ) {
    this.b = b.slice();
    this.revives = bonus(b, "revives");
    this.shield = bonus(b, "shield");
    this.uses = {
      skip: 1 + bonus(b, "skip"),
      reroll: 2 + bonus(b, "reroll"),
      ban: 1 + bonus(b, "ban"),
    };
    if (hero.id === "mo_feng") {
      this.mo = new Wanderer();
      this.l = zero(hero.ids.length);
      this.evolved = Array(hero.recipes.length).fill(false);
    }
    if (hero.id === "kimi") {
      this.storm = new Storm();
      this.l = zero(hero.ids.length);
    }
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
    let best = this.mo ? this.targetRange ** 2 + 1 : 540 * 540,
      t: Enemy | undefined;
    for (const e of this.mobs) {
      if (e === except || e.hp <= 0) continue;
      let d = dist(e, p);
      if (
        d > this.targetRange ** 2 ||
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
    if (this.inv > 0 && this.state === "play" && this.hp > 0)
      this.feedback.defend(this, false);
    if (
      this.state === "revive" ||
      this.finished ||
      this.god ||
      this.inv > 0 ||
      this.hp <= 0
    )
      return;
    dmg *= 1 - this.resist;
    this.hurtPose = 0.24;
    const before = this.hp;
    const damage = Math.max(
      1,
      Math.round(((dmg - this.s.armor) * 100) / (100 + this.s.armor * 3)),
    );
    const remaining = this.storm?.block(this, damage) ?? damage;
    const absorbed = Math.min(this.shield, remaining);
    this.shield -= absorbed;
    if (remaining === absorbed) this.feedback.defend(this, true);
    this.hp = Math.max(0, this.hp - (remaining - absorbed));
    if (this.storm) this.refresh();
    this.taken += before - this.hp;
    if (this.hp === 0 && this.revives > 0) {
      this.resumeAfterRevive = this.state;
      this.state = "revive";
      this.emit("fallen");
      return;
    }
    this.inv = 0.72;
    this.impact = 0.16;
    this.emit("hurt");
  }
  revive() {
    if (this.state !== "revive" || this.revives <= 0) return false;
    this.revives--;
    this.revivals++;
    this.hp = this.s.max / 2;
    this.inv = 3;
    this.snare = 0;
    this.hurtPose = 0;
    this.impact = 0.22;
    this.grid.visit(this.x, this.y, 210, (e) => this.push(e, 125));
    this.fx.add(
      this,
      "ring",
      240,
      0.8,
      this.arc ? 0xffcc70 : this.fox ? 0x6affee : 0xff94bc,
    );
    this.fx.add(this, "revive", 160, 1.05);
    this.emit("returnLife");
    this.notice("Ressurreição · 3 s de proteção");
    this.refresh();
    this.state = this.resumeAfterRevive;
    if (this.state === "play") this.next();
    return true;
  }
  hit(
    e: Enemy,
    dmg: number,
    k: number,
    red = this.form > 0,
    angle?: number,
    periodic?: boolean,
  ) {
    if (e.hp <= 0 || !(dmg > 0) || !Number.isFinite(dmg)) return;
    const crit = Math.random() < this.s.crit;
    const n = Math.max(
      1,
      Math.round(
        dmg *
          (!e.elite && e.guard > 0 ? 0.72 : 1) *
          (crit ? this.s.critPower : 1) -
          (e.k === 4 ? 4 : 0),
      ),
    );
    const actual = Math.round(Math.min(n, e.hp));
    if (
      Math.abs(e.x - this.x) < this.w / 2 + e.size &&
      Math.abs(e.y - this.y) < this.h / 2 + e.size
    )
      this.clarity.labels.hit(
        e,
        n,
        crit,
        isOverkill(n, e.hp, e.max),
        this.feedback.clock,
        this.clarity.pressure,
      );
    this.damage[k] += actual;
    if (this.storm) this.storm.damage[k + (red ? 7 : 0)] += actual;
    e.hp -= n;
    this.feedback.confirm(this, e, k, actual, crit, red, angle, periodic);
    e.flash = 0.09;
    if (!this.storm && !this.mo && this.time >= this.accentAt) {
      const accent = this.arc
        ? [2, 1, 1, 2, 3, 0, 3]
        : this.fox
          ? [2, 0, 3, 1, 1, 0, 2]
          : [0, 2, 1, 0, 3, 0, 0];
      this.fx.add(
        e,
        "accent" + accent[k],
        this.evolved[k] ? 78 : 49,
        0.26,
        this.arc ? 0xffdca2 : this.fox ? 0x80ffec : 0xffa3c2,
      );
      this.accentAt = this.time + 0.085;
    }

    if (
      !this.storm &&
      !this.mo &&
      !this.fox &&
      !this.arc &&
      (k === 2 || k === 4)
    ) {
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
    if (this.storm && this.form > 0) this.storm.kills++;
    this.killed[e.k]++;
    if (this.form <= 0 && !this.awakening)
      this.res = Math.min(
        100,
        this.res +
          this.chargeRate *
            (this.mo && dist(this, e) <= memoryRadius ** 2 ? 1.25 : 1) *
            (e.boss
              ? 50
              : e.elite
                ? 14
                : ((this.turbo ? 2 : 1) *
                    Math.max(0.14, 1.1 - this.progress / 390)) /
                  Math.max(1, this.tier.spawn)),
      );

    this.emit(e.boss ? "boom" : "kill");
    this.drop(
      e,
      0,
      (enemies[e.k][6] * (e.elite ? 4 : this.turbo && !e.boss ? 2 : 1)) /
        (this.progress < 15 || e.boss
          ? 1
          : Math.max(
              1,
              1 + (this.tier.spawn - 1) * Math.min(1, this.progress / 125),
            ) *
            (1 + (0.22 * this.progress) / 1200)),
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
    this.grid.visit(p.x, p.y, r, (e) =>
      this.hit(e, d, k, undefined, Math.atan2(e.y - p.y, e.x - p.x)),
    );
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
              ? this.pickupRange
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
      this.emit(d.kind === 4 ? "jade" : d.kind === 2 ? "heal" : "xp");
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
    return !!id && this.grant(this.hero.ids.indexOf(id));
  }
  grant(i: number) {
    if (!Number.isInteger(i) || i < 0 || i > Math.max(16, this.l.length - 1))
      return false;
    if (i < 14 || i >= 17) {
      if (
        this.banned.has(i) ||
        !this.hero.ids[i] ||
        this.l[i] >= max(i) ||
        (i >= 6 && !this.l[i] && this.l.slice(6).filter(Boolean).length >= 6)
      )
        return false;
      const ready = eligible(this.l, this.evolved, this.hero);
      this.l[i]++;
      if (ready < 0 && eligible(this.l, this.evolved, this.hero) >= 0)
        this.emit("pair");
    }
    if (i === 14) this.hp = Math.min(this.s.max, this.hp + 35);
    if (i === 15) this.jade += 15;
    if (i === 16 && this.form <= 0 && !this.awakening)
      this.res = Math.min(100, this.res + 40 * this.chargeRate);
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
      this.reward = choices(this.l, Math.random, this.hero, this.banned)[0];
      this.grant(this.reward);
      this.emit("chest");
    }
    this.state = "chest";
    this.fx.add(this, "seal", 180, 0.7);
  }
  next() {
    if (this.finished || this.state === "revive") return;
    if (this.arc?.ready) {
      this.arc.offer(this);
      return;
    }
    if (this.xp.queue) {
      this.state = "level";
      if (!poolFor(this.l, this.hero, this.banned).length) {
        this.asc.resolve(this);
        if (this.asc.mode === "standard") this.emit("level");
        return;
      }
      this.picks = choices(this.l, Math.random, this.hero, this.banned);
      this.emit("level");
    } else this.state = "play";
  }
  get alternatives() {
    if (this.asc.picking) return this.asc.alternatives(this).map((c) => c.i);
    return poolFor(this.l, this.hero, this.banned).filter(
      (i) => !this.picks.includes(i),
    );
  }
  canBan(index: number) {
    if (this.asc.pending) return false;
    if (this.asc.picking)
      return (
        this.state === "level" &&
        !!this.xp.queue &&
        !!this.uses.ban &&
        !!this.asc.offers[index] &&
        this.alternatives.length > 0
      );
    const i = this.picks[index];
    return (
      this.state === "level" &&
      this.xp.queue > 0 &&
      this.uses.ban > 0 &&
      poolFor(this.l, this.hero, this.banned).includes(i) &&
      this.alternatives.length > 0
    );
  }
  lostEvolution(index: number) {
    const i = this.picks[index];
    const skill = i < 6 ? i : this.hero.recipes.indexOf(i);
    if (skill < 0 || this.evolved[skill] || (i >= 6 && this.l[i] > 0))
      return "";
    const passive = this.hero.recipes[skill];
    if (
      this.banned.has(skill) ||
      (!this.l[passive] && this.banned.has(passive))
    )
      return "";
    return this.hero.evo[skill];
  }
  ban(index: number) {
    if (!this.canBan(index)) return false;
    if (this.asc.picking) {
      if (!this.asc.replace(this, index)) return false;
      this.uses.ban--;
      return true;
    }
    const i = this.picks[index];
    const replacement = choices(
      this.l,
      Math.random,
      this.hero,
      this.banned,
      this.picks,
      1,
    )[0];
    if (replacement === undefined) return false;
    this.banned.add(i);
    this.uses.ban--;
    this.picks[index] = replacement;
    return true;
  }
  reroll() {
    if (this.state !== "level" || !this.xp.queue || this.uses.reroll <= 0)
      return false;
    if (this.asc.pending) return false;
    if (this.asc.picking) {
      if (!this.asc.replace(this)) return false;
      this.uses.reroll--;
      return true;
    }
    const n = Math.min(3, this.alternatives.length);
    if (!n) return false;
    const replacements = choices(
      this.l,
      Math.random,
      this.hero,
      this.banned,
      this.picks,
      n,
    );
    this.picks.splice(0, n, ...replacements);
    this.uses.reroll--;
    return true;
  }
  skip() {
    if (this.asc.pending) return false;
    if (this.state !== "level" || !this.xp.queue || this.uses.skip <= 0)
      return false;
    this.uses.skip--;
    this.xp.queue--;
    this.hp = Math.min(this.s.max, this.hp + this.s.max * 0.1);
    this.xp.add(this.xp.next * 0.25);
    this.refresh();
    this.next();
    return true;
  }
  choose(index: number) {
    if (
      this.state !== "level" ||
      !this.xp.queue ||
      this.picks[index] === undefined
    )
      return;
    if (this.asc.pending) {
      this.asc.select(this, index);
      return;
    }
    if (this.asc.picking) {
      const c = this.asc.offers[index];
      if (!c || !this.asc.pool(this).some((x) => x.id === c.id)) return;
      this.asc.add(this, c, false);
      this.emit(rules[c.key].weight === 1 ? "ascRare" : "ascPick");
      this.asc.offers = [];
    } else if (!this.grant(this.picks[index])) return;
    this.xp.queue--;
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
    if (this.storm) {
      this.res = 0;
      this.awakening = 0.72;
      this.inv = Math.max(this.inv, 0.75);
      this.emit("gatherStorm");
      return;
    }
    this.res = 0;
    if (this.mo) {
      this.awakening = 0.42;
      this.inv = Math.max(0.75, this.inv);
      this.emit("moRise");
      return;
    }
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
    this.feedback.advance(dt);
    this.clarity.advance(this, dt);
    this.frame++;
    this.time += dt;
    this.ttl -= dt;
    this.inv -= dt;
    this.hurtPose -= dt;
    this.cast -= dt;
    this.snare -= dt;
    this.impact -= dt;
    this.magnet -= dt;
    if (this.storm && this.form > 0) {
      this.storm.seconds += Math.min(this.form, dt);
      if (this.form <= dt + 1e-8) this.storm.swap(this, false);
      else this.form -= dt;
    } else if (this.form > 0 && (this.form -= dt) <= 0) {
      this.form = 0;
      this.refresh();
    }
    if (this.hp > 0)
      this.hp = Math.min(this.s.max, this.hp + dt * this.s.regen);
    const speed = (this.movement * dt) / (Math.hypot(dx, dy) || 1);
    this.x += dx * speed;
    this.y += dy * speed;
    this.moving = !!(dx || dy);
    this.vertical = Math.abs(dy) > Math.abs(dx) * 1.7 ? Math.sign(dy) : 0;
    if (dx) this.left = dx < 0;
    this.fx.step(dt);
    this.director.step(this, dt);
    this.grid.build(this.mobs);
    ai(this, dt);
    if ((this.state as string) === "revive") return;
    if (this.hp <= 0) {
      this.state = "loss";
      this.arc?.clear();
      this.mo?.clear();
      return;
    }
    if (this.awakening > 0 && (this.awakening -= dt) <= 0) {
      this.awakening = 0;
      if (this.storm) this.storm.swap(this, true);
      else if (this.mo) this.mo.rupture(this);
      else if (this.arc) this.arc.rupture(this);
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
    if (this.storm) this.storm.step(this, dt);
    else if (this.mo) this.mo.step(this, dt);
    else if (this.arc) this.arc.step(this, dt);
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
      this.mo?.clear();
      return;
    }
    this.collect(dt);
    if (this.finished) {
      this.arc?.clear();
      this.mo?.clear();
      return;
    }
    if (this.xp.queue && this.arc) this.refresh();
    if ((this.xp.queue || this.arc?.ready) && this.state === "play")
      this.next();
  }
}
