import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { sample } from "./tone.mjs";
import { alice, bob, database, config, base } from "./hall-db.mjs";
import { fresh, key } from "../src/storage/save";
import assert from "node:assert/strict";

const dir = process.env.SANKEI_SCREENSHOTS || "test-results",
  sizes = [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
  ];
await mkdir(dir, { recursive: true });
const fixtures = [],
  errors = [];
const origin = "http://127.0.0.1:54187";
process.env.VITE_HALL_URL = origin;
process.env.VITE_HALL_PUBLISHABLE_KEY = "sb_publishable_local_test_only";
const { db, rpc } = await database();
const browser = await chromium.launch({
  executablePath: process.env.SANKEI_BROWSER_PATH,
});
const server = await createServer({
  mode: "private-audio",
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  plugins: [
    {
      name: "test-access",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/main.ts"))
          return (
            code +
            "\nObject.assign(window,{testing:()=>({g,music,field,save})})"
          );
      },
    },
  ],
});
try {
  const item = (base, evolved = false, mods = {}) => ({ base, evolved, mods });
  for (const [path, hz] of [
    ["characters/akane/skills/corte-carmesim/swing-97", 435],
    ["characters/akane/skills/corte-carmesim/swing-98", 520],
    ["characters/akane/skills/corte-carmesim/hit-97", 200],
    ["music/main-menu/track-97", 155],
    ["music/character-selection/track-97", 188],
    ["sfx/combat/hits/physical/hit-97", 382],
    ["characters/mo-feng/skills/sopro-draconico/loop-97", 90],
  ]) {
    fixtures.push(sample("audio-local", path + ".wav", hz));
  }
  await server.listen();
  const root = server.resolvedUrls.local[0];
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(26000);
  p.setDefaultNavigationTimeout(85000);
  p.on("pageerror", (e) => {
    console.log("page", e.stack?.slice(0, 420));
    errors.push(e.message);
  });
  let fail = false,
    auth = 0,
    starts = 0;
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  };
  await p.route(origin + "/**", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers: cors });
    const send = (json) => route.fulfill({ json, headers: cors });
    if (fail) return route.abort();
    if (request.url().includes("/auth/v1/signup")) {
      auth++;
      return send({
        access_token: "local-session",
        refresh_token: "local-renew",
        expires_in: 3600,
        token_type: "bearer",
        user: { id: alice, is_anonymous: true },
      });
    }
    if (request.url().includes("/rest/v1/rpc/survivors")) {
      const { action, body } = request.postDataJSON();
      if (action === "start") starts++;
      const data = await rpc(action, body);
      console.log("rpc", action, data.error || data.status || "ok");
      return send(data);
    }
    return route.abort();
  });
  const go = (path) => p.goto(root + path, { waitUntil: "domcontentloaded" });
  const wait = (n) => p.waitForTimeout(n);
  const click = (a) =>
    p
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  const shot = async (name, delay = 130) => {
    await wait(delay);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: dir + "/" + name + ".png" });
    console.log(name);
  };
  const views = async (name, selector) => {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await shot(name + "-" + width);
      assert.ok(
        await p.locator(selector).evaluateAll(
          (els) =>
            els.length &&
            els.every((e) => {
              const b = e.getBoundingClientRect();
              return (
                b.left >= -1 &&
                b.right <= innerWidth + 1 &&
                b.top >= -1 &&
                b.bottom <= innerHeight + 1
              );
            }),
        ),
        name + width,
      );
    }
    await p.setViewportSize({ width: 1366, height: 768 });
  };
  const flag = () =>
    p.addStyleTag({
      content:
        "body:after,dialog.hall:after{content:'TESTE LOCAL · DADOS SIMULADOS';position:fixed;bottom:1vh;left:1vw;z-index:10000;font:12px system-ui;color:#fac578;pointer-events:none;background:#0d0a15;padding:4px}",
    });
  const play = async (i, debug = true) => {
    await click("hero");
    await click("fighter" + i);
    await click("map");
    await click("difficulty");
    if (debug) {
      await click("tier4");
      await click("mode1");
    } else await click("competition");
    await click("start");
    await p.waitForFunction(() => window.testing?.().g?.time > 0.03);
    if (debug) {
      await p.waitForSelector("aside");
      await p.keyboard.press("F2");
      await p.evaluate(() => (run.god = true));
    }
  };
  if (!process.env.ONLY_COMBAT) {
    await go("studio.html");
    await p.waitForSelector("#rows button");
    await p.fill("#search", "corte-carmesim/swing");
    await p.locator("#rows button").first().click();
    await p.waitForSelector("#duration:text-matches('WAV')");
    await p.click("#play");
    await p.waitForSelector("#notice:text-matches('Reproduzindo')");
    await p.click("#pause");
    await p.click("#play");
    await p.click("#stop");
    await p.check("#loop");
    await p.click("#random");
    await p.click("#combo");
    await wait(465);
    await p.click("#stop");
    await p.click("#refresh");
    await p.fill("#search", "akane");
    await p.locator('[data-id$="/corte-carmesim/swing"]').click();
    await p.locator("#detail").evaluate((e) => (e.parentElement.scrollTop = 0));
    await views("studio", "#play,#copy");
    await p.click("#diagnosis summary");
    await p.locator("#diagnosis pre").scrollIntoViewIfNeeded();
    await shot("diagnostico");
    await go("gallery.html#impact");
    await p.locator("#impact canvas").scrollIntoViewIfNeeded();
    await p.check("#hear");
    await p.selectOption("#element", "5");
    await p.selectOption("#modeFX", "3");
    await p.click("#toggleFX");
    await p.fill("#progressFX", "18");
    await p
      .locator("#impact")
      .evaluate((e) => e.scrollIntoView({ block: "start" }));
    await shot("galeria-impacto", 400);
    await go("");
    await p.waitForSelector(".home nav");
    const profile = fresh();
    profile.bless[0] = 3;
    await p.evaluate(
      ([k, v]) => localStorage.setItem(k, JSON.stringify(v)),
      [key, profile],
    );
    await p.reload();
    await views("hall-menu", ".home nav button");
    await click("settings");
    await click("preset2");
    await views("feedback", ".mixer-title button");
    await click("preset1");
    await click("back");
    await p.waitForFunction(() => window.testing().music.mix.playing);
    await flag();
    await click("board");
    await p.getByText(/Nenhum resultado/).waitFor();
    await shot("vazio");
    fail = true;
    await p.click("#reloadHall");
    await p
      .locator(".hall-content")
      .filter({ hasText: /indisponível/ })
      .waitFor();
    await shot("sem-rede");
    await p.click(".hall .exit");
    fail = false;
    await play(4, false);
    assert.equal(await p.evaluate(() => testing().g.b.some(Boolean)), false);
    await p.waitForFunction(() => testing().g.time > 1);
    await db.exec(
      "update hall.sessions set started=now()-interval '7 minutes'",
    );
    await p.evaluate(() => {
      const g = testing().g;
      g.time = 384.19;
      g.l.fill(8, 0, 6);
      for (const i of g.hero.recipes) g.l[i] = 5;
      g.evolved.fill(true);
      g.xp.level = 78;
      g.kills = 2631;
      g.damage[0] = g.storm.damage[0] = 1732940;
      g.hp = 0;
    });
    await p.waitForSelector('[data-act="register"]');
    await shot("hall-fim");
    await click("register");
    await p.fill(".hall input", "Ayla da Lua");
    await shot("registro");
    await p.click(".enroll .primary");
    await p.getByText(/lugar geral/).waitFor();
    await shot("recibo", 2600);
    assert.equal(await p.evaluate(() => testing().save.bless[0]), 3);
    const players = ["Clã Bravio", "Lótus Azul", "Runa", "Errante"];
    for (let i = 0; i < 4; i++) {
      const uid = "30000000-0000-4000-8000-00000000000" + i;
      await db.query("insert into auth.users values($1)", [uid]);
      await rpc("rename", { name: players[i] }, uid);
      const cfg = {
        ...config,
        category: "competitive",
        tier: i,
        mode: i % 2 ? "turbo" : "normal",
      };
      const { id } = await rpc("start", cfg, uid);
      await db.query(
        "update hall.sessions set started=now()-interval '25 minutes' where id=$1",
        [id],
      );
      const result = await rpc(
        "finish",
        {
          session: id,
          config: cfg,
          summary: {
            ...base,
            ms: 350000 + i * 28000,
            kills: 1899 + i * 424,
            level: 45 + i,
            damage: 250001 + i * 13002,
            elites: 2,
            bosses: 1,
            build: {
              ...base.build,
              items: { ofuda: item(8, true), magatama: item(4) },
            },
          },
        },
        uid,
      );
      assert.ok(result.position, JSON.stringify(result));
    }
    await click("board");
    await p.waitForSelector(".standing.mine");
    await views(
      "ranking",
      ".hall header,.hall-filter select,.hall-foot button",
    );
    await p.selectOption('[data-filter="sort"]', "damage");
    await p.waitForSelector(".standing.mine");
    await shot("filtros");
    await p.click(".standing.mine");
    await p.waitForSelector(".hall-items");
    await shot("build");
    assert.doesNotMatch(
      await p.locator(".hall-detail").innerText(),
      /undefined|NaN/,
    );
    await p.click(".hall .exit");
    await p.click(".hall .exit");
    await click("home");
    await p.reload();
    await click("board");
    await p.getByText(/Nenhum resultado/).waitFor();
    assert.equal(auth, 1);
    await p.click(".hall .exit");
  }
  if (!process.env.ONLY_HALL) {
    const started = Date.now();
    await go("?laboratorio=1");
    await play(4);
    console.log("loadMs", Date.now() - started);
    const startVideo = () =>
      p.evaluate(() => {
        const canvas = document.querySelector("#stage canvas"),
          c = music.ctx,
          dest = c.createMediaStreamDestination();
        music.mix.master.connect(dest);
        const stream = canvas.captureStream(30);
        stream.addTrack(dest.stream.getAudioTracks()[0]);
        window.parts = [];
        const r = (window.rec = new MediaRecorder(stream, {
          mimeType: "video/webm",
          videoBitsPerSecond: 4400000,
        }));
        r.ondataavailable = (e) => parts.push(e.data);
        r.start(500);
      });
    const endVideo = async (name) => {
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
      await writeFile(dir + "/" + name + ".webm", Buffer.from(media, "base64"));
    };
    await p.evaluate(() => {
      const g = run;
      g.director.credit = -10000;
      g.mobs.length = 0;
      // Isole o vídeo das escolhas de nível e dos ataques de área dos inimigos.
      g.xp.level = 110;
      g.drops.length = g.hazards.length = 0;
      g.l.fill(0);
      g.storm.cd.fill(90);
      for (let i = 0; i < 6; i++) {
        const e = g.director.spawn(g, i, false, (Math.PI * 2 * i) / 6, 145);
        e.next = 100;
        e.hp = e.max = 500;
        e.speed = 0;
      }
    });
    await startVideo();
    for (const row of [0, 5, 6, 1, 2, 8, 9, 11]) {
      await p.evaluate((row) => {
        run.feedback.alternate = row;
        run.s.crit = Number(row === 11);
        for (const e of run.mobs) run.hit(e, 15, 0);
      }, row);
      await shot("impact-" + row, 40);
      await wait(335);
    }
    await p.evaluate(() => {
      for (const e of run.mobs) run.hit(e, 5000, 0);
      run.drops.length = 0;
    });
    await shot("fragmentacao", 105);
    await wait(600);
    for (const k of [4, 8, 10]) {
      await p.evaluate((k) => {
        if (run.state !== "play")
          throw Error("Cena interrompida: " + run.state);
        run.s.crit = 0;
        run.feedback.alternate = -1;
        const e = run.director.spawn(run, k, k === 4, 0, 158);
        e.speed = 0;
        run.hit(e, 3, 0);
      }, k);
      await wait(290);
      await p.evaluate((k) => {
        const e = run.nearest(run);
        if (!e || e.k !== k) throw Error("Alvo da demonstração");
        run.hit(e, 1e9, 2);
        run.drops.length = 0;
        if (!run.feedback.active.some((f) => f.death))
          throw Error("Sem animação de morte");
      }, k);
      await shot("morte-" + k, 260);
      await wait(k === 4 ? 580 : 1200);
    }
    await endVideo("impactos");
    for (const [idx, n] of [
      [3, 100],
      [2, 300],
      [4, 520],
    ]) {
      await go("?laboratorio=1");
      await play(idx);
      await p.keyboard.press("h");
      await p.keyboard.press("h");
      await p.evaluate((n) => {
        const g = run;
        g.mobs.length = 0;
        g.b[15] = 2;
        g.res = 100;
        g.director.credit = -10000;
        for (const i of g.hero.recipes.keys()) {
          g.l[i] = 8;
          g.evolved[i] = true;
          g.l[g.hero.recipes[i]] = 5;
        }
        for (let i = 6; i < 14 && g.l.slice(6).filter(Boolean).length < 6; i++)
          g.l[i] = 5;
        g.asc.mode = "auto";
        for (let i = 0; i < 500; i++) g.xp.add(g.xp.next - g.xp.current);
        g.refresh();
        for (let j = 0; j < n; j++) {
          const e = g.director.spawn(g, j % 8, false, j * 2.4, 65 + (j % 370));
          e.hp = e.max = 1e9;
        }
        g.grid.build(g.mobs);
        if (g.arc) g.arc.forceEcho = true;
      }, n);
      await p.waitForFunction(
        () => run.asc.total >= 500 && run.state === "play",
      );
      await startVideo();
      await p.keyboard.press("Space");
      await wait(1000);
      const stats = await p.evaluate(async () => {
        const frames = [],
          start = performance.now(),
          before = run.feedback.hits;
        let last = start,
          maxFX = 0,
          maxVoices = 0,
          maxPart = 0,
          zones = 0;
        while (performance.now() - start < 3500) {
          await new Promise(requestAnimationFrame);
          const now = performance.now();
          frames.push(now - last);
          last = now;
          maxFX = Math.max(maxFX, run.feedback.active.length);
          maxPart = Math.max(maxPart, run.feedback.particles);
          maxVoices = Math.max(maxVoices, music.mix.voices.size);
          zones = Math.max(zones, run.arc?.terrain.active.length || 0);
        }
        const sec = (last - start) / 1000;
        return {
          hero: run.hero.id,
          count: run.mobs.length,
          fps: frames.length / sec,
          ms: (1000 * sec) / frames.length,
          p95: frames.sort((a, b) => a - b)[Math.floor(0.95 * frames.length)],
          hits: (run.feedback.hits - before) / sec,
          maxFX,
          maxVoices,
          maxPart,
          zones,
          asc: run.asc.total,
          form: run.form,
          buffers: music.mix.buffers.size,
          heap: performance.memory?.usedJSHeapSize,
        };
      });
      console.log("metric", JSON.stringify(stats));
      assert.ok(
        stats.count >= n &&
          stats.form > 0 &&
          stats.hits > 0 &&
          stats.maxVoices <= 48,
      );
      await shot("horda-" + idx);
      await p.evaluate(() => {
        for (const e of run.mobs) run.hit(e, 1e11, 0);
        run.drops.length = 0;
      });
      const snapshot = shot("ruptura-" + idx, 65);
      console.log(
        "mass",
        await p.evaluate(async () => {
          const s = performance.now(),
            a = [];
          let particles = 0,
            fx = 0;
          while (performance.now() - s < 410) {
            await new Promise(requestAnimationFrame);
            a.push(performance.now());
            particles = Math.max(particles, run.feedback.particles);
            fx = Math.max(fx, run.feedback.active.length);
          }
          return { fx, particles, fps: (1000 * a.length) / (a.at(-1) - s) };
        }),
      );
      await snapshot;
      await wait(300);
      await endVideo("horda-" + idx);
    }
  }
  assert.equal(starts, process.env.ONLY_COMBAT ? 0 : 1);
  assert.deepEqual(errors, []);
  console.log("Navegador OK");
} finally {
  await browser.close();
  await server.close();
  await db.close();
  for (const f of fixtures) await unlink(f);
}
