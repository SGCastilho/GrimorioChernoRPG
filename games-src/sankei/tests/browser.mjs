import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { fresh, key } from "../src/storage/save.ts";
const dir = process.env.SANKEI_SCREENSHOTS || "test-results";
await mkdir(dir, { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.SANKEI_BROWSER_PATH,
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(15000);
  p.setDefaultNavigationTimeout(60000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack?.slice(0, 400));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) {
      console.log(r.status(), r.url());
      errors.push(r.url());
    }
  });
  const base = server.resolvedUrls.local[0];
  const shot = async (name) => {
    if (!/^(magia|evo|ultimate|ruptura|stress)/.test(name))
      await p.waitForTimeout(260);
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await p.screenshot({ path: dir + "/" + name + ".png", timeout: 6000 });
    console.log(name);
  };
  const click = (a) => p.locator('[data-act="' + a + '"]').click();
  await p.goto(base);
  const profile = fresh();
  profile.jade = 8025;
  await p.evaluate(
    ([key, profile]) => localStorage.setItem(key, JSON.stringify(profile)),
    [key, profile],
  );
  await p.reload();
  await click("shrine");
  await click("buy15");
  await click("buy15");
  await shot("loja");
  await click("group1");
  await click("buy10");
  await click("refund");
  await p.getByRole("button", { name: "Cancelar" }).click();
  await click("refund");
  await click("yes");
  assert.equal(
    await p.evaluate((key) => JSON.parse(localStorage.getItem(key)).jade, key),
    8025,
  );
  await click("back");
  await click("awards");
  await click("records");
  await click("filter:mode:1");
  await click("filter:hero:2");
  await click("filter:tier:3");
  await shot("filtros");
  await click("back");
  await p.waitForSelector("main.awards");
  await click("back");
  await click("settings");
  const before = await p.evaluate((key) => localStorage.getItem(key), key);
  await p.locator("input[type=file]").setInputFiles({
    name: "invalido.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...profile, pendingAwards: [0, 0] })),
  });
  await p.getByText(/Arquivo inválido/).waitFor();
  assert.equal(
    await p.evaluate((key) => localStorage.getItem(key), key),
    before,
  );
  await click("back");
  await click("hero");
  await click("map");
  await click("difficulty");
  await click("mode1");
  await click("start");
  await p.waitForSelector("main.play", { state: "attached" });
  await p.keyboard.press("Escape");
  await click("restart");
  await p.keyboard.press("Escape");
  await click("restart");
  await click("yes");
  await p.waitForSelector("main.play", { state: "attached" });
  assert.match(await p.locator("#rank").textContent(), /Turbo/);
  await p.keyboard.press("Escape");
  await click("leave");
  await click("yes");
  const ended = await p.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    key,
  );
  assert.equal(ended.jade, 8025);
  assert.equal(ended.runs, 0);
  await p.evaluate((key) => localStorage.removeItem(key), key);
  await p.goto(base + "gallery.html");
  await p.waitForSelector("#cast img");
  await shot("colecao");
  for (const bg of ["grid", "light", ""]) {
    await p.locator('[data-bg="' + bg + '"]').click();
    for (const size of [24, 32, 48, 64, 128]) {
      await p.selectOption("select", String(size));
      await p
        .locator("#icons")
        .screenshot({ path: dir + "/icons-" + (bg || "dark") + size + ".png" });
    }
  }
  await p.locator("#poses").screenshot({ path: dir + "/sprites.png" });
  await p.goto(base + "?laboratorio=1");
  await click("hero");
  await shot("hinako");
  await click("fighter1");
  await p.waitForSelector("#code");
  await click("back");
  await click("fighter2");
  await shot("vaelan");
  await click("compare");
  await shot("atributos");
  await click("compare");
  await click("back");
  await click("book");
  await p.getByText("Vaelan", { exact: true }).first().scrollIntoViewIfNeeded();
  await shot("grimorio");
  await click("back");
  const save = fresh();
  save.unlocked[1] = 1;
  save.version = 3;
  await p.evaluate(
    ([key, save]) => localStorage.setItem(key, JSON.stringify(save)),
    [key, save],
  );
  await p.reload();
  await click("hero");
  await click("fighter1");
  await shot("okami");
  await click("fighter2");
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await shot("vaelan-" + width);
    assert.ok(
      await p
        .locator('[data-act="map"]')
        .evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight),
    );
  }
  await click("map");
  await click("difficulty");
  await click("tier4");
  await click("mode1");
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await shot("turbo-" + width);
  }
  await click("start");
  await p.waitForFunction(() => window.run && window.run.time > 0.1);
  await p.keyboard.press("F2");
  const run = (fn) => p.evaluate(fn);
  await run(() => {
    if (!run.turbo) throw Error("Modo incorreto");
    run.b[15] = 2;
    run.refresh();
    run.shield = 25;
    run.revives = 2;
    run.god = true;
    run.notice("");
    run.emit = () => {};
  });
  await shot("hud");
  await run(() => {
    run.god = false;
    run.inv = 0;
    run.hurt(1e5);
    run.god = true;
  });
  await p.waitForSelector('[data-act="revive"]');
  assert.equal(await run(() => run.revives), 2);
  await p.keyboard.press("Space");
  assert.equal(await run(() => run.revives), 1);
  await shot("retorno");
  await run(() => {
    run.xp.level = 10;
    run.xp.current = 0;
    run.xp.add(run.xp.next);
  });
  await p.waitForSelector(".cards");
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await shot("nivel-" + width);
  }
  await shot("nivel");
  await click("reroll");
  await click("banSelect");
  await p.keyboard.press("1");
  await shot("banir");
  await p.keyboard.press("Escape");
  assert.equal(await run(() => run.uses.ban), 1);
  await click("banSelect");
  await click("pick0");
  await click("banConfirm");
  assert.equal(await run(() => run.banned.size), 1);
  await click("passLevel");
  assert.equal(await run(() => run.uses.skip), 0);
  await run(() => run.xp.add(run.xp.next));
  await p.waitForSelector(".cards");
  await p.keyboard.press("2");
  assert.equal(await run(() => run.xp.queue), 0);
  await p.waitForSelector("main.play", { state: "attached" });
  await run(() => {
    // O ensaio de efeitos usa uma construção de nível alto para não pausar em novas escolhas.
    run.xp.level = 50;
    run.xp.current = 0;
    run.arc.absorb(run, 8);
  });
  await p.waitForSelector(".folios");
  await p.waitForTimeout(550);
  await shot("assimilacao");
  await click("learn0");
  await run(() => {
    run.drop({ x: run.x + 90, y: run.y + 15 }, 8);
    run.time = 20;
  });
  await shot("pocao");
  for (const evolved of [false, true])
    for (let i = 0; i < 6; i++) {
      await p.evaluate(
        ([i, evolved]) => {
          const g = window.run;
          g.arc.clear();
          g.fx.list.length = 0;
          g.mobs.length = 0;
          g.drops.length = 0;
          g.l.fill(0);
          g.l[i] = evolved ? 8 : 1;
          g.evolved.fill(false);
          g.evolved[i] = evolved;
          g.arc.cd.fill(80);
          g.refresh();
          for (let n = 0; n < 10; n++) {
            const e = g.director.spawn(g, n % 4, false, n * 0.62, 150 + n * 8);
            e.hp = e.max = 1e6;
          }
          g.grid.build(g.mobs);
          g.arc.cast(g, i, g.mobs[0]);
        },
        [i, evolved],
      );
      await p.waitForTimeout(i === 1 ? 300 : 155);
      await shot((evolved ? "evo" : "magia") + i);
    }
  await run(() => {
    const g = window.run;
    g.l.fill(8, 0, 6);
    g.evolved.fill(true);
    g.arc.clear();
    g.arc.cd.fill(1.4);
    g.res = 100;
    g.arc.forceEcho = true;
    g.transform();
  });
  await p.waitForTimeout(460);
  await shot("ultimate");
  await p.waitForTimeout(280);
  await shot("ruptura");
  await run(() => {
    const g = window.run;
    g.mobs.length = 0;
    g.drops.length = 0;
    g.xp.queue = 0;
    for (let i = 0; i < 520; i++) {
      const e = g.director.spawn(g, i % 8, false, i * 2.4, 100 + (i % 400));
      e.hp = e.max = 1000000;
    }
    g.arc.cd.fill(0);
    g.arc.cast(g, 3, g.mobs[0]);
    g.arc.cast(g, 4, g.mobs[1]);
    g.arc.cast(g, 2, g.mobs[2]);
  });
  await p.waitForFunction(() => run.form > 0 && run.state === "play");
  await p.waitForTimeout(600);
  await shot("stress");
  console.log(
    "Amostra em Chrome",
    await run(async () => {
      const start = performance.now();
      let n = 0,
        peak = 0;
      const heapStart = performance.memory?.usedJSHeapSize;
      while (performance.now() - start < 3000) {
        await new Promise(requestAnimationFrame);
        if (run.state !== "play" || run.form <= 0 || run.mobs.length < 520)
          throw Error("Ensaio de carga interrompido");
        peak = Math.max(peak, run.arc.pending.length);
        n++;
      }
      return {
        peak,
        heapStart,
        heap: performance.memory?.usedJSHeapSize,
        ms: (performance.now() - start) / n,
        fps: (n * 1000) / (performance.now() - start),
        mobs: run.mobs.length,
        zones: run.arc.terrain.active.length,
        form: run.form,
        state: run.state,
      };
    }),
  );
  await run(() => {
    run.hp = 0;
  });
  await p.waitForSelector(".loss");
  await shot("resultado");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
