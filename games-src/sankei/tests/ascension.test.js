import { it, expect, vi } from "vitest";
import { Run } from "../src/core/run";
import { tiers } from "../src/data/difficulty";
import {
  roster,
  hinako,
  moFeng,
  vaelan,
  okami,
} from "../src/entities/character";
import { stage } from "../src/data/spirits";
import { catalog, achievements } from "../src/data/meta";
import { settle } from "../src/systems/progress";
import { fresh, parse } from "../src/storage/save";
import {
  categories,
  draw,
  profile,
  rules,
  weighted,
} from "../src/systems/ascension";
import { detail, tooltip, projection } from "../src/ui/telemetry";
import { poolFor } from "../src/systems/upgrades";
function full(h = moFeng, shop = false, t = 1, turbo = false, debug = false) {
  const g = new Run(
    shop ? catalog.map((b) => b.max) : undefined,
    debug,
    h,
    tiers[t],
    turbo,
  );
  g.l.fill(8, 0, h.recipes.length);
  const items = new Set(h.recipes);
  for (let i = 6; items.size < 6; i++) items.add(i);
  for (const i of items) g.l[i] = 5;
  g.refresh();
  return g;
}
function next(g, n = 1) {
  while (n-- > 0) g.xp.add(g.xp.next - g.xp.current);
  g.next();
}
function add(g, id, n = 1) {
  while (n-- > 0) {
    const c = g.asc.pool(g).find((x) => x.id === id);
    if (!c) throw Error(id + " indisponível");
    g.asc.add(g, c, false);
  }
}
function target(g, x = 70) {
  const e = g.director.spawn(g, 0, false, 0, x);
  Object.assign(e, { x, y: 0, hp: 1e7, max: 1e7 });
  g.grid.build(g.mobs);
  return e;
}
for (const hero of roster) {
  it(hero.name + " aguarda a última melhoria e mantém baús pendentes", () => {
    const g = full(hero);
    g.l[0] = 7;
    next(g);
    expect(g.asc.unlocked).toBe(false);
    expect(g.picks).toContain(0);
    g.choose(g.picks.indexOf(0));
    expect(g.asc.unlocked).toBe(false);
    expect(g.evolved.every((v) => !v)).toBe(true);
    next(g);
    expect(g.asc.pending).toBe(true);
    expect(g.skip()).toBe(false);
    expect(g.reroll()).toBe(false);
    expect(g.ban(0)).toBe(false);
    expect(g.asc.select(g, 4)).toBe(false);
    g.choose(1);
    expect(g.asc.offers.length).toBe(3);
    expect(new Set(g.picks).size).toBe(3);
    g.choose(0);
    expect(g.asc.total).toBe(1);
    expect(g.xp.queue).toBe(0);
    add(g, "0/power", 5);
    const damage = profile(g, 0).damage;
    g.chest();
    expect(g.evolved[0]).toBe(true);
    expect(g.asc.count(0, "power")).toBeGreaterThanOrEqual(5);
    const ref = full(hero);
    ref.evolved[0] = true;
    expect(profile(g, 0).damage).toBeCloseTo(
      profile(ref, 0).damage * (1 + 0.05 * g.asc.count(0, "power")),
    );
    expect(damage).toBeGreaterThan(0);
    expect(g.l[0]).toBe(8);
    expect(tooltip(g, 0)).toContain(hero.evo[0]);
    g.next();
    next(g);
    expect(g.asc.mode).toBe("manual");
  });
  it(hero.name + " define uma melhoria funcional para cada ID", () => {
    const g = full(hero);
    for (const [i, id] of hero.ids.entries()) {
      if (!id) continue;
      g.l[i] = i < 6 ? 8 : 5;
      const keys = categories(g, i);
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) expect(rules[key]).toBeDefined();
    }
    g.refresh();
    for (const ev of [false, true]) {
      g.evolved.fill(ev);
      for (const c of g.asc.pool(g)) {
        const s = projection(g, c);
        expect(s, c.id).not.toMatch(/NaN|undefined|Infinity/);
        const [a, b] = s.split(" → ");
        expect(a, c.id).not.toBe(b);
      }
    }
  });
  it(hero.name + " agrega 10 a 1000 melhorias em Lua de Sangue e Turbo", () => {
    const g = full(hero, true, 4, true);
    g.god = true;
    g.evolved.fill(true);
    g.emit = vi.fn();
    next(g);
    g.choose(2);
    for (const n of [10, 25, 50, 100, 250, 500, 1000]) {
      next(g, n - g.asc.auto);
      expect(g.state).toBe("play");
      expect(g.asc.auto).toBe(n);
      expect(g.xp.queue).toBe(0);
      expect(g.asc.mods.size).toBeLessThanOrEqual(hero.recipes.length + 6);
      expect(
        [...g.asc.mods.keys()].reduce((v, i) => v + g.asc.ranks(i), 0),
      ).toBe(n);
      for (const i of hero.recipes.keys()) {
        const d = detail(g, i);
        expect(d.damage).toBeGreaterThan(0);
        expect(d.cd).toBeGreaterThan(0);
        expect(tooltip(g, i)).not.toMatch(/NaN|Infinity|undefined/);
      }
      expect(Object.values(g.s).every(Number.isFinite)).toBe(true);
    }
    expect(
      g.emit.mock.calls.filter(([s]) => s === "ascAuto" || s === "ascRare"),
    ).toHaveLength(8);
    const revives = g.revives;
    g.res = 100;
    g.transform();
    if (g.arc) g.arc.forceEcho = true;
    for (let n = 0; n < 36; n++) target(g, 60 + n * 5);
    for (let n = 0; n < 160; n++) g.step(1 / 60);
    expect(g.form).toBeGreaterThan(0);
    expect(g.revives).toBe(revives);
    expect(g.inv).toBeLessThanOrEqual(0);
    expect(g.damage.every(Number.isFinite)).toBe(true);
    expect(g.damage.some((n) => n > 0)).toBe(true);
    const projectiles = g.mo?.bolts ?? g.arc?.bolts ?? g.shots.list;
    for (const b of projectiles)
      expect([b.life, b.x, b.y].every(Number.isFinite)).toBe(true);
    expect(projectiles.length).toBeLessThanOrEqual(
      g.arc ? 96 : g.mo ? 192 : 601,
    );
  });
}
it("respeita espaços ainda abertos, banimentos comuns e quatro artes", () => {
  const g = full();
  g.l[6] = g.l[3] = 0;
  g.banned.add(3);
  g.banned.add(6);
  expect(poolFor(g.l, g.hero, g.banned)).toContain(8);
  next(g);
  expect(g.asc.unlocked).toBe(false);
  for (let i = 6; i < 14; i++) if (!g.l[i]) g.banned.add(i);
  g.choose(g.picks.findIndex((i) => i >= 14));
  if (!g.asc.pending) next(g);
  expect(g.asc.pending).toBe(true);
  expect(g.asc.pool(g).some((c) => [3, 4, 5, 6].includes(c.i))).toBe(false);
});
it("Eternidade respeita oferendas, trocas não consomem nem criam níveis", () => {
  const g = full();
  g.hp = 1;
  next(g, 3);
  g.choose(0);
  expect(g.picks).toEqual([14, 15, 16]);
  expect(g.asc.select(g, 1)).toBe(false);
  g.choose(0);
  g.choose(1);
  g.choose(2);
  expect([g.hp, g.jade, g.res]).toEqual([36, 15, 40 * g.chargeRate]);
  const level = g.xp.level;
  for (const i of [0, 1, 2, 0, 2]) expect(g.asc.select(g, i)).toBe(true);
  expect(g.xp.level).toBe(level);
  expect(g.asc.total).toBe(0);
  next(g, 6);
  expect(g.asc.auto).toBe(6);
  expect(g.asc.notice.n).toBe(6);
  expect(g.asc.select(g, 0)).toBe(true);
  next(g);
  expect(g.asc.picking).toBe(false);
  g.choose(1);
  expect(g.asc.auto).toBe(6);
  expect(g.jade).toBe(30);
});
it("atualiza, bane apenas o par escolhido e pula sem prêmio duplo", () => {
  const g = full();
  next(g, 2);
  g.choose(1);
  const a = g.asc,
    first = a.offers;
  const ids = first.map((c) => c.id);
  expect(g.reroll()).toBe(true);
  expect(g.uses.reroll).toBe(1);
  expect(a.offers.every((c) => !ids.includes(c.id))).toBe(true);
  const c = a.offers[0],
    l = g.l[c.i];
  expect(g.ban(0)).toBe(true);
  expect(g.l[c.i]).toBe(l);
  expect(g.banned.size).toBe(0);
  expect(a.pool(g).some((x) => x.id === c.id)).toBe(false);
  expect(g.uses.ban).toBe(0);
  g.hp = 40;
  g.skip();
  expect(g.hp).toBe(51);
  expect(g.xp.current).toBeCloseTo(g.xp.next * 0.25);
  expect(a.total).toBe(0);
  g.choose(0);
  a.select(g, 2);
  next(g, 80);
  expect(a.count(c.i, c.key)).toBe(0);
  expect(a.total).toBe(81);
});
it("sorteio com pesos e alternativas distintas ao esgotar o catálogo", () => {
  const g = full();
  const options = g.asc
    .pool(g)
    .filter((x) => ["0/power", "0/multi", "3/bounce"].includes(x.id));
  expect(options.map((x) => rules[x.key].weight)).toEqual([10, 1, 4]);
  expect(weighted(options, () => 0.7).key).toBe("multi");
  expect(draw(options).length).toBe(3);
  for (const c of g.asc.pool(g)) if (c.id !== "0/power") g.asc.banned.add(c.id);
  next(g);
  g.choose(1);
  expect(g.asc.offers.length).toBe(1);
  expect(g.reroll()).toBe(false);
  expect(g.ban(0)).toBe(false);
  g.choose(0);
  g.asc.banned.add("0/power");
  g.asc.select(g, 2);
  next(g);
  expect(g.picks).toEqual([14, 15, 16]);
  expect(g.xp.queue).toBe(1);
});

