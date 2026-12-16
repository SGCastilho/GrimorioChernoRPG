import { it, expect, vi, afterEach } from "vitest";
import { Run } from "../src/core/run";
import { vaelan } from "../src/entities/character";
import { Enemy } from "../src/entities/enemy";
import { chill } from "../src/combat/arcana";
import { spell, milestones } from "../src/data/vaelan";
import { heroPose } from "../src/entities/animation";
afterEach(() => vi.restoreAllMocks());
function setup(i = 0, l = 1, ev = false) {
  const g = new Run(undefined, false, vaelan);
  g.l.fill(0);
  g.l[i] = l;
  g.evolved[i] = ev;
  g.refresh();
  g.s.crit = 0;
  const e = new Enemy(1, 0, 72, 0);
  e.hp = e.max = 100000;
  g.mobs.push(e);
  g.grid.build(g.mobs);
  const a = g.arc;
  function tick(frames) {
    for (let n = 0; n < frames; n++) {
      g.time += 1 / 60;
      a.step(g, 1 / 60);
    }
  }
  return { g, a, e, tick };
}
for (let i = 0; i < 6; i++)
  for (let l = 1; l <= 8; l++)
    it(vaelan.skills[i] + " nível " + l, () => {
      const { g, a, e, tick } = setup(i, l);
      const p = spell(i, l);
      expect(vaelan.describe(i, l)).toContain(String(p.damage));
      expect(p.cd).toBeGreaterThan(0);
      expect(p.radius).toBeGreaterThan(0);
      a.cast(g, i, e);
      expect(a.cd[i]).toBeCloseTo(p.cd);
      tick(18);
      expect(g.damage[i]).toBeGreaterThan(0);
      if (i === 1) expect(e.x).toBeGreaterThan(72);
      if (i === 2) expect(e.slow).toBeCloseTo(p.duration * g.s.duration);
      if (i === 3 || i === 4)
        expect(a.terrain.active[0].r).toBeCloseTo(p.radius * g.s.area);
      if (i === 5) expect(a.marks[0].r).toBe(p.range);
    });
for (let i = 0; i < 6; i++)
  it(vaelan.evo[i] + " e repetição limitada", () => {
    const { g, a, e, tick } = setup(i, 8, true);
    a.forceEcho = true;
    g.form = 15;
    g.refresh();
    a.cast(g, i, e);
    a.cd.fill(100);
    tick(60); // O quinto pilar da segunda sequência surge aos 840 ms.
    expect(a.echoes).toBe(1);
    expect(a.pending.length).toBe(0);
    expect(g.damage[i]).toBeGreaterThan(0);
    if (i === 0)
      expect(a.terrain.active.some((z) => z.kind === "trail")).toBe(true);
    if (i === 1) expect(a.marks.length).toBeGreaterThan(1);
    if (i === 2)
      expect(
        a.terrain.active.filter((z) => z.kind === "frost" && z.mirrored),
      ).toHaveLength(1);
    if (i === 3) expect(a.terrain.active).toHaveLength(1);
    if (i === 4) expect(a.seals.filter((z) => z.mirrored)).toHaveLength(3);
    if (i === 5) expect(a.extraDamage).toBeGreaterThan(0);
    tick(850);
    expect(a.echoes).toBe(1);
    expect(a.terrain.active).toHaveLength(0);
  });
