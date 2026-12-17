import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { fresh, key } from "../src/storage/save.ts";
import { mkdir } from "node:fs/promises";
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

  await click("map");
  await click("difficulty");
  await click("tier4");
  await click("mode1");
  await click("start");
  await p.waitForFunction(() => window.run?.time > 0.08);

  const state = () =>
    p.evaluate(() => [run.asc.mode, run.asc.total, run.xp.queue, run.state]);
  const level = (n = 1) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) run.xp.add(run.xp.next - run.xp.current);
    }, n);
  await p.evaluate(() => {
    run.god = true;
    run.xp.level = 61;
    run.xp.current = 0;
  });
  await p.locator("aside summary").filter({ hasText: "∞ Ascensão" }).click();
  await click("dev61");
  await p.waitForSelector(".gateway");
  assert.deepEqual(await state(), ["available", 0, 1, "level"]);
  const resolutions = [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [1366, 768],
  ];
  async function panels(prefix) {
    const time = await p.evaluate(() => run.time);
    for (const [width, height] of resolutions) {
      await p.setViewportSize({ width, height });
      await shot(prefix + width, 480);
      const layout = await p.evaluate(() => {
        const sheet = document.querySelector("#sheet").getBoundingClientRect();
        const cards = Array.from(document.querySelectorAll(".card"));
        return {
          left: cards[0].getBoundingClientRect().left - sheet.right,
          right: cards.at(-1).getBoundingClientRect().right,
          bottom: document
            .querySelector(".destiny,.way-hint")
            .getBoundingClientRect().bottom,
          cut: cards.some((c) => {
            // As quinas ornamentais são pseudo-elementos intencionalmente recortados.
            const r = c.getBoundingClientRect();
            return [...c.children].some((el) => {
              const b = el.getBoundingClientRect();
              return (
                b.top < r.top ||
                b.bottom > r.bottom ||
                b.left < r.left ||
                b.right > r.right ||
                el.scrollWidth > el.clientWidth + 2
              );
            });
          }),
        };
      });
      console.log(layout);
      assert(
        layout.left > 0 &&
          layout.right <= width &&
          layout.bottom <= height &&
          !layout.cut,
      );
      assert.equal(await p.evaluate(() => run.time), time);
    }
  }
  await panels("caminhos-");
  await press("1");
  await shot("eternidade");
  assert.deepEqual(await state(), ["standard", 0, 1, "level"]);
  const jade = await p.evaluate(() => run.jade);
  await press("2");
  assert.equal(await p.evaluate(() => run.jade), jade + 15);
  await press("Escape");
  await click("path1");
  await shot("pausa");
  await press("Escape");
  await level();
  await p.waitForSelector(".asc-manual");
  await panels("manual-");
  await click("reroll");
  // Leave the power bonus used by the later HUD stress case eligible.
  const banIndex = await p.evaluate(() =>
    run.asc.offers.findIndex((c) => c.id !== "1/power"),
  );
  await click("banSelect");
  await press(String(1 + banIndex));
  await shot("banimento");
  await click("banConfirm");
  assert.equal(await p.evaluate(() => run.asc.banned.size), 1);
  await press("2");
  assert.deepEqual(await state(), ["manual", 1, 0, "play"]);
  await press("Escape");
  await click("path2");
  await press("Escape");
  await level(4);
  await p.waitForSelector("#ascNotice");
  await shot("destino");
  assert.deepEqual(await state(), ["auto", 5, 0, "play"]);
  await press("j");
  await press("j");
  await p.evaluate(() => {
    run.evolved.fill(true);
    for (let n = 0; n < 242; n++)
      run.asc.add(
        run,
        run.asc.pool(run).find((c) => c.id === "1/power"),
        false,
      );
  });
  await level();
  await shot("inventario");
  assert(await p.locator('[data-slot="1"].transcended .ico b').isVisible());
  assert(Number(await p.locator('[data-slot="1"] .ico b').innerText()) >= 250);
  await p.locator('[data-slot="1"]').hover();
  await p.waitForSelector("#hoverInfo");
  await shot("dica");
  assert.match(await p.locator("#hoverInfo").innerText(), /Convencional 8/);
  await p.mouse.move(770, 440);
  await press("Tab");
  await p
    .locator(".asc-log")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await shot("historico");
  await press("Tab");
  await p.evaluate(() => {
    const g = run;
    g.mo.clear();
    g.mobs.length = g.drops.length = 0;
    for (const i of [0, 1, 3])
      for (let j = 0; j < 3; j++) {
        const c = g.asc.pool(g).find((c) => c.i === i && c.key === "multi");
        if (c) g.asc.add(g, c, false);
      }
    g.res = 100;
    g.transform();
    for (let n = 0; n < 520; n++) {
      const e = g.director.spawn(g, n % 8, false, n * 2.4, 80 + (n % 400));
      e.hp = e.max = 1e8;
    }
    g.mo.cd.fill(0);
  });
  await level(500);
  await p.waitForFunction(() => run.form > 0 && run.asc.total >= 750);
  await shot("horda", 450);
  const metrics = await p.evaluate(async () => {
    const g = run,
      start = performance.now(),
      t = g.time;
    let frames = 0,
      peak = 0,
      fx = 0;
    while (performance.now() - start < 3000) {
      await new Promise(requestAnimationFrame);
      if (
        g.form <= 0 ||
        g.state !== "play" ||
        g.mobs.length < 520 ||
        !g.turbo ||
        g.tier.id !== 4 ||
        document.querySelector("#hud").dataset.expanded !== "true"
      )
        throw Error("Amostra interrompida");
      frames++;
      peak = Math.max(peak, g.mo.bolts.length);
      fx = Math.max(fx, g.mo.bursts.length);
    }
    const ms = (performance.now() - start) / frames;
    return {
      ms,
      fps: 1000 / ms,
      frames,
      peak,
      fx,
      combat: g.time - t,
      asc: g.asc.total,
      mobs: g.mobs.length,
    };
  });
  console.log(JSON.stringify(metrics));
  await p.evaluate(() => {
    run.god = false;
    run.hp = 0;
    run.revives = 0;
  });
  await p.waitForSelector("main.end");
  await shot("resultado-asc");
  await click("start");
  await p.waitForFunction(() => window.run?.time > 0 && run.time < 1);
  assert.deepEqual(await state(), ["normal", 0, 0, "play"]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
