import { it, expect } from "vitest";
import { Run } from "../src/core/run";
import { Enemy } from "../src/entities/enemy";
import { roster } from "../src/entities/character";
import { presets, profiles, deathType } from "../src/impact/profiles";
import { displacement } from "../src/impact/feedback";
import {
  begin,
  record,
  complete,
  submit,
  score,
  summary,
  nickname,
} from "../src/hall/client";
import { fresh, parse } from "../src/storage/save";
import { audioRandom } from "../src/audio/mixer";
import { catalog, list, choose, resolve, pathFor } from "../src/audio/catalog";
import { scan } from "../tools/audio.mjs";
import { writeFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sample } from "./tone.mjs";
const start = () => new Run();
it("conserva a pontuação e a participação em Ascensão", () => {
  const g = start();
  g.kills = 101;
  g.time = 777.321;
  g.damage[0] = 4747;
  g.elites = 2;
  g.bosses = 1;
  g.asc.used = true;
  g.state = "win";
  expect(score(summary(g))).toBe(
    Math.floor(1554.642 + 101 + 50 + 500 + 4.747 + 50000),
  );
  expect(summary(g).ascended).toBe(true);
  for (const n of ["aa", "  ", "<img>", "\rOlá", "moderador"])
    expect(nickname(n)).toBe("");
  expect(nickname("  João   de   Sá ")).toBe("João de Sá");
});
it("ignora depuração, não promove início offline e repete o envio com o mesmo ID", async () => {
  const g = start();
  g.debug = true;
  begin(g, false);
  expect(record(g)).toBeUndefined();
  g.debug = false;
  begin(g, false, async () => {
    throw Error();
  });
  await record(g).ready;
  expect(record(g).local).toBe(true);
  const r = start();
  begin(r, true, async () => ({ id: "fixo" }));
  await record(r).ready;
  r.state = "loss";
  r.settled = true;
  complete(r, 20);
  await expect(
    submit(r, async () => {
      throw Error("rede");
    }),
  ).rejects.toThrow();
  expect((await submit(r, async (_, b) => ({ id: b.session }))).id).toBe(
    "fixo",
  );
});
it("recuo e tremida só alteram o desenho, incluindo com ataques periódicos", () => {
  const g = start(),
    e = new Enemy(3, 3, 0, 18);
  e.hp = 500;
  g.s.crit = 0;
  g.hit(e, 0, 0);
  expect(g.feedback.hits).toBe(0);
  g.hit(e, 10, 0, false, 1, true);
  const at = e.reaction.at;
  g.feedback.advance(0.1);
  g.hit(e, 10, 0, false, 1, true);
  expect(e.reaction.at).toBe(at);
  expect(e.y).toBe(18);
  expect(displacement(0.05, 2, 0, presets[1])[0]).toBeGreaterThan(0);
  expect(displacement(0.15, 1, 0, presets[1])[0]).toBeCloseTo(0);
  g.s.crit = 1;
  g.hit(e, 20, 0);
  expect(g.feedback.last.critical).toBe(true);
  g.push(e, 5);
  expect(e.y).toBeGreaterThan(18);
});
it("distingue proteção e invulnerabilidade", () => {
  const g = start(),
    seen = [];
  g.signal = (e) => seen.push(e.kind);
  g.shield = 100;
  g.hurt(2);
  g.hurt(4);
  expect(seen).toEqual(["block", "immune"]);
});
for (const hero of roster)
  it("emite impactos e caminhos reais em " + hero.name, () => {
    const g = new Run(undefined, false, hero);
    for (const red of hero.id === "kimi" ? [false, true] : [false]) {
      const h = red ? "akane" : hero.id;
      for (let i = 0; i < hero.recipes.length; i++) {
        const e = new Enemy(i, 0, 3, 0);
        g.hit(e, 40, i, red);
        expect(g.feedback.last.attacker).toBe(h);
        for (const evolved of [false, true])
          for (const event of ["hit", "cast", profiles[h][i].event])
            expect(catalog.has(pathFor(h, i, evolved, event))).toBe(true);
      }
    }
  });
for (const [k, elite, profile] of [
  [0, false, "spectral"],
  [1, false, "common"],
  [3, false, "physical"],
  [4, false, "corrupted"],
  [4, true, "elite"],
  [8, false, "miniboss"],
  [10, false, "boss"],
])
  it("morte única e independente · " + profile, () => {
    const g = start(),
      e = new Enemy(1, k, 150, 0, elite);
    g.mobs.push(e);
    g.grid.build(g.mobs);
    expect(deathType(e)).toBe(profile);
    g.hit(e, 1e9, 0);
    const drops = g.drops.length;
    g.hit(e, 1e9, 0);
    expect(g.kills).toBe(1);
    expect(drops).toBeGreaterThan(0);
    expect(g.drops).toHaveLength(drops);
    expect(g.nearest(g)).toBeFalsy();
    g.grid.visit(150, 0, 30, () => {
      throw Error("alvo morto");
    });
    e.x = 980;
    expect(g.feedback.active.find((f) => f.death).x).toBe(150);
    g.feedback.advance(2);
    expect(g.feedback.active).toHaveLength(0);
  });
it("520 mortes mantêm orçamento, dano, recompensas e reutilização", () => {
  for (const dissolve of [true, false]) {
    const g = start();
    g.feedback.configure({ ...presets[1], fxLimit: 12, dissolve });
    for (let i = 0; i < 520; i++) g.hit(new Enemy(i, 0, 0, 0), 300, 0);
    expect(g.kills).toBe(520);
    expect(g.damage[0]).toBe(520 * 17);
    expect(g.feedback.sparks).toBe(12);
    expect(g.feedback.active.length).toBe(dissolve ? 532 : 12);
    g.feedback.advance(2);
    g.hit(new Enemy(524, 0, 0, 0), 300, 0);
    expect(g.feedback.reused).toBeGreaterThan(0);
  }
});
it("preserva opções antigas e grava as novas", () => {
  const p = fresh();
  delete p.options.recoil;
  p.options.ui = 21;
  const s = parse(JSON.stringify(p));
  expect(s.options.recoil).toBe(true);
  expect(s.options.ui).toBe(21);
});
it("não mistura a aleatoriedade sonora com ataques", () => {
  const r = audioRandom(2),
    files = [
      { url: "a", weight: 1 },
      { url: "b", weight: 1 },
    ];
  expect(choose(files, "a", r).url).toBe("b");
  const id = pathFor("akane", 0, true, "hit"),
    base = id.replace("/evolution", "");
  expect(resolve({ [base]: files }, id)).toBe(base);
  expect(resolve({ "sfx/combat/hits/lightning-crimson/hit": files }, id)).toBe(
    "sfx/combat/hits/lightning-crimson/hit",
  );
  expect(list.length).toBe(catalog.size);
});
it("valida arquivos reais, nomes e variantes sem misturar o diretório privado", () => {
  const dir = mkdtempSync(join(tmpdir(), "cherno-audio-"));
  const path = "characters/akane/skills/corte-carmesim";
  sample(dir, path + "/swing-01.wav");
  sample(dir, path + "/swing.wav");
  writeFileSync(join(dir, path, "hit.ogg"), "arquivo inválido");
  writeFileSync(join(dir, path, "Ataque incrível.mp3"), "");
  const a = scan(dir, true);
  expect(a.files[path + "/swing"]).toHaveLength(2);
  expect(a.files[path + "/swing"][0].local).toBe(true);
  expect(a.issues).toHaveLength(2);
  expect(
    JSON.parse(readFileSync("public/assets/audio/audio-manifest.json")).files,
  ).toEqual(scan().files);
});
