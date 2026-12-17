import { it, expect, vi } from "vitest";
import sharp from "sharp";
import atlas from "../references/mo/atlas.json";
import { Run } from "../src/core/run";
import { heroPose } from "../src/entities/animation";
import { moFeng, hinako, okami, vaelan } from "../src/entities/character";
import { technique } from "../src/data/wanderer";
import { tiers } from "../src/data/difficulty";
import { poolFor, choices } from "../src/systems/upgrades";
import { settle, known } from "../src/systems/progress";
import { fresh, parse } from "../src/storage/save";
import {
  expanded,
  composition,
  preview,
  tooltip,
  effective,
  detail,
} from "../src/ui/telemetry";
import { readdirSync } from "node:fs";
const start = (hero = moFeng) => new Run(undefined, false, hero, tiers[1]);
function spawn(g, x = 80, y = 0) {
  const e = g.director.spawn(g, 0, false, 0, 80);
  Object.assign(e, { x, y, hp: 1e6, max: 1e6 });
  g.grid.build(g.mobs);
  g.s.crit = 0;
  return e;
}
function advance(g, n, dt = 1 / 60) {
  g.mo.cd.fill(100);
  for (let f = 0; f < n; f++) {
    g.time += dt;
    g.mo.step(g, dt);
  }
}
it("reflete o Terreno Vulcânico, a assimilação e a saída do domínio", () => {
  const g = start(vaelan);
  g.l[3] = 1;
  g.arc.count = 2;
  g.refresh();
  const before = rows(g);
  expect(before.Carga).toBe("110%");
  g.arc.cast(g, 3, spawn(g));
  expect(rows(g)).toMatchObject({
    Dano: "130%",
    Resistência: "10%",
    Frequência: "1,1×",
  });
  expect(composition(g, "Dano")).toContain("Talentos e domínio · 130%");
  expect(preview(g, 6)).toContain("130% → 142%");
  g.arc.clear();
  g.refresh();
  expect(rows(g)).toEqual(before);
});
it("remove Foxen Spirit sem perder o bônus de Spirit Conduit", () => {
  const g = start(okami);
  g.l[1] = 1;
  g.refresh();
  const before = rows(g);
  g.form = 0.001;
  g.refresh();
  expect(rows(g).Dano).toBe("115%");
  expect(composition(g, "Frequência")).toContain("Ultimate");
  g.step(1 / 60);
  expect(rows(g)).toEqual(before);
});
it("mantém os dados e tempos finitos para todo o elenco", () => {
  for (const hero of [hinako, okami, vaelan, moFeng]) {
    const g = start(hero);
    for (let i = 0; i < hero.recipes.length; i++) {
      g.l[i] = 8;
      for (const ev of [false, true]) {
        g.evolved[i] = ev;
        const p = detail(g, i);
        for (const n of [p.cd, p.count, p.remaining, p.damage])
          expect(Number.isFinite(n), hero.id + " " + i + " " + n).toBe(true);
        expect(tooltip(g, i)).not.toMatch(/undefined|NaN/);
      }
    }
  }
});
const rows = (g) => Object.fromEntries(effective(g).map(([k, v]) => [k, v]));
it("distingue os quatro espaços e compartilha só as passivas", () => {
  const g = start();
  expect(known(fresh(), 3)).toBe(true);
  expect(poolFor(g.l, moFeng)).toEqual([
    0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 17, 18, 19, 20,
  ]);
  expect(poolFor(g.l, moFeng, new Set([0, 17]))).not.toContain(17);
  for (const h of [hinako, vaelan, okami])
    expect(poolFor(start(h).l, h).every((i) => i < 14)).toBe(true);
  g.l.fill(8, 0, 4);
  g.l.fill(5, 17, 21);
  g.l[6] = g.l[7] = 5;
  expect(choices(g.l, Math.random, moFeng)).toEqual([14, 15, 16]);
  for (let i = 0; i < 4; i++) {
    g.chest();
    expect(g.evolved[i]).toBe(true);
    g.next();
  }
  expect(g.evolved.length).toBe(4);
});
it("possui oito patamares por arte, evolução e adições de potência integral", () => {
  for (let i = 0; i < 4; i++) {
    const list = Array.from({ length: 8 }, (_, n) => technique(i, n + 1));
    expect(new Set(list.map((p) => JSON.stringify(p))).size).toBe(8);
    const ev = technique(i, 8, true);
    expect(ev.damage).toBeGreaterThan(list[7].damage);
    expect(technique(i, 8, true, 2)).toEqual({
      ...ev,
      count: ev.count + (i === 2 ? 0 : 2),
    });
  }
});
it("antecipa o corte em movimento, atinge apenas o cone e reserva Disciplina uma vez", () => {
  const g = start(),
    m = g.mo,
    t = spawn(g),
    back = spawn(g, -80);
  g.moving = true;
  expect(heroPose(g).key).toBe("mo-walk");
  m.cast(g, 0, t);
  advance(g, 6);
  expect(heroPose(g).key).toBe("mo-attack");
  expect(t.hp).toBe(t.max);
  advance(g, 3);
  expect(t.max - t.hp).toBe(Math.round(28 * 1.05));
  expect(back.hp).toBe(back.max);
  expect(m.bursts.map((b) => b.name)).toEqual(["slash", "hit0"]);
  expect(m.ready).toBe(true);
  g.l[1] = g.l[3] = 1;
  m.cast(g, 1, t);
  m.cast(g, 3, t);
  expect(m.jobs[0].damage).toBeCloseTo(12 * 1.05 * 1.15);
  expect(m.jobs[1].damage).toBeCloseTo(22 * 1.05);
  expect(m.ready).toBe(false);
  expect(m.lock).toBeGreaterThan(2.9);
  expect(heroPose(g, 500).key).toBe("mo-death");
});
it("amplia aquisição sem ampliar o cone e calcula Memória sobre a carga da baixa", () => {
  const g = start(),
    t = spawn(g, 410);
  expect(g.nearest(g)).toBe(t);
  expect(g.mo.cast(g, 0, t)).toBe(false);
  g.hit(t, 2e6, 0);
  const normal = g.res;
  g.hit(spawn(g, 170), 2e6, 0);
  expect(g.res - normal).toBeCloseTo(normal * 1.25);
  g.time = 60;
  const distant = spawn(g, 590);
  expect(g.nearest(g)).toBe(distant);
});
for (const rate of [30, 60, 120])
  it("mantém dez pulsos sem duplicar o Sopro a " + rate + " Hz", () => {
    const g = start(),
      t = spawn(g),
      m = g.mo;
    g.s.mult = 3;
    g.l[2] = 1;
    m.cast(g, 2, t);
    advance(g, rate, 1 / rate);
    expect(heroPose(g).key).toBe("mo-channel");
    advance(g, rate, 1 / rate);
    expect(m.pulses).toBe(10);
    expect(t.max - t.hp).toBe(10 * Math.round(9 * 1.05));
    expect(m.channel).toBeNull();
    expect(m.bursts.length).toBe(0);
  });
