import { it, expect } from "vitest";
import { roster, vaelan } from "../src/entities/character";
import { fresh, parse } from "../src/storage/save";
import { known, settle, reveal } from "../src/systems/progress";
import { Run } from "../src/core/run";
import { tiers } from "../src/data/difficulty";
for (const version of [1, 2, 3, 4, 5, 6, 7])
  for (const unlocked of [0, 1]) {
    it("mantém versão " + version + " e segredo " + unlocked, () => {
      const old = {
        version,
        coins: 120,
        jade: version === 1 ? undefined : 120,
        unlocked: [0, unlocked],
        options: { music: 12 },
        awards: [1, 1],
        record: 97,
        foxDamage: [120],
        bless: [4],
        records: { "okami/santuario/3": { wins: 2 } },
      };
      const s = parse(JSON.stringify(old));
      expect(s.version).toBe(8);
      expect(known(s, 1)).toBe(!!unlocked);
      expect(known(s, 2)).toBe(true);
      expect(s.jade).toBe(120);
      expect(s.options.music).toBe(12);
      expect(s.bless[0]).toBe(4);
      expect(s.foxDamage[0]).toBe(120);
      expect(s.records["okami/santuario/3"].wins).toBe(2);
      expect(s.awards[30]).toBe(0);
      expect(parse(JSON.stringify(s))).toEqual(s);
    });
  }
it("Okami permanece secreta e Vaelan é livre", () => {
  const s = fresh();
  expect(roster.map((_, i) => known(s, i))).toEqual([
    true,
    false,
    true,
    true,
    true,
  ]);
  expect(reveal(s, 1, "inválido")).toBe(false);
  expect(reveal(s, 2, "")).toBe(false);
  expect(known(s, 1)).toBe(false);
});
it("salva as descobertas sem bônus temporários e ignora o laboratório", () => {
  const s = fresh();
  for (const debug of [true, false]) {
    const g = new Run(undefined, debug, vaelan, tiers[4]);
    const a = g.arc!;
    a.stacks[1] = a.count = 5;
    a.resonant = 100;
    g.potions = 1;
    g.forms = 1;
    g.evolved.fill(true);
    g.state = "win";
    g.damage[1] = 150;
    settle(s, g);
    if (debug) expect(s).toEqual(fresh());
  }
  expect(s.awards.slice(23, 31)).toEqual(Array(8).fill(1));
  expect(s.awards.slice(31, 37)).toEqual(Array(6).fill(0));
  expect(s.awards[8]).toBe(0);
  expect(s.sageDamage[1]).toBe(150);
  expect(s.damage[1]).toBe(0);
  expect(s.foxDamage[1]).toBe(0);
  const saved = parse(JSON.stringify(s));
  expect(saved.knowledge[1]).toBe(5);
  const next = new Run(saved.bless, false, vaelan);
  expect(next.arc!.count).toBe(0);
  expect(next.arc!.essence).toBe(0);
  expect(next.s.damage).toBe(1.15);
});
it("recusa dados inválidos", () => {
  expect(() => parse('{"version":4,"jade":5,"sageFound":[9]}')).toThrow();
});
