import { it, expect } from "vitest";
import sharp from "sharp";
import { Run } from "../src/core/run";
import { roster, kimi, akane } from "../src/entities/character";
import { achievements } from "../src/data/meta";
import { tiers } from "../src/data/difficulty";
import { known, settle } from "../src/systems/progress";
import { fresh, parse, key } from "../src/storage/save";

import { projection, tooltip, detail } from "../src/ui/telemetry";
import { badge, synergy } from "../src/ui/collection";
import { numberBR } from "../src/ui/number";
import { atlas, poseStorm } from "../src/effects/storm";
function build(red = false, ev = false) {
  const g = new Run(undefined, false, kimi, tiers[4], true);
  g.l.fill(8, 0, 6);
  for (const i of kimi.recipes) g.l[i] = 5;
  g.evolved.fill(ev);
  g.form = red ? 15 : 0;
  g.refresh();
  g.hp = g.s.max;
  return g;
}
function spawn(g) {
  for (let j = 0; j < 15; j++) {
    const e = g.director.spawn(g, j % 4, false, j * 0.4, 65 + j * 4);
    e.x = g.x + Math.cos(j * 0.4) * (j === 0 ? 40 : 100);
    e.y = g.y + Math.sin(j * 0.4) * 100;
    e.hp = e.max = 1e8;
  }
  g.grid.build(g.mobs);
}
it("mantém a origem, os prêmios e a vaga única durante a migração 7 → 8", () => {
  const s = parse(
    JSON.stringify({
      version: 7,
      jade: 1640,
      awards: Array(49).fill(1),
      pendingAwards: [48],
      unlocked: [0, 1, 0, 0],
    }),
  );
  expect(key).toBe("sankei-blood-moon");
  expect(s.version).toBe(8);
  expect(s.jade).toBe(1640);
  expect(known(s, 4) && known(s, 1)).toBe(true);
  expect(roster).not.toContain(akane);
  expect(s.pendingAwards).toEqual([48]);
  expect(s.awards.slice(49)).toEqual(Array(8).fill(0));
  expect(achievements.length).toBe(57);
  expect(roster[0].title).toBe("Emissária Espiritual");
});
it("agrupa milhares, sinal e decimais", () => {
  expect(
    [0, 999, 1000, 12500, 1681928, 25000000, 1234.5, -1042.25].map(numberBR),
  ).toEqual([
    "0",
    "999",
    "1.000",
    "12.500",
    "1.681.928",
    "25.000.000",
    "1.234,5",
    "-1.042,25",
  ]);
});
for (const hero of roster)
  it("receitas bidirecionais e estados de " + hero.name, () => {
    const g = new Run(undefined, false, hero);
    for (const [i, p] of hero.recipes.entries()) {
      const card = () => synergy(hero, i, g);
      expect(card()).toContain(hero.skills[p]);
      expect(synergy(hero, p, g)).toContain(hero.skills[i]);
      expect(card()).toContain("b0");
      g.banned.add(p);
      expect(card()).toContain("b1");
      g.banned.clear();
      g.l[p] = 1;
      expect(card()).toContain("b2");
      g.l[i] = 8;
      expect(card()).toContain("b3");
      g.evolved[i] = true;
      expect(card()).toContain("b4");
    }
  });
