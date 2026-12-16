import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { fresh, key } from "../src/storage/save.ts";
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
  p.setDefaultTimeout(25000);
  p.setDefaultNavigationTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack?.slice(0, 400));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const url = server.resolvedUrls.local[0],
    press = (k) => p.keyboard.press(k),
    click = (k) => p.locator('[data-act="' + k + '"]').click();
  const shot = async (name, wait = 350) => {
    await p.waitForTimeout(wait);
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await p.screenshot({ path: dir + "/" + name + ".png" });
    console.log(name);
  };
  await p.goto(url);
  await click("settings");
  await p.selectOption('[data-k="hudKey"]', "1");
  await p.locator('[data-k="hudOpacity"]').fill("75");
  await p.reload();
  const save = await p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  assert.equal(save.options.hudKey, 1);
  assert.equal(save.options.hudOpacity, 75);
  const profile = fresh();
  profile.bless[9] = 4;
  profile.bless[10] = 2;
  profile.bless[15] = 2;
  profile.options = save.options;
  await p.evaluate(
    ([k, s]) => localStorage.setItem(k, JSON.stringify(s)),
    [key, profile],
  );
  await p.goto(url + "?laboratorio=1");
  await click("hero");
  await click("fighter3");
  await shot("mo-selecao");
  await click("compare");
  await shot("mo-ficha");
  await click("map");
  await click("difficulty");
  await click("tier4");
  await click("mode1");
  await click("start");
  await p.waitForFunction(() => window.run?.time > 0.08);
  await press("F2");
  await p.evaluate(() => {
    run.god = true;
    run.xp.level = 50;
    run.l.fill(4, 0, 4);
    run.l.fill(3, 17, 21);
    run.l[0] = 8;
    run.evolved[0] = true;
    run.refresh();
  });
  await shot("automatico");
  await press("j");
  await shot("compacto");
  assert.equal(await p.locator("#sheet").isVisible(), false);
  await press("j");
  await shot("expandido");
  assert(await p.locator("#sheet").isVisible());
  assert.equal(await p.locator("#gear .socket").count(), 10);
  await p.locator('[data-slot="17"]').hover();
  await p.waitForSelector("#hoverInfo");
  await shot("tooltip");
  await p.mouse.move(670, 370);
  await press("j");
  await p.evaluate(() => run.xp.add(run.xp.next));
  await p.waitForSelector(".cards");
  const paused = await p.evaluate(() => run.time);
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await shot("auto-" + width);
    assert.equal(await p.evaluate(() => run.time), paused);
    assert(await p.locator("#sheet").isVisible());
    const bounds = await p.evaluate(() =>
      ["#gear", "#sheet", ".cards", ".destiny"].map((s) =>
        document.querySelector(s).getBoundingClientRect().toJSON(),
      ),
    );
    assert(bounds[1].right < bounds[2].left);
    assert(bounds[2].right <= width);
    assert(bounds[3].bottom <= height);
  }
  await click("pick0");
  await press("j");
  await press("j");
  await p.evaluate(() => {
    const canvas = document.querySelector("#stage canvas");
    if (!canvas.captureStream || !window.MediaRecorder) return;
    window.parts = [];
    window.rec = new MediaRecorder(canvas.captureStream(24), {
      mimeType: "video/webm",
      videoBitsPerSecond: 3500000,
    });
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.start(250);
  });
  for (const ev of [false, true])
    for (let i = 0; i < 4; i++) {
      await p.evaluate(
        ([i, ev]) => {
          const g = run;
          g.mo.clear();
          g.mobs.length = 0;
          g.drops.length = 0;
          g.l.fill(0, 0, 4);
          g.l[i] = ev ? 8 : 1;
          g.evolved.fill(false);
          g.evolved[i] = ev;
          g.mo.cd.fill(100);
          g.refresh();
          for (let k = 0; k < 15; k++) {
            const e = g.director.spawn(
              g,
              k % 4,
              false,
              (k - 7) * 0.14,
              104 + (k % 3) * 42,
            );
            e.max = e.hp = 1e7;
            e.freeze = 5;
          }
          g.grid.build(g.mobs);
          g.mo.cast(g, i, g.mobs[7]);
        },
        [i, ev],
      );
      await shot((ev ? "evolucao" : "arte") + i, [140, 205, 460, 183][i]);
      await p.waitForTimeout(i === 2 ? 1150 : 440);
    }
  await p.evaluate(() => {
    run.res = 100;
    run.transform();
  });
  await shot("silencio", 520);
  const recording = await p.evaluate(async () => {
    if (!window.rec) return null;
    await new Promise((r) => {
      rec.onstop = r;
      rec.stop();
    });
    return new Promise((r) => {
      const f = new FileReader();
      f.onload = () => r(f.result.split(",")[1]);
      f.readAsDataURL(new Blob(parts));
    });
  });
  if (recording)
    await writeFile(dir + "/mo-feng.webm", Buffer.from(recording, "base64"));
  await p.evaluate(() => {
    const g = run;
    g.mobs.length = g.drops.length = 0;
    g.l.fill(8, 0, 4);
    g.evolved.fill(true);
    g.mo.clear();
    g.mo.cd.fill(0);
    g.refresh();
    for (let n = 0; n < 520; n++) {
      const e = g.director.spawn(g, n % 8, false, n * 2.4, 80 + (n % 400));
      e.hp = e.max = 1e7;
    }
  });
  await shot("mo-stress", 600);
  const metrics = await p.evaluate(async () => {
    const t = performance.now(),
      first = run.time;
    let frames = 0,
      peak = 0,
      vfx = 0;
    while (performance.now() - t < 3000) {
      await new Promise(requestAnimationFrame);
      if (
        run.state !== "play" ||
        run.form <= 0 ||
        run.mobs.length < 520 ||
        !run.turbo ||
        run.tier.id !== 4 ||
        document.querySelector("#hud").dataset.expanded !== "true"
      )
        throw Error("Amostra interrompida");
      frames++;
      peak = Math.max(peak, run.mo.bolts.length);
      vfx = Math.max(vfx, run.mo.bursts.length);
    }
    const ms = (performance.now() - t) / frames;
    return { ms, fps: 1000 / ms, peak, vfx, combat: run.time - first };
  });
  console.log(JSON.stringify(metrics));
  await press("Escape");
  await click("restart");
  await click("yes");
  await p.waitForFunction(() => window.run?.xp.level === 1);
  assert.equal(await p.evaluate(() => run.mo.bolts.length), 0);
  await p.setViewportSize({ width: 1280, height: 720 });
  for (const hudScale of [75, 125]) {
    await p.evaluate(
      ([k, hudScale]) => {
        const profile = JSON.parse(localStorage.getItem(k));
        Object.assign(profile.options, {
          hudScale,
          hudOpacity: 25,
          hudMode: 0,
        });
        localStorage.setItem(k, JSON.stringify(profile));
      },
      [key, hudScale],
    );
    await p.reload();
    await click("hero");
    await click("fighter3");
    await click("map");
    await click("difficulty");
    await click("start");
    await p.waitForFunction(() => window.run?.time > 0.08);
    await press("F2");
    await p.evaluate(() => {
      run.god = true;
      run.xp.add(run.xp.next);
    });
    await p.waitForSelector(".cards");
    await shot("escala-" + hudScale);
    const layout = await p.evaluate(() => {
      const css = getComputedStyle(document.querySelector("#hud"));
      const sheet = document.querySelector("#sheet");
      return {
        scale: parseFloat(css.getPropertyValue("--scale")),
        glass: parseFloat(css.getPropertyValue("--glass")),
        bottom: sheet.lastElementChild.getBoundingClientRect().bottom,
        right: document.querySelector(".cards").getBoundingClientRect().right,
      };
    });
    console.log(layout);
    assert.equal(layout.scale, hudScale / 100);
    assert.equal(layout.glass, 0.25);
    assert(layout.bottom <= 720 && layout.right <= 1280);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