it("redireciona mísseis suavemente, expira e reaproveita objetos", () => {
  const g = start(),
    m = g.mo,
    t = spawn(g, 320);
  g.l[1] = 1;
  m.cast(g, 1, t);
  expect(heroPose(g).key).toBe("mo-casting");
  advance(g, 10);
  expect(m.bolts.length).toBe(3);
  const b = m.bolts[1],
    a = b.a;
  t.hp = 0;
  const next = spawn(g, 60, 180);
  advance(g, 1);
  expect(b.target).toBe(next);
  expect(b.a).toBeGreaterThan(a);
  expect(b.a - a).toBeLessThan(0.13);
  next.hp = 0;
  advance(g, 220);
  expect(m.bolts.length).toBe(0);
  expect(m.pool.length).toBe(3);
  m.cast(g, 1, spawn(g, 300));
  advance(g, 10);
  expect(m.bolts).toContain(b);
  m.clear();
  expect([
    ...m.bolts,
    ...m.jobs,
    ...m.pool,
    ...m.recycled,
    ...m.bursts,
  ]).toEqual([]);
});
it("dardo muda de segmento no alvo e não ricocheteia de volta", () => {
  const g = start(),
    m = g.mo,
    t = spawn(g),
    u = spawn(g, 80, 100);
  g.l[3] = 1;
  m.cast(g, 3, t);
  advance(g, 10);
  const b = m.bolts[0];
  expect(b.a).toBeCloseTo(0);
  advance(g, 7);
  expect(b.target).toBe(u);
  expect(b.a).toBeGreaterThan(1);
  advance(g, 35);
  expect([...b.hit]).toEqual([t.id, u.id]);
  expect(b.bounces).toBe(2);
  expect(m.bolts).toHaveLength(0);
});

