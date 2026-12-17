import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.SANKEI_SCREENSHOTS || "test-results";
await mkdir(dir, { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.SANKEI_BROWSER_PATH,
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(35000);
  p.setDefaultNavigationTimeout(95000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack?.slice(0, 240));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) {
      errors.push(r.url());
      console.log(r.url());
    }
  });
  const url = server.resolvedUrls.local[0],
    click = (id) =>
      p
        .locator('[data-act="' + id + '"]')
        .first()
        .click(),
    press = (k) => p.keyboard.press(k),
    wait = (t) => p.waitForTimeout(t);
  const shot = async (name, delay = 280) => {
    await wait(delay);
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await p.screenshot({ path: dir + "/" + name + ".png" });
    console.log(name);
  };
  const sizes = [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
  ];
  const views = async (name, selector) => {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await shot(name + "-" + width);
      const boxes = await p.locator(selector).evaluateAll((els) =>
        els.map((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.left >= -1 &&
            b.right <= innerWidth + 1 &&
            b.top >= -1 &&
            b.bottom <= innerHeight + 1 &&
            b.height > 0
          );
        }),
      );
      assert.ok(boxes.length && boxes.every(Boolean), name + width + boxes);
    }
    await p.setViewportSize({ width: 1366, height: 768 });
  };
  await p.goto(url + "?laboratorio=1");
  await p.waitForSelector('[data-act="hero"]');
  await views("inicio", ".home nav");
  await click("hero");
  await click("fighter4");
  await views("kimi", ".confirm-char,.switch-form");
  await click("aspect");
  await views("akane", ".confirm-char,.switch-form");
  await click("map");
  await click("difficulty");
  await click("tier4");
  await click("mode1");
  await click("start");
  await p.waitForFunction(() => window.run?.time > 0.05);
  await p.locator("aside").waitFor();
  await press("F2");
  await p.evaluate(() => {
    const g = run;
    g.god = true;
    g.revives = 2;
    g.surge = 0;
    g.kills = 12500;
    g.jade = 1681928;
    g.l.fill(7, 0, 6);
    for (const i of g.hero.recipes) g.l[i] = 4;
    g.refresh();
    g.res = 100;
    g.xp.add(g.xp.next);
  });
  await p.waitForSelector("main.level");
  await views("escolhas", ".choices .card,.destiny");
  await press("1");
  await p.waitForSelector("main.play", { state: "attached" });
  await p.waitForSelector('#avatar[alt="Kimi"]');
  await press("h");
  await press("h");
  await shot("azul");
  assert.equal(await p.locator("#coins").innerText(), "1.681.928");
  assert.ok((await p.locator("#gear .bond").count()) >= 12);
  for (const key of ["1", "Space", "click"]) {
    const before = await p.evaluate(() => {
      const g = run;
      g.l.fill(8, 0, 6);
      g.refresh();
      g.chest();
      return g.jade;
    });
    await p.waitForSelector('[data-act="take"]');
    if (key === "1") await shot("bau", 660);
    if (key === "click") await click("take");
    else {
      await p.keyboard.down(key);
      await p.keyboard.down(key);
      await p.keyboard.up(key);
    }
    await p.waitForSelector("main.play", { state: "attached" });
    assert.deepEqual(await p.evaluate(() => [run.forms, run.jade]), [
      0,
      before,
    ]);
  }
  await p.evaluate(() => {
    const g = run;
    g.evolved.fill(true);
    for (const i of g.hero.recipes) g.l[i] = 5;
    g.refresh();
    g.xp.add(g.xp.next - g.xp.current);
  });
  await p.waitForSelector(".gateway");
  await press("2");
  await p.waitForSelector(".asc-manual");
  await shot("transcender");
  await press("1");
  await p.evaluate(() => {
    run.asc.mode = "auto";
    run.god = true;
    run.res = 100;
  });
  await press("Space");
  await shot("troca", 300);
  await p.waitForSelector('#avatar[alt="Akane"]');
  await shot("vermelha");
  const frozen = () =>
    p.evaluate(() => [
      run.time,
      run.form,
      run.mobs.map((e) => [e.x, e.y, e.hp]),
      run.storm.cd,
      run.storm.zones.map((z) => z.left),
      run.storm.bolts.map((b) => b.x),
      run.revives,
      run.xp.queue,
    ]);
  const die = () =>
    p.evaluate(() => {
      run.god = false;
      run.inv = 0;
      run.hurt(1e7);
      run.god = true;
    });
  await die();
  await p.waitForSelector('[data-act="revive"]');
  const state = await frozen();
  await views("ressurgir", ".rebirth article");
  await wait(10000);
  assert.deepEqual(await frozen(), state);
  console.log("Pausa real de 10 s verificada");
  await p.keyboard.down("Space");
  await p.keyboard.down("Space");
  await p.keyboard.up("Space");
  assert.deepEqual(
    await p.evaluate(() => [run.revives, run.forms, run.revivals]),
    [1, 1, 1],
  );
  await shot("retomada");
  await die();
  await p.waitForSelector('[data-act="revive"]');
  await click("revive");
  assert.equal(await p.evaluate(() => run.revives), 0);
  await press("Escape");
  await click("book");
  await p
    .getByText("Raijin-Ken", { exact: false })
    .first()
    .scrollIntoViewIfNeeded();
  await shot("livro");
  await click("back");
  await press("Escape");
  await p.waitForSelector("main.play", { state: "attached" });
  await p.evaluate(() => {
    const g = run;
    g.form = 12;
    g.b[15] = 2;
    g.refresh();
    g.mobs.length = g.drops.length = 0;
    g.storm.cd.fill(0);
    for (let n = 0; n < 520; n++) {
      const e = g.director.spawn(g, n % 8, false, n * 2.4, 60 + (n % 400));
      e.hp = e.max = 1e8;
    }
    for (let i = 0; i < 500; i++) g.xp.add(g.xp.next - g.xp.current);
  });
  await p.waitForFunction(() => run.asc.total >= 501 && run.state === "play");
  await shot("pressao");
  console.log(
    await p.evaluate(async () => {
      const g = run,
        start = performance.now(),
        t = g.time;
      let frames = 0,
        fx = 0,
        jobs = 0;
      while (performance.now() - start < 4000) {
        await new Promise(requestAnimationFrame);
        frames++;
        fx = Math.max(fx, g.storm.fx.length);
        jobs = Math.max(jobs, g.storm.queue.length);
        if (!g.form || g.state !== "play" || g.mobs.length < 520)
          throw Error("Cena interrompida");
      }
      return {
        ms: (performance.now() - start) / frames,
        fps: (1000 * frames) / (performance.now() - start),
        frames,
        fx,
        jobs,
        asc: g.asc.total,
        mobs: g.mobs.length,
        time: g.time - t,
        hud: document.querySelector("#hud").dataset.expanded,
      };
    }),
  );
  if (!process.env.SKIP_CLIPS) {
    await p.evaluate(() => {
      const canvas = document.querySelector("#stage canvas");
      const recorder = new MediaRecorder(canvas.captureStream(24), {
        mimeType: "video/webm",
        videoBitsPerSecond: 3600000,
      });
      window.parts = [];
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.start(1000);
      window.rec = recorder;
      run.mobs.length = run.drops.length = run.hazards.length = 0;
      run.storm.queue = [];
      run.storm.zones = [];
      run.storm.fx = [];
      run.storm.guard = null;
      run.storm.bolts = [];
      run.director.credit = -500;
      window.built = run.l.slice();
      run.form = 0;
      run.res = 100;
      run.storm.cd.fill(90);
      run.refresh();
    });
    await press("Space");
    await wait(1340);
    await p.evaluate(() => (run.form = 0.3));
    await wait(860);
    await p.evaluate(() => {
      window.mods = run.asc.mods;
      window.auto = run.asc.auto;
      run.asc.mods = new Map();
      run.asc.auto = 0;
    });
    await p.keyboard.down("d");
    for (let red = 0; red < 2; red++)
      for (let i = 0; i < 6; i++)
        for (const ev of [false, true]) {
          await p.evaluate(
            ({ red, i, ev }) => {
              const g = run,
                m = g.storm;
              g.mobs.length = g.drops.length = g.hazards.length = 0;
              m.queue = [];
              m.bolts = [];
              m.zones = [];
              m.guard = null;
              m.fx = [];
              m.cd.fill(999);
              g.form = red ? 40 : 0;
              g.l.fill(0, 0, 6);
              g.l[i] = 8;
              g.evolved.fill(ev);
              g.refresh();
              g.god = true;
              for (let n = 0; n < 11; n++) {
                const e = g.director.spawn(
                  g,
                  n % 3,
                  false,
                  Math.sin(n * 7) * 1.6,
                  80 + n * 17,
                );
                e.hp = e.max = 1e7;
              }
              g.grid.build(g.mobs);
              m.cast(g, i);
              if (i === 4) setTimeout(() => m.block(g, 200), 430);
            },
            { red, i, ev },
          );
          await wait(i === 5 ? 1800 : 1060);
          await shot("golpe-" + red + "-" + i + "-" + +ev, 0);
        }
    await p.keyboard.up("d");
    await p.evaluate(() => {
      run.revives = 1;
      run.asc.mods = window.mods;
      run.asc.auto = window.auto;
      run.l = window.built;
      run.refresh();
    });
    await die();
    await wait(450);
    await press("Space");
    await wait(1000);
    const media = await p.evaluate(
      () =>
        new Promise((resolve) => {
          rec.onstop = () => {
            const r = new FileReader();
            r.onload = () => resolve(r.result.split(",")[1]);
            r.readAsDataURL(new Blob(parts, { type: "video/webm" }));
          };
          rec.stop();
        }),
    );
    await writeFile(dir + "/combate.webm", Buffer.from(media, "base64"));
  }
  await p.evaluate(() => {
    run.revives = 0;
    run.l.fill(8, 0, 6);
    run.evolved.fill(true);
    run.inv = 0;
    run.god = false;
    run.hurt(1e7);
  });
  await p.waitForSelector("main.end");
  await shot("fim");
  await p.goto(url + "gallery.html");
  await p.waitForSelector("#cast img");
  await shot("elenco", 800);
  await p.selectOption("#spell", "3");
  await p.check("#evolved");
  await p.selectOption("#form", { label: "Akane" });
  await p.locator("#storm").scrollIntoViewIfNeeded();
  await shot("galeria", 500);
  await p.evaluate(() => {
    let el = document.querySelector("#frame");
    el.value = 54;
    el.dispatchEvent(new Event("input"));
  });
  await wait(120);
  assert.match(await p.locator("#moment").innerText(), /Quadro 54/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
