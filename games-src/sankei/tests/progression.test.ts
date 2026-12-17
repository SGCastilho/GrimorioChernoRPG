import { expect, it, vi, afterEach } from "vitest";
import { Run } from "../src/core/run";
import { recordKey, tiers } from "../src/data/difficulty";
import { catalog, achievements } from "../src/data/meta";
import { fresh, parse } from "../src/storage/save";
import { buy, refund, settle, defeatRate } from "../src/systems/progress";
import { roster, vaelan, okami, hinako } from "../src/entities/character";
import { max } from "../src/data/skills";
afterEach(() => vi.restoreAllMocks());
const full = catalog.map((c) => c.max);
const copy = (x: unknown) => parse(JSON.stringify(x));
it.each([1, 2, 3, 4, 5])("migra perfil %i", (version) => {
  const s = fresh();
  s.jade = 328;
  s.unlocked[1] = 1;
  s.bless = [5, 2, 1, 0, 3, 2, 1, 4];
  s.awards[14] = 1;
  s.options.master = 21;
  const result = copy({ ...s, version });
  expect(result.version).toBe(8);
  expect(result.bless).toEqual([...s.bless, ...Array(14).fill(0)]);
  expect(result.pendingAwards).toEqual([]);
  expect(result.jade).toBe(s.jade);
  expect(result.options).toEqual(s.options);
  expect(result.unlocked).toEqual(s.unlocked);
  expect(copy(result)).toEqual(result);
});
it("limita campos novos ao esquema 5", () => {
  const s = fresh();
  s.awards[31] = 1;
  s.bless[15] = 2;
  expect(copy({ ...s, version: 4 }).bless[15]).toBe(0);
  expect(copy({ ...s, version: 4 }).awards[31]).toBe(0);
  expect(() => copy({ ...s, bless: [0.5] })).toThrow();
});
it("valida o catálogo, limite de compras e reembolso integral", () => {
  const s = fresh();
  expect(catalog).toHaveLength(22);
  expect(achievements).toHaveLength(57);
  expect(buy(s, 0)).toBe(false);
  s.jade = 8025;
  expect(buy(s, -1)).toBe(false);
  for (const [i, c] of catalog.entries()) {
    for (let j = 0; j < c.max; j++) expect(buy(s, i)).toBe(true);
    expect(buy(s, i)).toBe(false);
    const invalid = s.bless.slice();
    invalid[i]++;
    expect(() => copy({ ...s, bless: invalid })).toThrow();
  }
  expect(s.jade).toBe(0);
  expect(s.bless.reduce((x, y) => x + y)).toBe(104);
  const saved = copy(s);
  refund(saved);
  refund(saved);
  expect(saved.jade).toBe(8025);
  expect(() => copy({ ...s, bless: [-1] })).toThrow();
});
function level() {
  const g = new Run();
  g.xp.add(g.xp.next);
  g.next();
  return g;
}
it.each([0, 1, 2, 3])("Atualizar com %i cartas alternativas", (n) => {
  const g = level();
  g.l = g.l.map((_, i) => (i < 3 + n ? 1 : max(i)));
  g.picks = [0, 1, 2];
  expect(g.reroll()).toBe(n > 0);
  expect(g.uses.reroll).toBe(n ? 1 : 2);
  expect(g.xp.queue).toBe(1);
  expect(g.picks.filter((i) => i > 2)).toHaveLength(n);
  expect(new Set(g.picks).size).toBe(3);
});
it("Banir mantém níveis, afasta a carta de baús e distingue receitas já garantidas", () => {
  const g = level(),
    p = g.hero.recipes[0];
  g.picks = [0, p, 1];
  expect(g.lostEvolution(0)).toBe(g.hero.evo[0]);
  expect(g.lostEvolution(1)).toBe(g.hero.evo[0]);
  g.l[p] = 1;
  expect(g.lostEvolution(1)).toBe("");
  expect(g.ban(1)).toBe(true);
  expect(g.picks[0]).toBe(0);
  expect(g.picks[2]).toBe(1);
  expect(g.grant(p)).toBe(false);
  expect(g.l[p]).toBe(1);
  expect(g.ban(0)).toBe(false);
  expect(g.xp.queue).toBe(1);
  g.l[0] = 8;
  g.chest();
  expect(g.evolved[0]).toBe(true);
  for (let i = 0; i < 50; i++) {
    g.chest();
    expect(g.reward).not.toBe(p);
  }
  expect(g.l[p]).toBe(1);
});
it("não prende a jornada quando só existem oferendas", () => {
  const g = level();
  g.l = g.l.map((_, i) => max(i));
  g.next();
  expect(g.asc.pending).toBe(true);
  g.choose(0);
  expect(g.picks).toEqual([14, 15, 16]);
  expect(g.ban(0)).toBe(false);
  expect(g.uses.ban).toBe(1);
  g.choose(1);
  expect(g.jade).toBe(15);
});
it("Pular preserva excedente e fila, sem bônus de XP", () => {
  const g = level();
  vi.spyOn(g.xp, "next", "get").mockReturnValue(200);
  g.s.xp = 2;
  g.xp.current = 170;
  g.hp = 0.95 * g.s.max;
  expect(g.skip()).toBe(true);
  expect(g.xp.current).toBe(20);
  expect(g.xp.queue).toBe(1);
  expect(g.hp).toBe(g.s.max);
  expect(g.skip()).toBe(false);
  g.choose(0);
  expect(g.state).toBe("play");
  expect(g.reroll()).toBe(false);
  expect(g.ban(0)).toBe(false);
});
it.each(roster)("bênçãos e sobrevivência de $name", (hero) => {
  const b = full.slice(),
    g = new Run(b, false, hero);
  b.fill(0);
  g.refresh();
  expect(g.uses).toEqual({ reroll: 7, skip: 6, ban: 6 });
  expect(g.s.critPower).toBe(2.25);
  expect(g.s.prosperity).toBe(50);
  expect(g.s.regen).toBe(0.5);
  expect(g.s.projectile).toBeCloseTo(
    hero === okami || g.storm ? 1.4 : g.mo ? 1.5 : 1.25,
  );
  expect(g.shield).toBe(25);
  g.hurt(10);
  expect(g.shield).toBe(hero === vaelan ? 23 : g.mo || g.storm ? 22 : 21);
  expect(g.hp).toBe(g.s.max);
  g.form = 5;
  g.snare = 3;
  for (let n = 1; n >= 0; n--) {
    g.inv = 0;
    g.hurt(9999);
    expect(g.state).toBe("revive");
    expect(g.revives).toBe(n + 1);
    expect(g.revive()).toBe(true);
    expect(g.revive()).toBe(false);
    g.refresh();
    g.hurt(9999);
    expect(g.revives).toBe(n);
    expect(g.hp).toBe(g.s.max / 2);
    expect(g.inv).toBe(3);
    expect(g.snare).toBe(0);
    expect(g.form).toBe(5);
    expect(g.shield).toBe(0);
  }
  g.inv = 0;
  g.hurt(9999);
  g.step(1 / 60);
  expect(g.state).toBe("loss");
});
it("Canalização e Vínculo Carbonizado são aplicados uma vez", () => {
  const g = new Run(full, false, vaelan);
  g.arc!.count = 5;
  g.grant(16);
  expect(g.res).toBe(62.5);
  g.grant(16);
  expect(g.res).toBe(100);
});
it.each([0, 1, 2])(
  "Multiplicidade %i preserva a salva de cada personagem",
  (n) => {
    const b = fresh().bless;
    b[15] = n;
    for (const i of [0, 1, 3]) {
      const launch = (levels: number[]) => {
        const g = new Run(levels, false, hinako);
        g.l.fill(0);
        g.l[i] = 8;
        g.evolved[i] = true;
        g.director.spawn(g, 0, false, 0, 120);
        g.skills.step(g, 1 / 60);
        return i === 1 ? g.skills.orbs : g.shots.list;
      };
      const shots = launch(b);
      expect(shots.length).toBe(launch(fresh().bless).length + n);
      expect(shots.every((p) => Number.isFinite(p.x + p.y))).toBe(true);
    }
    for (const i of [0, 4]) {
      const launch = (levels: number[]) => {
        const g = new Run(levels, false, okami);
        g.l[i] = 8;
        g.evolved[i] = true;
        g.director.spawn(g, 0, false, 0, 120);
        g.spirits.cast(g, i);
        return g.spirits.pending;
      };
      const pending = launch(b);
      expect(pending.length).toBe(launch(fresh().bless).length + n);
      expect(
        pending.every((x) => x.d === pending[0].d && Number.isFinite(x.a)),
      ).toBe(true);
    }
    for (const echo of [true, false]) {
      const g = new Run(b, false, vaelan);
      g.l[0] = 8;
      g.evolved[0] = true;
      g.form = 10;
      const a = g.arc!;
      const random = vi
        .spyOn(Math, "random")
        .mockReturnValue(echo ? 0.34 : 0.35);
      a.cast(g, 0, null);
      expect(random).toHaveBeenCalledTimes(1);
      random.mockRestore();
      for (const job of a.pending) a.execute(g, job);
      expect(a.bolts).toHaveLength((4 + n) * (echo ? 2 : 1));
      expect(a.bolts.filter((x: { extra: boolean }) => x.extra)).toHaveLength(
        echo ? 4 + n : 0,
      );
      expect(
        a.bolts.every((x: { angle: number }) => Number.isFinite(x.angle)),
      ).toBe(true);
    }
  },
);
it.each([false, true])(
  "relógios, ocorrências únicas e sobrevivência · Turbo %s",
  (turbo) => {
    const g = new Run(undefined, false, hinako, tiers[4], turbo);
    for (const [i, t] of [300, 600, 1200].entries()) {
      g.time = t / (turbo ? 2 : 1) - 0.01;
      g.director.step(g, 0);
      expect(g.director.boss).toBe(i);
      g.state = "level";
      g.step(0.1);
      expect(g.progress).toBeLessThan(t);
      g.state = "play";
      g.time = t / (turbo ? 2 : 1);
      g.director.step(g, 0);
      g.director.step(g, 0);
      expect(g.director.boss).toBe(i + 1);
      expect(g.state).toBe("play");
    }
  },
);
it("separa jade de jornada de conquistas e impede pagamento duplicado", () => {
  expect([0, 30, 60, 90, 120, 180].map(defeatRate)).toEqual([
    0, 0.375, 0.75, 0.875, 1, 1,
  ]);
  for (const turbo of [false, true]) {
    const s = fresh(),
      g = new Run(undefined, false, hinako, tiers[1], turbo);
    s.awards.fill(1);
    s.awards.fill(0, 0, 3);
    g.killed[0] = 1000;
    g.state = "win";
    g.jade = 350;
    settle(s, g);
    settle(s, g);
    expect(s.jade).toBe(turbo ? 310 : 560);
    expect(s.runs).toBe(1);
  }
});
it("preserva prêmios sem creditar abandono, reinício ou laboratório", () => {
  const s = fresh();
  s.awards.fill(1);
  s.awards[1] = s.awards[2] = 0;
  for (const reason of ["leave", "restart"] as const) {
    const g = new Run();
    g.killed[0] = 1000;
    g.jade = 350;
    settle(s, g, reason);
    expect(s.jade).toBe(0);
    expect(s.pendingAwards).toEqual([1, 2]);
  }
  expect(s.runs).toBe(0);
  expect(() => copy({ ...s, pendingAwards: [1, 1] })).toThrow();
  expect(() => copy({ ...s, pendingAwards: [57] })).toThrow();
  expect(() => copy({ ...fresh(), pendingAwards: [1] })).toThrow();
  const restored = copy(s);
  const lab = new Run(undefined, true);
  lab.state = "loss";
  settle(restored, lab);
  expect(restored).toEqual(s);
  const g = new Run();
  g.state = "loss";
  g.jade = 60;
  g.time = 120;
  settle(restored, g);
  settle(restored, g);
  expect(restored.jade).toBe(110);
  expect(restored.pendingAwards).toEqual([]);
});
it("guarda modos separados e reconhece vitórias em dificuldades diferentes", () => {
  let s = fresh();
  const partial = new Run(undefined, false, hinako, tiers[1], true);
  partial.time = 300;
  partial.state = "loss";
  settle(s, partial);
  expect(s.awards.slice(3, 5)).toEqual([1, 0]);
  expect(s.awards.slice(31, 37)).toEqual([1, 0, 0, 0, 0, 0]);
  for (const [i, h] of roster.slice(0, 3).entries()) {
    const g = new Run(undefined, false, h, tiers[i + 2], true);
    g.time = 601;
    g.state = "win";
    g.revivals = i < 2 ? 1 : 0;
    g.evolved.fill(true);
    settle(s, g);
    if (i < 2) {
      expect(s.awards[33]).toBe(0);
      expect(s.awards[35]).toBe(0);
    }
    s = copy(s);
    expect(s.records[recordKey(h.id, i + 2, undefined, true)].wins).toBe(1);
    expect(s.records[recordKey(h.id, i + 2)]).toBeUndefined();
  }
  expect(s.awards.slice(31, 37)).toEqual([1, 1, 1, 1, 1, 1]);
});