it("prévia e painel usam os mesmos atributos e removem bônus no fim da forma", () => {
  const g = start();
  expect(g.s).toMatchObject({
    max: 110,
    damage: 1.05,
    speed: 185,
    armor: 1,
    cd: 0.95,
    projectile: 1.25,
  });
  const before = JSON.stringify([g.l, g.s]);
  for (let i = 17; i <= 20; i++) expect(preview(g, i)).toContain("→");
  expect(JSON.stringify([g.l, g.s])).toBe(before);
  g.l.fill(5, 17, 21);
  g.refresh();
  expect(g.s.frequency).toBe(1.25);
  expect(g.s.damage).toBe(1.3);
  expect(g.s.duration).toBe(1.25);
  expect(g.s.projectile).toBe(1.65);
  expect(g.s.reach).toBeCloseTo(131.25);
  expect(g.chargeRate).toBe(1.2);
  expect(g.s.xp).toBe(1.25);
  expect(tooltip(g, 17)).toContain("Lâmina Sem Horizonte");
  g.mo.cd[0] = 0.33;
  expect(detail(g, 0).remaining).toBe(0.33);
  const base = rows(g);
  g.res = 100;
  g.transform();
  expect(heroPose(g).key).toBe("mo-ultimate");
  expect(g.inv).toBe(0.75);
  const t = spawn(g);
  g.mo.cd.fill(100);
  g.awakening = 0.001;
  const roll = vi.spyOn(Math, "random").mockReturnValue(0.7);
  try {
    g.step(1 / 60);
  } finally {
    roll.mockRestore();
  }
  expect(g.form).toBe(12);
  expect(t.max - t.hp).toBeCloseTo(250 * g.s.damage);
  expect(g.s.mult).toBe(1);
  expect(g.s.frequency).toBeCloseTo(1.6);
  expect(rows(g).Dano).toBe("156%");
  expect(rows(g).Movimento).toBe("222");
  g.form = 0.001;
  g.step(1 / 60);
  expect(rows(g)).toEqual(base);
  g.snare = 1;
  g.uses.skip = 0;
  g.revives = 2;
  expect(rows(g)).toMatchObject({
    Movimento: "111",
    Retornos: 2,
    Pular: 0,
    Atualizar: g.uses.reroll,
    Banir: g.uses.ban,
  });
});
it("modos e preferências migram com limites", () => {
  expect(() =>
    parse(JSON.stringify({ version: 6, jade: 0, options: { hudScale: 126 } })),
  ).toThrow("Dados fora dos limites");
  const s = parse(
    JSON.stringify({
      version: 5,
      jade: 10,
      awards: Array(32).fill(1),
      options: { hudScale: 125, hudOpacity: 8 },
      pendingAwards: [31],
    }),
  );
  expect(s.pendingAwards).toEqual([31]);
  expect(s.options).toMatchObject({
    hudScale: 125,
    hudOpacity: 25,
    hudMode: 0,
  });
  for (const hudMode of [0, 1, 2]) {
    const o = { ...s.options, hudMode };
    expect(expanded(o, "play")).toBe(hudMode === 2);
    for (const p of ["level", "book", "skills", "stats", "assimilate", "chest"])
      expect(expanded(o, p)).toBe(hudMode !== 1);
    expect(expanded({ ...o, hudStats: false }, "level")).toBe(false);
  }
});
it("separa as dez categorias e concede seis conquistas sem vazamentos de debug", () => {
  const s = fresh();
  for (const debug of [true, false])
    for (const tier of tiers)
      for (const turbo of [false, true]) {
        const g = new Run(s.bless, debug, moFeng, tier, turbo);
        g.l.fill(1, 17, 21);
        g.l.fill(8, 0, 4);
        g.evolved.fill(true);
        g.forms = 1;
        g.damage[0] = 50;
        g.state = "win";
        settle(s, g);
        if (debug) expect(s).toEqual(fresh());
      }
  expect(s.awards.slice(37, 43)).toEqual(Array(6).fill(1));
  expect(s.moDamage[0]).toBe(500);
  expect(s.moEvos).toEqual([10, 10, 10, 10]);
  expect(Object.keys(s.records)).toHaveLength(10);
  expect(parse(JSON.stringify(s))).toEqual(s);
});
it("valida os PNGs referenciados, alinhamento e transparência", async () => {
  const base = "public/assets/characters/mo_feng/";
  expect(Object.keys(atlas)).toHaveLength(23);
  for (const { file, size, frames } of Object.values(atlas)) {
    const data = await sharp(base + file).metadata();
    expect([data.width, data.height, data.hasAlpha]).toEqual([
      size * frames,
      size,
      true,
    ]);
  }
  const icons = readdirSync(base + "icons");
  expect(icons).toHaveLength(16);
  for (const name of icons) {
    const data = await sharp(base + "icons/" + name).metadata();
    expect([data.width, data.height, data.hasAlpha]).toEqual([256, 256, true]);
  }
});
