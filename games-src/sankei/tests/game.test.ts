import { expect, it, vi, afterEach } from "vitest";
import { Run } from "../src/core/run";
import { roster, vaelan, stats } from "../src/entities/character";
import { tiers } from "../src/data/difficulty";
import { fresh, parse } from "../src/storage/save";
import { settle } from "../src/systems/progress";
import { rareChance } from "../src/combat/arcana";
import { choices } from "../src/systems/upgrades";
import { heroPose } from "../src/entities/animation";
afterEach(() => vi.restoreAllMocks());
for (const hero of roster) {
  it(
    hero.id +
      " respeita o inventário, as receitas do personagem e a exclusividade",
    () => {
      const g = new Run(undefined, false, hero);
      for (const other of roster)
        if (other !== hero)
          for (const id of other.ids.slice(0, 6))
            expect(g.grantId(id)).toBe(false);
      for (let i = 0; i < hero.recipes.length; i++) {
        while (g.l[i] < 8) expect(g.grantId(hero.ids[i])).toBe(true);
        expect(g.grant(i)).toBe(false);
        expect(g.grant(hero.recipes[i])).toBe(true);
        g.chest();
        expect(g.reward).toBe(i);
        g.next();
      }
      expect(g.evolved.every(Boolean)).toBe(true);
      expect(choices(g.l, Math.random, hero).every((i) => i >= 6)).toBe(true);
      if (g.mo) {
        expect(g.grant(6)).toBe(true);
        expect(g.grant(7)).toBe(true);
      }
      expect(
        g.grant(hero.ids.slice(6).findIndex((_, j) => !g.l[j + 6]) + 6),
      ).toBe(false);
    },
  );
  for (const tier of tiers)
    it(hero.id + " · " + tier.name + " · poção, estado e recorde", () => {
      const g = new Run(undefined, false, hero, tier),
        s = fresh();
      const elite = g.director.spawn(g, 0, true, 0, 0);
      vi.spyOn(Math, "random").mockReturnValue(0);
      g.hit(elite, 1e6, 0);
      expect(g.drops.filter((d) => d.kind === 8)).toHaveLength(1);
      expect(rareChance(g)).toBeLessThanOrEqual(0.04);
      g.hp = 10;
      g.snare = 2;
      g.inv = 0.7;
      g.collect(0.016);
      g.next();
      g.collect(0.016);
      expect(g.hp).toBe(10 + g.s.max / 2);
      expect(g.snare).toBe(0);
      expect(g.potions).toBe(1);
      expect(g.inv).toBe(2);
      expect(heroPose(g).frame).toBeGreaterThanOrEqual(0);
      g.hurt(100);
      expect(g.hp).toBe(10 + g.s.max / 2);
      g.drop(g, 8);
      g.collect(0.016);
      expect(g.hp).toBe(g.s.max);
      expect(g.inv).toBe(2);
      g.state = "loss";
      settle(s, g);
      settle(s, g);
      expect(s.runs).toBe(1);
      expect(s.awards[30]).toBe(1);
      expect(s.records[hero.id + "/santuario/" + tier.id].runs).toBe(1);
      expect(parse(JSON.stringify(s))).toEqual(s);
    });
  it(hero.id + " joga, ganha experiência e usa a própria Ultimate", () => {
    const g = new Run(undefined, false, hero);
    g.god = true;
    g.res = 100;
    g.transform();
    for (let i = 0; i < 900; i++) {
      g.step(1 / 60, Math.cos(g.time), Math.sin(g.time));
      if (g.state === "level") g.choose(0);
      if (g.state === "chest") g.next();
    }
    expect(g.forms).toBe(1);
    expect(g.kills).toBeGreaterThan(0);
    expect(g.damage[0]).toBeGreaterThan(0);
  });
}
it("atributos base e limites de Vaelan", () => {
  const g = new Run(undefined, false, vaelan);
  expect(g.s).toMatchObject({
    damage: 1.15,
    max: 120,
    speed: 155,
    armor: 2,
    xp: 1.1,
    regen: 0,
    area: 1.2,
    duration: 1.15,
    cd: 1,
    luck: 0,
    projectile: 1,
  });
  for (const lv of [1, 4, 5, 15, 50, 75]) {
    g.xp.level = lv;
    g.refresh();
    g.refresh();
    const n = Math.min(10, Math.floor(lv / 5));
    expect(g.s.damage).toBeCloseTo(1.15 + 0.03 * n);
    expect(g.s.area).toBeCloseTo(1.2 + 0.02 * n);
  }
  g.grant(6);
  expect(g.s.damage).toBeCloseTo(1.57);
  expect(stats(g.b, g.l, false).max).toBe(100);
});