it("vaelan respeita a prioridade de assimilação, repete todas as lanças e renova um domínio", () => {
  const g = full(vaelan, true);
  next(g);
  g.choose(2);
  const n = g.asc.total;
  g.chest();
  g.xp.add(g.xp.next);
  g.arc.essence = g.arc.next;
  expect(g.state).toBe("chest");
  expect(g.asc.total).toBe(n);
  g.next();
  expect(g.state).toBe("assimilate");
  expect(g.asc.total).toBe(n);
  g.arc.learn(g, 0);
  expect(g.asc.total).toBe(n + 1);
  expect(g.state).toBe("play");
  expect(g.arc.count).toBe(1);
  g.evolved.fill(true);
  g.arc.forceEcho = true;
  g.form = 12;
  g.refresh();
  while (g.asc.pool(g).some((x) => x.id === "0/multi")) add(g, "0/multi");
  const e = target(g);
  g.arc.cast(g, 0, e);
  expect(detail(g, 0).count).toBe(9);
  expect(g.arc.pending.length + g.arc.bolts.length).toBe(18);
  for (const job of g.arc.pending)
    expect(Number.isFinite(job.angle)).toBe(true);
  g.arc.cast(g, 3, e);
  const dmg = g.s.damage;
  g.arc.cast(g, 3, e);
  expect(g.arc.terrain.active.filter((z) => z.kind === "lava")).toHaveLength(1);
  expect(g.s.damage).toBeCloseTo(dmg);
});
it("mantém a manifestação rosa, perfuração e meteoros de Okami", () => {
  const g = full(okami, true);
  const tone = stage(g.l[0], false);
  add(g, "0/pierce", 2);
  add(g, "4/multi", 3);
  expect(stage(g.l[0], false)).toBe(tone);
  expect(profile(g, 0).pierce).toBe(3);
  target(g);
  g.evolved[4] = true;
  g.spirits.cast(g, 4);
  expect(g.spirits.pending.length).toBe(17);
  expect(g.spirits.pending.every((b) => b.d === g.spirits.pending[0].d)).toBe(
    true,
  );
});
it("separa dano por arte e limita ricochetes, área e frequência", () => {
  const g = full();
  const damage = detail(g, 0).damage;
  add(g, "0/power", 5);
  add(g, "3/bounce", 5);
  expect(detail(g, 0).damage).toBeCloseTo(damage * 1.25);
  expect(detail(g, 1).damage).toBeCloseTo(detail(full(), 1).damage);
  expect(profile(g, 3).bounces).toBe(11);
  expect(g.asc.pool(g).some((c) => c.id === "3/bounce")).toBe(false);
  add(g, "2/duration", 10);
  add(g, "2/area", 15);
  expect(g.asc.pool(g).some((c) => c.id === "2/area")).toBe(false);
  expect(profile(g, 2).angle).toBeGreaterThan(profile(full(), 2).angle);
  expect(detail(g, 2).cd).toBeGreaterThanOrEqual(
    profile(g, 2).duration * g.s.duration + 0.34,
  );
  expect(g.asc.pool(g).some((c) => c.id === "2/rate")).toBe(false);
});
it("acumula os equipamentos sem reaplicar bônus nem gerar retornos", () => {
  const g = full(),
    orig = { ...g.s };
  for (const i of [6, 7, 17, 18, 19, 20])
    for (const key of categories(g, i)) add(g, i + "/" + key);
  expect(g.s.damage).toBeCloseTo(orig.damage + 0.06);
  expect(g.s.cd).toBeLessThan(orig.cd);
  expect(g.s.reach).toBeCloseTo(orig.reach * 1.02);
  expect(g.s.projectile).toBeCloseTo(orig.projectile + 0.03);
  expect(g.s.charge).toBeCloseTo(orig.charge + 0.02);
  const expected = { ...g.s };
  g.refresh();
  g.refresh();
  expect(g.s).toEqual(expected);
  expect(g.revives).toBe(0);
});
it("migra o perfil 6, preserva pendências e separa totais de bônus temporários", () => {
  const s = parse(
    JSON.stringify({
      ...fresh(),
      version: 6,
      awards: Array(43).fill(1),
      pendingAwards: [42],
      jade: 67,
      unlocked: [0, 1, 0, 0],
      bless: catalog.map((c) => c.max),
    }),
  );
  expect(s.version).toBe(8);
  expect(s.pendingAwards).toEqual([42]);
  expect(s.options.ascNotices).toBe(true);
  expect(s.awards.slice(43)).toEqual(Array(14).fill(0));
  const old = structuredClone(s);
  for (const debug of [true, false]) {
    const g = full(moFeng, true, 4, true, debug);
    next(g, 25);
    g.choose(2);
    add(g, "1/power", 92);
    expect(g.asc.level(g, 1)).toBeGreaterThanOrEqual(100);
    g.state = "win";
    settle(s, g);
    settle(s, g);
    if (debug) expect(s).toEqual(old);
  }
  expect(s.awards.slice(43, 49)).toEqual(Array(6).fill(1));
  expect(s.awards.slice(49)).toEqual(Array(8).fill(0));
  expect(s.totalAscensions).toBe(117);
  expect(s.highestItem).toBeGreaterThanOrEqual(100);
  expect(s.bestAscensions).toBe(117);
  expect(Object.values(s.records)[0]).toMatchObject({
    ascendedRuns: 1,
    bestAscensions: 117,
    scoreWithAscension: 1,
  });
  expect(s.bless).toEqual(old.bless);
  expect(parse(JSON.stringify(s))).toEqual(s);
  expect(achievements).toHaveLength(57);
  const freshRun = new Run(s.bless, false, moFeng);
  expect(freshRun.asc.unlocked).toBe(false);
  expect(freshRun.asc.total).toBe(0);
  expect(freshRun.asc.banned.size).toBe(0);
});
for (const tier of tiers)
  for (const turbo of [false, true])
    it(
      tier.name +
        " · " +
        (turbo ? "Turbo" : "Normal") +
        " sem ativação antecipada",
      () => {
        const g = full(hinako, false, tier.id, turbo);
        next(g);
        expect(g.asc.pending).toBe(true);
        g.choose(2);
        expect(g.asc.total).toBe(1);
        expect(g.state).toBe("play");
      },
    );
