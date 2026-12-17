import { fresh, key } from "../src/storage/save";
import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const dir = process.env.SANKEI_SCREENSHOTS || "test-results";
const sizes = [
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [2560, 1440],
  [1024, 576],
];
await mkdir(dir, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
});
const browser = await chromium.launch({
  executablePath: process.env.SANKEI_BROWSER_PATH,
});
try {
  await server.listen();
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    hasTouch: true,
  });
  p.setDefaultTimeout(25000);
  const profile = fresh();
  profile.unlocked[1] = 1;
  await p.addInitScript(
    ([key, save]) => localStorage.setItem(key, JSON.stringify(save)),
    [key, profile],
  );
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  const action = (a) =>
    p
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(160);
    await p.screenshot({ path: dir + "/" + name + ".png" });
  };
  const check = async (selector) => {
    const clipped = await p.locator(selector).evaluateAll((nodes) =>
      nodes
        .filter((n) => {
          const b = n.getBoundingClientRect();
          return (
            b.width &&
            (b.left < -1 ||
              b.top < -1 ||
              b.right > innerWidth + 1 ||
              b.bottom > innerHeight + 1)
          );
        })
        .map((n) => n.id || n.className),
    );
    assert.deepEqual(clipped, []);
  };
  for (const i of [0, 1, 3, 4, 2]) {
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.goto(server.resolvedUrls.local[0] + "?laboratorio=1", {
      waitUntil: "domcontentloaded",
    });
    for (const a of ["hero", "fighter" + i, "map", "difficulty", "start"])
      await action(a);
    await p.waitForSelector("aside");
    await p.keyboard.press("F2");
    await p.evaluate(() => {
      const g = run;
      field.opt.flash = false;
      field.opt.shake = false;
      field.opt.numbers = true;
      g.god = true;
      g.director.credit = -10000;
      g.mobs.length = 0;
      g.hp = Math.floor(g.s.max * 0.23);
      g.res = 100;
      g.ttl = 0;
    });
    await p.waitForSelector("#hud.lowHealth #spirit.charged");
    const checkHit = await p.evaluate(() => {
      window.originalTick = field.tick;
      field.tick = () => {};
      const g = run,
        before = g.damage[0],
        kills = g.kills;
      for (let j = 0; j < 3; j++) {
        const e = g.director.spawn(g, 0, false, 0, 200);
        e.x = g.x + (j - 1) * 190;
        e.y = g.y - 110;
        e.max = 1000;
        e.hp = j === 0 ? 200 : 100;
        g.s.crit = j === 2 ? 1 : 0;
        g.s.critPower = 2;
        if (!j) g.hit(e, 100, 0);
        g.hit(e, [150, 250, 175][j], 0);
      }
      return { damage: g.damage[0] - before, kills: g.kills - kills };
    });
    assert.deepEqual(checkHit, { damage: 400, kills: 3 });
    await p.waitForFunction(() => field.label === 3);
    const nums = await p.evaluate(() =>
      field.labels
        .filter((t) => t.visible)
        .map((t) => t.text + t.style.color)
        .sort(),
    );
    assert.deepEqual(nums, ["250#ff7180", "250#fff7d8", "350#ffce67"]);
    await shot("golpes-" + i);
    await p.evaluate(() => {
      run.feedback.advance(1);
      run.clarity.advance(run, 1 / 60);
      const e = run.director.spawn(run, 0, false, 0, 200);
      e.x = run.x + 12;
      e.y = run.y;
      e.hp = e.max = 2000;
      run.s.crit = 0;
      run.hit(e, 30, 0);
      run.feedback.advance(0.21);
      run.hit(e, 40, 0);
    });
    await p.waitForFunction(() => field.label === 2);
    assert.deepEqual(
      await p.evaluate(() =>
        field.labels
          .filter((n) => n.visible)
          .map((n) => n.text)
          .sort(),
      ),
      ["30", "40"],
    );
    await p.evaluate(() => (field.opt.numbers = false));
    await p.waitForFunction(() => field.labels.every((t) => !t.visible));
    await p.evaluate(() => {
      field.opt.numbers = true;
      const g = run;
      g.mobs.length = 0;
      g.drops.length = 0;
      g.feedback.advance(1);
      g.clarity.advance(g, 1 / 60);
      for (let k = 0; k < 300; k++) {
        const e = g.director.spawn(g, k % 8, false, k * 2.4, 78 + (k % 280));
        e.hp = e.max = 1e9;
      }
      g.grid.build(g.mobs);
      g.hazards.push({
        x: g.x + 48,
        y: g.y,
        r: 100,
        life: 1,
        duration: 2,
        active: 0.3,
        power: 20,
        web: false,
      });
      for (let n = 0; n < 60; n++) {
        g.feedback.advance(1 / 60);
        g.clarity.advance(g, 1 / 60);
      }
    });
    const pressure = await p.evaluate(() => run.clarity.pressure);
    assert.ok(pressure > 0.35);
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await shot("alerta-" + i + "-" + width);
      await check(".vitals,#spirit,#gear,.tally,#timer");
    }
    console.log("alertas", i, pressure);
    await p.evaluate(() => {
      const g = run;
      g.mobs.length = g.hazards.length = 0;
      for (let n = 0; n < 360; n++) {
        g.feedback.advance(1 / 60);
        g.clarity.advance(g, 1 / 60);
      }
      g.hp = g.s.max;
      g.res = 0;
      g.refresh();
      field.tick = originalTick;
    });
    await p.waitForFunction(
      () =>
        run.clarity.pressure < 0.01 &&
        !document.querySelector("#hud.lowHealth,#spirit.charged"),
    );
    await p.evaluate(() => {
      const g = run;
      g.l[0] = 7;
      g.l[g.hero.recipes[0]] = 1;
      g.l[1] = 4;
      g.xp.queue = 1;
      g.xp.level = 13;
      g.picks = [0, 2, g.hero.recipes[1]];
      g.state = "level";
    });
    await p.waitForSelector(".card em.paired");
    assert.match(
      await p.locator(".card").first().innerText(),
      /pronta para o baú/i,
    );
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await shot("escolha-" + i + "-" + width);
      await check(".card,.destiny button,.card kbd");
    }
    if (i === 0) await p.locator(".card").first().tap();
    else await p.keyboard.press("1");
    await p.waitForFunction(() => run.state === "play" && run.l[0] === 8);
    console.log("escolhas", i);
  }
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.evaluate(() => {
    const g = run;
    for (const i of g.hero.recipes.keys()) {
      g.l[i] = 8;
      g.evolved[i] = true;
      g.l[g.hero.recipes[i]] = 5;
    }
    g.refresh();
    g.arc.forceEcho = true;
    g.res = 100;
    for (let j = 0; j < 300; j++) {
      const e = g.director.spawn(g, j % 8, false, j * 2.4, 65 + (j % 370));
      e.hp = e.max = 1e9;
    }
    g.grid.build(g.mobs);
  });
  await p.keyboard.press("Space");
  for (let j = 0; j < 6; j++) {
    const stats = await p.evaluate(async () => {
      const a = [],
        start = performance.now();
      let last = start,
        peak = 0,
        labels = 0;
      do {
        await new Promise(requestAnimationFrame);
        const t = performance.now();
        a.push(t - last);
        last = t;
        peak = Math.max(peak, run.feedback.active.length);
        labels = Math.max(labels, run.clarity.labels.active.length);
      } while (last - start < 5000);
      return {
        fps: Math.round((a.length * 1000) / (last - start)),
        p95: a.sort((a, b) => a - b)[Math.floor(a.length * 0.95)],
        peak,
        labels,
        heap: performance.memory?.usedJSHeapSize,
        mobs: run.mobs.length,
        time: run.time,
        voices: music.mix.voices.size,
      };
    });
    console.log("sustentado", JSON.stringify(stats));
    assert.ok(stats.labels <= 64 && stats.mobs >= 300 && stats.voices <= 48);
  }
  assert.deepEqual(errors, []);
  console.log("Clareza OK");
} finally {
  await browser.close();
  await server.close();
}
