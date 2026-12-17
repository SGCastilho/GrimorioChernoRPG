import { expect, it } from "vitest";
import { Run } from "../src/core/run";
import { Enemy } from "../src/entities/enemy";
import { roster } from "../src/entities/character";
import { DamageLabels } from "../src/impact/clarity";
import { summary } from "../src/hall/client";

function setup(hp: number, k = 0) {
  const g = new Run();
  const e = new Enemy(1, k, g.x + 130, g.y);
  e.max = 1000;
  e.hp = hp;
  g.s.crit = 0;
  return { g, e };
}

it.each([
  [100, 249, false],
  [100, 250, true],
  [200, 399, false],
  [200, 400, true],
  [1, 200, false],
] as const)(
  "com %i de vida, golpe de %i respeita os dois limites",
  (hp, n, overkill) => {
    const { g, e } = setup(hp);
    g.hit(e, n, 0);
    g.hit(e, n, 0);
    expect(g.clarity.labels.active).toMatchObject([{ amount: n, overkill }]);
    expect(g.damage[0]).toBe(hp);
    expect(summary(g).damage).toBe(hp);
    expect(g.kills).toBe(1);
    expect(g.feedback.hits).toBe(1);
  },
);

it("avalia a execução após proteção, crítico e defesa fixa e conserva o dourado", () => {
  const { g, e } = setup(100, 4);
  e.guard = 1;
  g.s.crit = 1;
  g.s.critPower = 2;
  g.hit(e, 177, 0);
  expect(g.clarity.labels.active).toMatchObject([
    { amount: 251, critical: true, overkill: true },
  ]);
  expect(g.damage[0]).toBe(100);
});
it("soma por alvo, sem usar a soma como golpe fatal", () => {
  const { g, e } = setup(200);
  const other = new Enemy(2, 0, g.x + 30, g.y);
  other.hp = other.max = 1000;
  g.hit(e, 100, 0);
  g.hit(other, 20, 0);
  g.hit(e, 150, 1);
  expect(g.clarity.labels.active).toMatchObject([
    { target: 1, amount: 250, overkill: false },
    { target: 2, amount: 20 },
  ]);
  expect(g.damage.slice(0, 2)).toEqual([120, 100]);
  expect(g.kills).toBe(1);
});
it("soma o golpe de Overkill uma vez, inclusive em combos", () => {
  const { g, e } = setup(200);
  g.hit(e, 100, 0);
  g.hit(e, 250, 1);
  expect(g.clarity.labels.active).toMatchObject([
    { amount: 350, overkill: true },
  ]);
  expect(summary(g).damage).toBe(200);
});
it("separa golpes espaçados e estende a janela na horda sem manter números indefinidamente", () => {
  const { e } = setup(1000),
    labels = new DamageLabels();
  const hit = (now: number, p: number) =>
    labels.hit(e, 1, false, false, now, p);
  hit(0, 0);
  hit(0.21, 0);
  hit(0.42, 1);
  expect(labels.active.map((n) => n.amount)).toEqual([1, 2]);
  labels.expire(0.6);
  hit(0.68, 1);
  hit(0.92, 1);
  hit(1.12, 1);
  expect(labels.active.map((n) => n.amount)).toEqual([4, 1]);
  labels.expire(1.7);
  expect(labels.active).toHaveLength(0);
  hit(1.71, 1);
  expect(labels.active[0].amount).toBe(1);
});
it("mantém a fila limitada, preserva chefes e descarta alvos fora do campo", () => {
  const { g, e } = setup(1000);
  e.x += 10000;
  g.hit(e, 5, 0);
  expect(g.clarity.labels.active).toHaveLength(0);
  const labels = g.clarity.labels;
  for (let i = 0; i < 520; i++)
    labels.hit(new Enemy(i, i === 519 ? 8 : 0, 0, 0), 10, false, false, 0, 1);
  expect(labels.active).toHaveLength(64);
  expect(labels.active.some((n) => n.target === 519)).toBe(true);
  labels.expire(1);
  expect(labels.active).toHaveLength(0);
});
for (const hero of roster)
  it(
    hero.id +
      " reduz o ruído perto do jogador e recupera a intensidade gradualmente",
    () => {
      const g = new Run([], false, hero);
      const step = () => {
        g.feedback.advance(1 / 60);
        g.clarity.advance(g, 1 / 60);
      };
      for (let i = 0; i < 300; i++)
        g.mobs.push(new Enemy(i, 0, g.x + 5000, g.y));
      step();
      expect(g.clarity.opacity(0, 0, 300)).toBe(1);
      for (const e of g.mobs) e.x = g.x + 15;
      for (let i = 0; i < 60; i++) step();
      expect(g.clarity.pressure).toBeGreaterThan(0.98);
      expect(g.clarity.opacity(0, 0, 300)).toBeLessThan(
        g.clarity.opacity(290, 0, 50),
      );
      g.mobs.length = 0;
      step();
      expect(g.clarity.pressure).toBeGreaterThan(0.9);
      for (let i = 0; i < 310; i++) step();
      expect(g.clarity.pressure).toBe(0);
    },
  );