it("perfura dois alvos e queima três vezes sem dano infinito", () => {
  const { a, g, e, tick } = setup();
  g.mobs.push(new Enemy(2, 0, 140, 0), new Enemy(3, 0, 200, 0));
  for (const m of g.mobs) m.hp = 1000;
  g.grid.build(g.mobs);
  a.cast(g, 0, e);
  a.cd.fill(100);
  tick(250);
  expect(g.mobs.map((m) => m.hp)).toEqual(
    [939, 939, 1000] /* 40 de impacto + 3 pulsos de 7. */,
  );
  expect(a.burns.size).toBe(0);
});
it("Frio, janelas de resistência e chefes", () => {
  for (const [kind, elite, n] of [
    [0, false, 3],
    [0, true, 6],
    [8, false, 9],
  ]) {
    const e = new Enemy(1, kind, 0, 0, elite);
    for (let i = 0; i < n - 1; i++) chill(e, 1, 1, 0.25, 2.5);
    expect(e.freeze).toBe(0);
    chill(e, 1, 1, 0.25, 2.5);
    expect(e.freeze > 0).toBe(!e.boss);
    e.freeze = 0;
    chill(e, 1.1, 10, 0.25, 2.5);
    expect(e.freeze).toBe(0);
  }
});
it("terrenos fixos e móveis, renovação, pulso e saída", () => {
  const { a, g, e, tick } = setup(3);
  g.l[4] = 1;
  a.cast(g, 3, e);
  a.cast(g, 3, e);
  a.cast(g, 4, e);
  a.cd.fill(100);
  expect(a.terrain.active).toHaveLength(2);
  expect(g.s.damage).toBeCloseTo(1.3);
  expect(g.s.cd).toBeCloseTo(1 / 1.1);
  const x = a.seals[0].x;
  g.x = 40;
  tick(1);
  expect(a.terrain.active[0].x).toBe(40);
  expect(a.seals[0].x).toBe(x);
  expect(e.sealed).toBeGreaterThan(0);
  expect(e.freeze).toBeGreaterThan(0);
  const d = g.damage[3];
  tick(54);
  expect(g.damage[3]).toBe(d);
  tick(8);
  expect(g.damage[3]).toBeGreaterThan(d);
  tick(420);
  expect(a.domain).toBeUndefined();
  expect(g.s.damage).toBeCloseTo(1.15);
  expect(g.s.cd).toBe(1);
});
it("rasura rompe só guardas comuns e não executa chefes", () => {
  const { g, a, e } = setup(5, 8, true);
  e.guard = 2;
  const boss = new Enemy(2, 10, 110, 0);
  boss.hp = 10000;
  boss.max = 1e6;
  boss.guard = 2;
  const outside = new Enemy(3, 0, 40, 300);
  g.mobs.push(boss, outside);
  g.grid.build(g.mobs);
  a.cast(g, 5, e);
  expect(e.guard).toBe(0);
  expect(boss.guard).toBe(2);
  expect(boss.hp).toBeGreaterThan(0);
  expect(outside.hp).toBe(outside.max);
});
it("ressonância exige dois elementos em três segundos e não empilha", () => {
  const { g, a, e } = setup();
  g.s.damage = 1;
  for (const i of [0, 3, 5, 4]) a.damage(g, e, i, 100);
  expect(e.resonance).toBe(0);
  g.time = 4;
  a.damage(g, e, 1, 100);
  expect(e.resonance).toBe(0);
  g.time = 5;
  a.damage(g, e, 2, 100);
  a.damage(g, e, 0, 100);
  a.damage(g, e, 5, 100);
  expect(a.resonant).toBe(1);
  expect(g.damage[5]).toBe(215);
  expect(e.resonance).toBe(8);
  g.time = 9;
  a.damage(g, e, 5, 100);
  expect(g.damage[5]).toBe(315);
});
it("essências e marcos disputam a fila com nível e baú", () => {
  const { g, a, e } = setup();
  e.elite = true;
  a.drop(g, e);
  expect(g.drops[0].value).toBe(3);
  g.xp.add(g.xp.next);
  g.res = 71;
  g.chest();
  a.absorb(g, 80);
  expect(g.state).toBe("chest");
  g.next();
  const time = g.time;
  for (let i = 0; i < 5; i++) {
    expect(a.next).toBe(milestones[i]);
    expect(g.state).toBe("assimilate");
    expect(new Set(a.choices).size).toBe(3);
    g.step(1);
    expect(g.time).toBe(time);
    expect(a.learn(g, -1)).toBe(false);
    expect(a.learn(g, 0)).toBe(true);
    expect(a.count).toBe(i + 1);
  }
  expect(g.state).toBe("level");
  expect(g.res).toBe(71);
  expect(a.charge).toBe(1.25);
  expect(a.learn(g, 0)).toBe(false);
  g.choose(0);
  expect(g.state).toBe("play");
  a.drop(g, e);
  expect(g.drops).toHaveLength(1);
});
it("os seis conhecimentos modificam apenas os efeitos associados", () => {
  const { g, a, e } = setup();
  g.l.fill(1, 0, 6);
  a.stacks.fill(1);
  g.refresh();
  g.s.crit = 0;
  expect(g.s.damage).toBeCloseTo(1.18);
  a.damage(g, e, 0, 100);
  a.damage(g, e, 5, 100);
  expect(g.damage[0]).toBe(124);
  expect(g.damage[5]).toBe(124);
  a.cast(g, 1, e);
  expect(a.marks[0].r).toBeCloseTo(74 * 1.2 * 1.05);
  a.cast(g, 2, e);
  expect(e.chill).toBeCloseTo(0.25 * 1.05);
  a.cast(g, 4, e);
  expect(a.seals[0].duration).toBeCloseTo(4 * 1.15 * 1.05);
});
it("vitória prevalece sobre coletas e decisões pendentes", () => {
  const { g, a } = setup();
  g.drop(g, 1);
  g.xp.add(g.xp.next);
  a.absorb(g, 8);
  g.state = "win";
  g.collect(1 / 60);
  g.next();
  expect(g.state).toBe("win");
  expect(g.drops).toHaveLength(1);
  expect(a.choices).toHaveLength(0);
});
it("selos sobrepostos respeitam o limite e o intervalo de dano por alvo", () => {
  const { g, a, e } = setup(4);
  for (let n = 0; n < 8; n++) a.cast(g, 4, e);
  expect(a.seals).toHaveLength(4);
  const hit = vi.spyOn(g, "hit");
  a.terrain.step(1 / 60, (z) => a.pulse(g, z));
  expect(hit).toHaveBeenCalledTimes(1);
  expect(e.vulnerability).toBeCloseTo(0.1);
  a.clear();
  expect(a.terrain.active).toHaveLength(0);
});
it("Caligromancia aplica ruptura única, expira e recarrega", () => {
  const { g, a, e } = setup();
  a.count = 5;
  g.god = true;
  a.cd.fill(80);
  g.res = 0;
  g.transform();
  expect(g.forms).toBe(0);
  g.grant(16);
  expect(g.res).toBe(50);
  g.grant(16);
  g.transform();
  expect(g.inv).toBe(0.75);
  expect(heroPose(g).key).toBe("sage-ultimate");
  g.transform();
  const pushes = vi.spyOn(g, "push");
  for (let i = 0; i < 37; i++) g.step(1 / 60);
  expect(g.form).toBeGreaterThan(14);
  expect(g.damage[6]).toBeGreaterThanOrEqual(300);
  expect(g.s.damage).toBeCloseTo(1.45);
  expect(g.s.area).toBeCloseTo(1.55);
  expect(g.s.cd).toBe(0.8);
  expect(pushes.mock.calls.filter(([target]) => target === e)).toHaveLength(1);
  expect(a.count).toBe(5);
  g.form = 0.01;
  g.step(0.02);
  expect(g.s.damage).toBeCloseTo(1.15);
  expect(g.s.cd).toBe(1);
  g.res = 100;
  g.transform();
  expect(g.forms).toBe(2);
});
it.each([
  [0, 6],
  [1, 5],
  [5, 3],
])("repete a sequência evoluída completa %i", (i, n) => {
  const { g, a, e } = setup(i, 8, true);
  g.b[15] = 2;
  g.form = 15;
  g.refresh();
  a.forceEcho = true;
  const execute = vi.spyOn(a, "execute");
  a.cast(g, i, e);
  for (const job of a.pending) a.execute(g, job);
  const jobs = execute.mock.calls.map(([, job]) => job);
  expect(jobs.filter((j) => j.extra)).toHaveLength(n);
  expect(jobs.filter((j) => !j.extra)).toHaveLength(n);
  expect(a.echoes).toBe(1);
});
it("repete cada pulso e erupção com metade do dano até a expiração", () => {
  const { g, a, e } = setup(3, 8, true);
  g.form = 15;
  a.forceEcho = true;
  a.cast(g, 3, e);
  const hit = vi.spyOn(g, "hit").mockImplementation(() => {});
  const terrain = a.terrain;
  expect(terrain.active).toHaveLength(1);
  for (let j = 0; j < 2; j++) {
    hit.mockClear();
    a.pulse(g, terrain.active[0]);
    expect(hit).toHaveBeenCalledTimes(4);
    for (const i of [0, 2])
      expect(hit.mock.calls[i + 1][1]).toBeCloseTo(hit.mock.calls[i][1] / 2);
  }
  terrain.step(20, (z) => a.pulse(g, z));
  expect(terrain.active).toHaveLength(0);
});