it("mostra todos os pares de uma passiva e troca a arte ao despertar", () => {
  expect(
    synergy({ ...kimi, recipes: [7, 7] }, 7).match(/class="bond /g),
  ).toHaveLength(2);
  expect(badge(akane, 0)).toContain("akane-skill0");
  expect(badge(kimi, 0)).toContain("kimi-skill0");
});
for (const red of [false, true])
  for (const ev of [false, true])
    for (let i = 0; i < 6; i++)
      it(
        (red ? "Akane" : "Kimi") +
          " " +
          i +
          " " +
          (ev ? "evoluída" : "base") +
          " aplica dano com autoria, gesto e efeito",
        () => {
          const g = build(red, ev),
            m = g.storm;
          spawn(g);
          m.cd.fill(50);
          const p = m.sheet(g, i);
          if (i === 3 && !red) {
            const e = g.mobs[0];
            e.x = g.x + p.radius;
            e.y = g.y;
            g.grid.build(g.mobs);
          }
          expect(p.cd).toBeGreaterThan(0);
          const x = g.x,
            y = g.y;
          expect(m.cast(g, i)).toBe(true);
          expect(poseStorm(g, 0).key).toBe(
            (red ? "akane" : "kimi") + "-art" + (i + 6 * +ev),
          );
          expect(m.fx.length).toBeGreaterThan(0);
          if (i === 4) {
            m.block(g, 500);
            if (red) {
              const n = m.queue.length;
              m.block(g, 500);
              expect(m.queue.length).toBe(n);
            }
          }
          for (let j = 0; j < 440; j++) {
            g.frame++;
            g.time += 1 / 60;
            m.step(g, 1 / 60);
          }
          expect([g.x, g.y]).toEqual([x, y]);
          expect(g.damage[i]).toBeGreaterThan(0);
          expect(m.damage[i + 7 * +red]).toBe(g.damage[i]);
          expect(m.damage.reduce((a, b) => a + b)).toBe(g.damage[i]);
          expect(m.bolts).toHaveLength(0);
          expect(m.queue).toHaveLength(0);
          expect(tooltip(g, i)).not.toMatch(/NaN|undefined/);
        },
      );
it("transforma uma vez, conserva frações, orçamento e progressão", () => {
  const g = build(false, true),
    m = g.storm;
  for (let j = 0; j < 12; j++)
    g.asc.add(
      g,
      g.asc.pool(g).find((c) => c.id === "0/power"),
      false,
    );
  const levels = [...g.l];
  m.cast(g, 4);
  m.block(g, 3);
  const shield = m.guard.hp;
  g.hp = 50;
  g.res = 100;
  m.cd[0] = m.sheet(g, 0).cd * 0.6;
  g.transform();
  g.transform();
  expect(g.forms).toBe(1);
  expect(g.awakening).toBeGreaterThan(0);
  g.awakening = 0;
  m.swap(g, true);
  expect(g.hp).toBeCloseTo(50 + 0.15 * g.s.max);
  expect(g.form).toBe(15);
  expect(m.guard.hp).toBe(shield);
  expect(g.aspect).toBe(akane);
  expect(g.asc.level(g, 0)).toBe(20);
  expect(m.cd[0] / m.sheet(g, 0).cd).toBeCloseTo(0.6);
  expect(g.resist).toBeLessThanOrEqual(0.65);
  expect(g.s.frequency).toBeCloseTo(1.7);
  const hp = g.hp;
  g.form = 0.001;
  g.step(1 / 60);
  expect(g.form).toBe(0);
  expect(g.hp).toBeCloseTo(hp);
  expect(g.aspect).toBe(kimi);
  expect(g.l).toEqual(levels);
  expect(g.evolved.every(Boolean)).toBe(true);
  expect(m.guard.hp).toBe(shield);
  expect(g.asc.level(g, 0)).toBe(20);
});
it("aumenta contagem sem diluir potência, escudo ou resistência", () => {
  for (const red of [true, false]) {
    const g = build(red, true),
      m = g.storm;
    for (let i = 0; i < 6; i++) {
      const p = m.sheet(g, i);
      g.asc.add(
        g,
        g.asc.pool(g).find((c) => c.i === i && c.key === "multi"),
        true,
      );
      const v = m.sheet(g, i);
      expect(v.count).toBe(p.count + 1);
      expect(v.damage).toBe(p.damage);
      expect(v.guard).toBe(p.guard);
    }
    for (const c of g.asc.pool(g)) {
      const s = projection(g, c);
      expect(s, c.id).not.toMatch(/NaN|undefined/);
      const [a, b] = s.split(" → ");
      expect(a, c.id).not.toBe(b);
    }
  }
});
it("todas as artes e os equipamentos têm ascensões funcionais nas duas formas", () => {
  const g = build();
  g.xp.queue = 2;
  g.next();
  g.choose(1);
  g.choose(0);
  g.choose(1);
  expect(g.asc.manual).toBe(2);
  g.asc.select(g, 2);
  g.storm.swap(g, true);
  g.xp.queue = 500;
  g.next();
  expect(g.asc.total).toBe(502);
  const state = JSON.stringify([...g.asc.mods]);
  g.storm.swap(g, false);
  expect(JSON.stringify([...g.asc.mods])).toBe(state);
  for (let i = 0; i < 6; i++)
    expect(Number.isFinite(detail(g, i).damage)).toBe(true);
});
it("defesa não cria uma segunda vida e a espera congela até confirmar", () => {
  for (const hero of roster) {
    const g = new Run(undefined, false, hero);
    g.form = 7;
    g.revives = 1;
    g.xp.queue = 1;
    g.hurt(9000);
    expect(g.state).toBe("revive");
    expect(g.finished).toBe(false);
    for (let n = 0; n < 1200; n++) g.step(1 / 60, 1, 1);
    expect([g.x, g.time, g.hp, g.revives, g.form]).toEqual([0, 0, 0, 1, 7]);
    expect(g.revive()).toBe(true);
    expect(g.state).toBe("level");
    expect(g.inv).toBe(3);
    expect(g.revive()).toBe(false);
    expect(g.hp).toBe(g.s.max / 2);
  }
});
it("conserva as descobertas das duas formas sem duplicar pagamentos", () => {
  const g = build(true, true),
    s = fresh();
  g.storm.kills = 1000;
  g.forms = 5;
  g.state = "win";
  g.storm.damage[0] = 51;
  g.damage[0] = 51;
  settle(s, g);
  const jade = s.jade;
  settle(s, g);
  expect(s.kimiDamage[0]).toBe(51);
  expect(s.awards.slice(49)).toEqual(Array(8).fill(1));
  expect(s.jade).toBe(jade);
  expect(parse(JSON.stringify(s))).toEqual(s);
  const lab = build();
  lab.debug = true;
  lab.storm.kills = 111;
  lab.state = "win";
  settle(s, lab);
  expect(s.akaneKills).toBe(1000);
});
it("verifica dimensões e transparência das sequências de combate", async () => {
  for (const row of atlas) {
    const meta = await sharp("public/assets/" + row.path + ".png").metadata();
    expect([meta.width, meta.height, meta.hasAlpha], row.path).toEqual([
      128 * row.n,
      128,
      true,
    ]);
  }
});
