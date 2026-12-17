import { labelLifetime } from "../impact/clarity";
import { numberBR } from "../ui/number";
import { displacement } from "../impact/feedback";
import { frame, texture } from "../impact/profiles";
import { paint } from "../effects/kitsune";
import { colors, stage } from "../data/spirits";
import { affixes } from "../combat/affix";
import { heroPose } from "../entities/animation";
import { asset } from "../core/assets";
import Phaser from "phaser";
import type { Run } from "../core/run";
import { Prop, scenery, zone, zoneNames } from "../data/world";
import type { Save } from "../storage/save";
import { paintArcana, preloadArcana } from "../effects/arcana";
import { moSheets, paintWanderer } from "../effects/wanderer";
import { stormSheets, paintStorm } from "../effects/storm";
const sheets: Record<string, [string, number]> = {
  ...(stormSheets as Record<string, [string, number]>),
  ...(moSheets as Record<string, [string, number]>),
  ...Object.fromEntries(
    ["idle", "walk", "attack", "casting", "hurt", "death", "ultimate"].map(
      (key) => [
        "sage-" + key,
        ["characters/vaelan/sprites/" + key, 128] as [string, number],
      ],
    ),
  ),
  idle: ["awakening/idle", 128],
  walk: ["awakening/walk", 128],
  attack: ["awakening/attack", 128],
  casting: ["awakening/casting", 128],
  rise: ["awakening/rise", 128],
  hurt: ["awakening/hurt", 128],
  fall: ["awakening/fall", 128],
  spirit: ["awakening/spirit", 256],
  manifest: ["characters/manifest", 128],
  directions: ["characters/directions", 128],
  heroY: ["characters/miko-yokai", 128],
  castY: ["characters/cast-yokai", 128],
  hero: ["characters/miko", 128],
  cast: ["characters/cast", 128],
  contact: ["vfx/impacts", 64],
  "death-a": ["vfx/death-a", 96],
  "death-b": ["vfx/death-b", 96],
  "death-boss": ["vfx/death-boss", 256],
  a: ["enemies/a", 96],
  b: ["enemies/b", 96],
  boss: ["bosses/boss", 256],
  props: ["environments/p", 224],
  icon: ["icons/i", 128],
  fx: ["vfx/f", 128],
};
export class Field extends Phaser.Scene {
  ready = false;
  tick = (dt: number) => {};
  g?: Run;
  opt!: Save["options"];
  hitboxes = false;
  death = 0;
  pool: Phaser.GameObjects.Image[] = [];
  used = 0;
  labels: Phaser.GameObjects.Text[] = [];
  label = 0;
  private drawingSpells = false;
  private warningFill!: Phaser.GameObjects.Graphics;
  private danger!: Phaser.GameObjects.Graphics;
  magic!: Phaser.GameObjects.Graphics;
  lines!: Phaser.GameObjects.Graphics;
  private readonly warnings = new Map<string, Run["hazards"][number]>();
  terrain = new Map<string, Prop[]>();
  last = "0,0";
  preload() {
    preloadArcana(this);
    this.load.image("mandala", asset("./assets/awakening/seals-5.png"));
    this.load.image("eclipse", asset("./assets/awakening/seals-4.png"));
    for (const [name, [path, size]] of Object.entries(sheets))
      this.load.spritesheet(name, asset("./assets/" + path + ".png"), {
        frameWidth: size,
        frameHeight: size,
      });
    for (const name of ["land", "garden"])
      this.load.image(name, asset("./assets/environments/" + name + ".webp"));
  }
  create() {
    if (this.game.renderer.type === Phaser.CANVAS) {
      for (const [name, color] of Object.entries({
        shadow: "#090619",
        gold: "#ffd382",
        fire: "#ff7029",
        ice: "#45dfff",
        red: "#e72156",
      })) {
        const img = this.textures.createCanvas(name, 128, 128)!,
          ctx = img.context;
        const gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, color);
        gr.addColorStop(0.32, color + "66");
        gr.addColorStop(1, color + "00");
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, 128, 128);
        img.refresh();
      }
    }
    const tex = this.textures.createCanvas("halo", 128, 128)!,
      c = tex.context;
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "white");
    grad.addColorStop(0.32, "#ffffff66");
    grad.addColorStop(1, "#ffffff00");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    tex.refresh();
    this.magic = this.add.graphics().setDepth(11);
    this.lines = this.add.graphics().setDepth(9000);
    this.warningFill = this.add.graphics().setDepth(2698);
    this.danger = this.add.graphics().setDepth(8000);
    this.ready = true;
  }
  img(
    key: string,
    f: number,
    x: number,
    y: number,
    size: number,
    depth: number,
    a = 1,
    tint = 0xffffff,
    rotation = 0,
    flip = false,
    h = size,
  ) {
    if (key === "halo" && this.game.renderer.type === Phaser.CANVAS) {
      key =
        tint < 0x120000
          ? "shadow"
          : tint < 0x90ffff
            ? "ice"
            : tint === 0xff771e
              ? "fire"
              : ((tint >> 8) & 255) < 90
                ? "red"
                : "gold";
    }
    if (this.drawingSpells && this.g) {
      a *= this.g.clarity.opacity(
        x - this.g.x,
        y - this.g.y,
        Math.max(size, h),
      );
    }
    let v = this.pool[this.used++];
    if (!v) {
      v = this.add.image(0, 0, key, f);
      this.pool.push(v);
    }
    if (v.texture.key !== key) v.setTexture(key, f);
    else v.setFrame(f);
    v.setBlendMode(0)
      .setPosition(Math.round(x), Math.round(y))
      .setDisplaySize(size, h)
      .setRotation(rotation)
      .setFlip(flip, false)
      .setTint(tint)
      .setAlpha(Math.min(1, Math.max(0, a)))
      .setVisible(true);
    if (v.depth !== depth) v.setDepth(depth);
    return v;
  }
  // O limite de texto independe da fila de efeitos, e os avisos hostis têm precedência.
  private damageText(g: Run) {
    if (!this.opt.numbers) return;
    const { pressure, labels } = g.clarity;
    const limit = Math.round(6 + (1 - pressure) * (1 + this.opt.quality * 6));
    let accents = 0;
    const now = g.feedback.clock;
    // Evita trocar a ordem dos alvos a cada acerto.
    for (let pass = 0; pass < 3; pass++) {
      hits: for (const n of labels.active) {
        if (this.label >= limit) return;
        const age = now - n.last;
        if (
          (n.priority >= 4 ? 0 : n.priority > 0 ? 1 : 2) !== pass ||
          age >= labelLifetime
        )
          continue;
        const x = n.x;
        const center = Math.abs(x - g.x) < 76;
        const origin =
          center && n.y > g.y - 74 && n.y < g.y + 85 ? g.y - 74 : n.y;
        let y = origin - 16 - 36 * Math.min(1, (now - n.start) / labelLifetime);
        const half = n.amount >= 1000000 ? 60 : n.amount >= 10000 ? 41 : 30;
        if (
          Math.abs(x - g.x) > g.w / 2 - half ||
          Math.abs(y - g.y) > g.h / 2 - 18
        )
          continue;
        // Em combate leve, dar espaço ao segundo número em vez de ocultá-lo atrás do anterior.
        let shifted = false;
        for (let j = 0; j < this.label; j++) {
          const other = this.labels[j];
          if (
            Math.abs(other.y - y) < 26 &&
            Math.abs(other.x - x) < other.displayWidth * 0.5 + half
          ) {
            if (pressure > 0.35 || shifted) continue hits;
            y = other.y - 31;
            shifted = true;
            j = -1;
          }
        }
        if (y < g.y - g.h / 2 + (Math.abs(x - g.x) < 110 ? 88 : 18)) continue;
        const accent =
          n.overkill && accents < Math.round(2 + 3 * (1 - pressure));
        const text = (this.labels[this.label++] ??= this.add
          .text(0, 0, "", {
            font: "bold 18px Georgia",
            stroke: "#170e24",
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(6000));
        const alpha = Math.min(1, (labelLifetime - age) * 4);
        const color = n.critical ? "#ffce67" : accent ? "#ff7180" : "#fff7d8";
        if (text.style.color !== color) text.setColor(color);
        text
          .clearTint()
          .setText(numberBR(n.amount))
          .setPosition(x, y)
          .setAlpha(alpha)
          .setScale(
            (n.critical ? 1.18 : 0.94) + 0.09 * Math.max(0, 1 - age * 8),
          )
          .setVisible(true);
        if (accent) {
          accents++;
          const w = (text.displayWidth * 0.5 + 4) * Math.min(1, 0.55 + age * 5);
          this.lines
            .lineStyle(3, 0x430918, alpha)
            .lineBetween(x - w, y + 14, x + w, y + 10)
            .lineStyle(1.6, 0xff4059, alpha)
            .lineBetween(x - w, y + 14, x + w, y + 10)
            .fillStyle(0xffbda3, alpha)
            .fillTriangle(
              x + w - 5,
              y + 8,
              x + w + 3,
              y + 9,
              x + w - 4,
              y + 13,
            );
        }
      }
    }
  }
  update(_: number, ms: number) {
    const g = this.g;
    if (!g) return;
    const cam = this.cameras.main,
      z = Math.max(0.58, Math.min(cam.width / 1150, cam.height / 680, 1.7));
    g.w = cam.width / z;
    g.h = cam.height / z;
    if (g.finished) g.feedback.advance(ms / 1000);
    this.tick(ms);
    if (this.g !== g) return;
    cam.setZoom(z);
    cam.centerOn(g.x, g.y);
    const pressure = g.clarity.pressure;
    const opt = this.opt,
      opacity = opt.opacity / 100,
      amount = opt.intensity / 100,
      t = g.time;
    const feedback = g.feedback;
    if (
      g.impact > 0 &&
      opt.shake &&
      opt.cameraForce &&
      feedback.clock - feedback.lastShake > 0.45
    )
      feedback.lastShake = feedback.clock;
    const shakeAge = (feedback.clock - feedback.lastShake) / 0.135;
    if (opt.shake && shakeAge < 1) {
      const force = (1 - shakeAge) * opt.cameraForce * 0.084;
      cam.centerOn(
        g.x + force * Math.sin(shakeAge * 28),
        g.y + force * Math.sin(shakeAge * 41),
      );
    }
    this.used = 0;
    this.label = 0;
    const L = this.lines.clear();
    const warning = this.danger.clear(),
      underHero = this.warningFill.clear();
    const visible = (x: number, y: number, s: number) =>
      Math.abs(x - g.x) < g.w * 0.5 + s && Math.abs(y - g.y) < g.h * 0.5 + s;
    const cx = Math.round(g.x / 1200),
      cy = Math.round(g.y / 1200),
      pos = cx + "," + cy;
    if (pos !== this.last) {
      this.last = pos;
      g.notice(zoneNames[zone(cx, cy)]);
    }
    if (this.terrain.size > 32) this.terrain.clear();
    for (let a = cx - 1; a <= cx + 1; a++)
      for (let b = cy - 1; b <= cy + 1; b++) {
        if (!visible(a * 1200, b * 1200, 605)) continue;
        const key = a + "," + b;
        this.img(
          a || b ? "garden" : "land",
          0,
          a * 1200,
          b * 1200,
          1202,
          -5000,
          1,
          0xd5d3e5,
          0,
          !!(a % 2),
        ).setFlipY(!!(b % 2));
        if (!this.terrain.has(key)) this.terrain.set(key, scenery(a, b));
        for (const [k, x, y, s] of this.terrain.get(key)!) {
          if (!visible(x, y, s)) continue;
          const alpha =
            k !== 8 && Math.abs(g.x - x) < s * 0.4 && g.y < y + 4 && g.y > y - s
              ? 0.32
              : 1;
          const dy = k === 15 ? 4 * Math.sin(3 * t + x) : 0;
          const depth = k === 8 || k === 9 ? -4000 + k : y - g.y;
          if (k !== 15)
            this.img(
              "halo",
              0,
              x,
              y - 3,
              s * 0.95,
              -3000,
              0.7 * alpha,
              0x070917,
              0,
              false,
              s * 0.35,
            );
          this.img(
            "props",
            k,
            x,
            y - s * 0.48 + dy,
            s,
            depth,
            alpha,
            k === 2 ? 0xd7a8bc : 0xe0d8ea,
            k === 14 ? 0.02 * Math.sin(t * 2 + y) : 0,
          );
          if ([1, 5, 12, 15].includes(k) && opt.quality > 0)
            this.img(
              "halo",
              0,
              x,
              y - s * (k === 1 ? 0.56 : 0.5) + dy,
              s * 1.65,
              depth + 1,
              (0.48 + Math.sin(t * 5 + y) * 0.07) * alpha,
              k === 12 ? 0x32ebff : 0xff771e,
            ).setBlendMode(1);
        }
      }
    for (const d of g.drops) {
      if (!visible(d.x, d.y, 40)) continue;
      const type = d.kind,
        y = d.y + Math.sin(t * 3 + d.x) * 2;
      if (type === 7 || type === 8) {
        this.img(
          type === 7 ? "v-corrompido" : "v-pocao",
          0,
          d.x,
          y,
          type === 7 ? 35 : 55,
          1100,
        );
        if (type === 7)
          this.img("v-celestial", 0, d.x, y, 16, 1101, 1, 0xffffff, t);
        else this.img("halo", 0, d.x, y, 77, 1099, 0.72, 0xb044ff);
        continue;
      }
      if (type) this.img("halo", 0, d.x, y, 62, 1300, 0.52, 0xffcb49);
      this.img(
        type === 1 || type === 4 ? "icon" : "fx",
        type
          ? [0, 14, 6, 7, 15, 0, 1][type]
          : d.value > 8
            ? 5
            : d.value >= 5
              ? 4
              : 3,
        d.x,
        y,
        type === 1 ? 44 : type ? 29 : 19,
        -1800,
      );
    }
    this.magic.clear().setAlpha(1 - 0.62 * pressure);
    this.drawingSpells = true;
    if (g.storm) paintStorm(this, g, visible);
    if (g.mo) paintWanderer(this, g, visible);
    else if (g.arc) paintArcana(this, g, visible);
    else if (g.fox) paint(this, g);
    this.drawingSpells = false;
    if (g.corruption) {
      const level = g.corruption,
        x = g.x + g.w * 0.37,
        y = g.y - g.h * 0.28;
      this.img(
        "eclipse",
        0,
        x,
        y,
        64 + level * 12,
        -1500,
        0.18 + level * 0.075,
      );
      if (opt.quality > 0) {
        this.img(
          "halo",
          0,
          x,
          y,
          200 + level * 62,
          -1501,
          0.14 * level,
          0xef153e,
        );
        for (let j = 0; j < level; j++)
          this.img(
            "halo",
            0,
            g.x + Math.cos(t * 0.15 + j * 4) * g.w * 0.42,
            g.y + Math.sin(t * 0.24 + j) * g.h * 0.3,
            620,
            -1500,
            0.18 * amount,
            0xe52153,
            0.2,
            false,
            200,
          );
      }
      for (let j = 0; j < level * opt.density * 0.14; j++)
        L.fillStyle(0xff2547, 0.62).fillCircle(
          g.x - g.w / 2 + ((j * 92.47 + t * 29) % g.w),
          g.y + g.h / 2 - ((j * 115.3 + 42 * t) % g.h),
          1.6,
        );
    }
    // Coincident hazards share only their overlay. All damage timers stay independent.
    this.warnings.clear();
    for (const h of g.hazards) {
      const key = `${h.x}/${h.y}/${h.r}/${h.web}`;
      const shown = this.warnings.get(key);
      if (!shown || h.life < shown.life) this.warnings.set(key, h);
    }
    const fill = 1 / (1 + 0.065 * Math.max(0, this.warnings.size - 3));
    for (const h of this.warnings.values()) {
      if (!visible(h.x, h.y, h.r)) continue;
      const alpha = h.life > 0 ? 0.16 : h.web ? 0.21 : 0.34;
      const rim = h.web ? 0xe0c3ff : 0xff5267;
      underHero
        .fillStyle(h.web ? 0xaa7aff : 0xff2454, alpha * fill)
        .fillCircle(h.x, h.y, h.r);
      warning
        .lineStyle(4, 0x200b1c, 0.83)
        .strokeCircle(h.x, h.y, h.r)
        .lineStyle(2, rim, 1)
        .strokeCircle(h.x, h.y, h.r);
      if (h.life > 0) {
        const u = 1 - Math.min(1, h.life / (h.duration ?? h.life));
        warning
          .lineStyle(2, 0xffecb3, 0.98)
          .beginPath()
          .arc(h.x, h.y, h.r, -Math.PI / 2, u * 2 * Math.PI - Math.PI / 2)
          .strokePath();
      }
      if (h.web)
        for (let a = 0; a < 6; a++)
          underHero
            .lineStyle(1, 0xd2adff, 0.65)
            .lineBetween(
              h.x,
              h.y,
              h.x + Math.cos(a * 1.047) * h.r,
              h.y + Math.sin(a * 1.047) * h.r,
            );
    }
    const crowded = pressure > 0.58;
    let statusBudget = 12 + opt.quality * 12;
    for (const e of g.mobs) {
      if (e.hp <= 0) continue;
      const { size: s, k } = e,
        r = e.reaction,
        age = r ? g.feedback.clock - r.at : 1;
      if (e.delay <= 0 && !visible(e.x, e.y, s + 20)) continue;
      let dx = 0,
        offset = 0;
      if (r && age < 0.115) [dx, offset] = displacement(age, r.power, r.a, opt);
      const x = e.x + dx,
        y = e.y + offset;
      if (!visible(x, y, e.delay > 0 ? 320 : s)) continue;
      const front = y + s * 0.36,
        dy = front - g.y,
        alive = e.hp > 0,
        alpha = alive ? 1 : e.dead / 0.32;
      if (e.guard > 0)
        L.lineStyle(2, 0x83f8cb, 0.82).strokeCircle(x, y, e.r + 4);
      if (e.elite && alive) {
        if (e.affixes.includes(4) && e.guard > 5.99)
          L.lineStyle(2, 0x83f8cb, 0.67).strokeCircle(x, y, 135);
        e.affixes.forEach((k, i) => {
          const color = affixes[k][1],
            px = x + (i - (e.affixes.length - 1) / 2) * 15,
            py = y - s * 0.65 - 9;
          L.fillStyle(0x110b16)
            .fillCircle(px, py, 7)
            .fillStyle(color)
            .fillTriangle(px - 5, py + 3, px, py - 5, px + 5, py + 3);
          L.lineStyle(1.8, color, 0.85)
            .beginPath()
            .arc(x, y, e.r + 6, t + i * 2.08, t + i * 2.08 + 1.92, false)
            .strokePath();
        });
      }
      if (e.elite || e.boss)
        this.img(
          "halo",
          0,
          x,
          y,
          s * 1.7,
          dy - 2,
          0.72,
          e.boss ? 0xeb1643 : 0xfc8b2d,
        );
      if (
        opt.quality > 0 &&
        (g.mobs.length < 280 ||
          e.boss ||
          e.elite ||
          (!crowded && Math.abs(dy) < 150))
      )
        this.img(
          "halo",
          0,
          x,
          front - 3,
          s * 0.85,
          -1200,
          0.88,
          0x040413,
          0,
          false,
          s * 0.3,
        );
      const f = frame(e, t);
      this.img(
        e.boss ? "boss" : k < 4 ? "a" : "b",
        f,
        x,
        front -
          s * 0.48 -
          (k === 0 || k === 2 ? Math.sin(t * 4 + e.id) * 4 : 0),
        s,
        dy,
        alpha,
        e.slow > 0 ? 0x86cfff : e.elite ? 0xffbf8a : 0xffffff,
        0,
        x > g.x,
      );
      if (r && age < 0.08 && opt.hitFlash && opt.flash)
        this.img(
          "death-" + texture(k),
          10 * f,
          x,
          front -
            s * 0.48 -
            (k === 0 || k === 2 ? Math.sin(t * 4 + e.id) * 4 : 0),
          s,
          dy + 0.1,
          (Math.min(0.9, r.power * 0.32) *
            (1 - age / 0.08) *
            (1 - 0.65 * pressure) *
            opt.force) /
            100,
          0xffffff,
          0,
          x > g.x,
        );
      if (e.elite)
        L.fillStyle(0x220d22)
          .fillRect(x - 23, y - s * 0.65, 46, 5)
          .fillStyle(0xffae4f)
          .fillRect(
            x - 22,
            y - s * 0.65 + 1,
            44 * Math.max(0, Math.min(1, e.hp / e.max)),
            3,
          );
      if (e.delay > 0) {
        warning.lineStyle(2, 0xff405f, 1);
        if (e.action === "dash") {
          warning.lineBetween(x, y, x + e.ax * 310, y + e.ay * 310);
          underHero
            .lineStyle(e.r * 1.7, 0xff003b, 0.22)
            .lineBetween(x, y, x + e.ax * 310, y + e.ay * 310);
        } else if (e.action === "slam")
          warning.strokeCircle(x, y, e.boss ? 155 : 85);
        else warning.strokeCircle(x, y, e.r + 10 + e.delay * 25);
      }
      if (
        g.arc &&
        e.hp > 0 &&
        (!crowded ||
          e.boss ||
          e.elite ||
          this.hitboxes ||
          (statusBudget > 0 && e.id % 9 === 0))
      ) {
        if (e.sealed > t || e.resonance > t || e.freeze > 0) statusBudget--;
        if (e.resonance > t)
          this.img("v-celestial", 0, x, y - s * 0.62, 23, 1750, 0.94);
        if (e.sealed > t) this.img("v-seal", 0, x, y + 10, 29, -1010, 0.72);
        if (e.freeze > 0 && e.coldUntil > t)
          this.img(
            "v-glacial",
            0,
            x,
            y,
            crowded ? 24 : 46,
            1150,
            0.54 * opacity,
          );
        if (this.hitboxes && e.elementUntil > t)
          L.lineStyle(
            2,
            e.lastElement === "Fogo"
              ? 0xff7348
              : e.lastElement === "Terra"
                ? 0xb69860
                : 0x76cfff,
          ).strokeCircle(x, y, e.r + 5);
      }
      if (this.hitboxes) L.lineStyle(1, 0x00ff77).strokeCircle(e.x, e.y, e.r);
    }
    g.feedback.paint(this, pressure);
    if (!g.storm && !g.mo && !g.fox && !g.arc && g.form > 0)
      this.img("fx", 0, g.x, g.y + 15, 145, 19, 0.6, 0xff285b, -t);
    this.img("halo", 0, g.x, g.y + 23, 71, -1000, 0.94, 0x040419, 0, false, 26);
    this.img(
      "halo",
      0,
      g.x,
      g.y,
      117,
      20,
      0.45,
      g.form > 0 ? 0xff0022 : 0xffd49c,
    );
    if (!g.storm && !g.mo && !g.fox && !g.arc && g.form > 0)
      this.img("fx", 1, g.x, g.y, 140, 21, 0.86, 0xffffff, t * 1.4);
    if (g.state === "loss") this.death += ms;
    else this.death = 0;
    const pose = heroPose(g, this.death);
    // Uma sombra local mantém a silhueta legível sob terrenos e conjurações.
    if (pressure > 0.01)
      this.img("halo", 0, g.x, g.y - 12, 147, 2699, pressure * 0.93, 0x050419);
    this.img(
      pose.key,
      pose.frame,
      g.x,
      g.y - (g.arc ? 22 : g.storm ? 22 : g.mo ? 17 : 11),
      g.arc ? 108 : g.storm ? 92 : g.mo ? 98 : 84,
      2700,
      pose.alpha,
      0xffffff,
      0,
      pose.flip,
    );
    if (
      !g.mo &&
      !g.fox &&
      !g.arc &&
      g.cast > 0.2 &&
      g.moving &&
      pose.key !== "manifest"
    )
      this.img(
        "fx",
        2,
        g.x + (g.castLeft ? -19 : 19),
        g.y - 10,
        28,
        26,
        opacity * 0.8,
      );
    if (this.hitboxes) L.lineStyle(1, 0x00ff77).strokeCircle(g.x, g.y, 10);
    this.drawingSpells = true;
    for (const f of g.skills.fields)
      this.img(
        "fx",
        0,
        f.x,
        f.y,
        f.r * 2,
        -100,
        0.32 * opacity,
        f.k === 5 ? 0xff2457 : 0xffeca9,
        t,
      );
    for (const o of g.skills.orbs)
      this.img("icon", 1, o.x, o.y, 33, 1750, opacity);
    for (const b of g.shots.list) {
      if (!visible(b.x, b.y, 40)) continue;
      const bad = b.k < 0,
        petal = b.k === 3;
      if (bad) {
        L.fillStyle(0x26071b)
          .fillCircle(b.x, b.y, 8.5)
          .fillStyle(0xff1643)
          .fillCircle(b.x, b.y, 7)
          .fillStyle(0xffedbb)
          .fillCircle(b.x, b.y, 3.5);
      } else {
        if (g.fox) {
          const tone = stage(g.l[0], g.evolved[0]),
            u = Math.cos(b.a),
            v = Math.sin(b.a);
          this.img(
            "spirit",
            3 + tone,
            b.x - u * 11,
            b.y - v * 11,
            35 + tone * 3,
            1580,
            opacity,
            0xffffff,
            b.a + 1.57,
          );
          if (opt.quality)
            for (let i = 0; i <= tone; i++)
              this.magic
                .lineStyle(
                  3 - i * 0.6,
                  tone === 3 ? colors[i] : colors[tone],
                  opacity * 0.62,
                )
                .lineBetween(
                  b.x,
                  b.y,
                  b.x - u * (35 + 10 * i) - v * (i - 1) * 5,
                  b.y - v * (35 + 10 * i) + u * (i - 1) * 5,
                );
          continue;
        }
        if (petal && opt.quality > 1)
          this.img(
            "fx",
            8,
            b.x - Math.cos(b.a) * 26,
            b.y - Math.sin(b.a) * 26,
            19,
            1790,
            opacity * 0.73,
            0xffffff,
            t * 9,
          );
        if (opt.quality > 0)
          this.img(
            "halo",
            0,
            b.x - Math.cos(b.a) * 18,
            b.y - Math.sin(b.a) * 18,
            68,
            1700,
            amount * 0.7,
            petal ? 0xff79af : 0xffca57,
            b.a,
            false,
            17,
          );
        this.img(
          petal ? "fx" : "icon",
          petal ? 8 : 0,
          b.x,
          b.y,
          petal ? 37 * (b.r / (19 * g.s.area)) : 23,
          1800,
          opacity,
          b.k === 6 ? 0x8fefff : 0xffffff,
          b.a + t * 4,
        );
      }
    }
    let sparks = 0;
    const budget = Math.round(
      (((18 + opt.quality * 14) * opt.density) / 70) * (1 - 0.8 * pressure),
    );
    for (const e of g.fx.list) {
      if ((e.kind === "spark" || e.kind === "dust") && ++sparks > budget)
        continue;
      const a = e.life / e.total,
        q = 1 - a,
        r = e.r;
      if (!visible(e.x, e.y, r)) continue;
      if (e.kind === "number") {
        if (!opt.numbers || this.label >= (crowded ? 5 : 7 + opt.quality * 6))
          continue;
        const text = (this.labels[this.label++] ??= this.add
          .text(0, 0, "", {
            font: "bold 18px Georgia",
            stroke: "#170e24",
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(6000));
        text
          .setColor("#ffffff")
          .setText(e.text)
          .setPosition(e.x, e.y - 32 - q * 38)
          .setAlpha(Math.min(1, a * 2))
          .setScale(r / 18)
          .setTint(e.color)
          .setVisible(true);
      } else if (e.kind.startsWith("accent")) {
        this.img(
          "mo-hit" + e.kind.at(-1),
          Math.min(3, Math.floor(q * 4)),
          e.x,
          e.y,
          r,
          1120,
          opacity * a,
          e.color,
        );
      } else if (e.kind === "revive") {
        const alpha = Math.min(1, 2 * a) * opacity,
          spread = r * (0.26 + 0.43 * q);
        if (g.arc) {
          this.img(
            "v-seal",
            0,
            e.x,
            e.y,
            spread * 2.4,
            -1010,
            alpha,
            0xffd175,
            q,
          );
          this.img("v-proibida", 0, e.x, e.y - 64 - 44 * q, 50, 1900, alpha);
        } else if (g.mo) {
          this.img(
            "mo-dragon",
            q < 0.5 ? 0 : 1,
            e.x,
            e.y,
            180,
            1700,
            alpha,
            0xffffff,
            q * 3,
          );
        } else if (g.fox) {
          for (let j = -4; j <= 4; j++) {
            const angle = j * 0.37;
            this.img(
              "spirit",
              6,
              e.x + Math.sin(angle) * spread,
              e.y - Math.cos(angle) * spread,
              34 + amount * 18,
              1700,
              alpha,
              0xa1ffff,
              angle,
            );
          }
        } else {
          for (let j = 0; j < 12; j++) {
            const petal = j % 2 === 0,
              angle = (j * Math.PI) / 6 + q;
            this.img(
              petal ? "fx" : "icon",
              petal ? 8 : 0,
              e.x + Math.cos(angle) * spread,
              e.y + Math.sin(angle) * spread - 30 * q,
              petal ? 35 : 21,
              1700,
              alpha,
              0xffffff,
              angle + q,
            );
          }
        }
      } else if (e.kind === "dust") {
        for (let i = 0; i < opt.density / 36; i++)
          this.img(
            "fx",
            2,
            e.x + Math.cos(i * 5) * q * r * 0.64,
            e.y - q * (i * 7 + 26),
            20,
            1600,
            a * opacity,
            e.color,
          );
      } else if (e.kind === "ring" || e.kind === "bolt") {
        this.magic
          .lineStyle(1 + amount * 3, e.color, opacity * a)
          .strokeCircle(e.x, e.y, r * (1 - a * a));
        if (e.kind === "bolt")
          this.img(
            "halo",
            0,
            e.x,
            e.y - 178,
            70,
            2000,
            opacity * a,
            0xff1244,
            0,
            false,
            480,
          );
      } else
        this.img(
          "fx",
          e.kind === "seal" ? 0 : e.kind === "fox" ? 1 : 2,
          e.x,
          e.y,
          r * (e.kind === "seal" ? 2 - a : 1),
          1900,
          a * opacity,
          e.color,
          t,
        );
    }
    for (
      let i = 0;
      i <
      Math.min(
        110,
        opt.density * (opt.quality + 1) * 0.28 * (1 - 0.8 * pressure),
      );
      i++
    ) {
      const x = g.x - g.w / 2 + ((i * 385.1 + t * ((i % 3) + 1) * 22) % g.w),
        y =
          g.y -
          g.h / 2 +
          ((i * 75.3 + t * 22 + Math.sin(t + i) * 16 + 18) % g.h);
      this.img(
        "fx",
        i % 3 ? 8 : 2,
        x,
        y,
        i % 3 ? 10 : 14,
        2500,
        0.7,
        0xffffff,
        t + i,
      );
    }
    this.drawingSpells = false;
    this.damageText(g);
    for (let i = this.used; i < this.pool.length; i++)
      this.pool[i].setVisible(false);
    for (let i = this.label; i < this.labels.length; i++)
      this.labels[i].setVisible(false);
  }
}
