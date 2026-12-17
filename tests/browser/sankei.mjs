import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createDevServer } from '../../tools/dev-admin-server.mjs';

test('Sankei carrega arte, fontes e cenário na subpasta do jogo', async t => {
  const app = createDevServer();
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => app.close(resolve)));
  const base = 'http://127.0.0.1:' + app.address().port + '/games/sankei/';
  const browser = await chromium.launch({ executablePath: process.env.SANKEI_BROWSER_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  const failures = [];
  const loaded = new Set();
  page.on('pageerror', error => failures.push(error.message));
  page.on('requestfailed', request => failures.push(request.url()));
  page.on('response', response => {
    if (!response.ok()) failures.push(response.status() + ' ' + response.url());
    else loaded.add(response.url());
  });
  const click = action => page.locator('[data-act="' + action + '"]').click();
  async function checkScreen(name) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(image => image.decode()));
    });
    assert.deepEqual(failures, []);
    if (process.env.SANKEI_SCREENSHOTS) {
      await page.screenshot({ path: path.join(process.env.SANKEI_SCREENSHOTS, name + '.png') });
    }
  }

  await page.goto(base + 'index.html');
  await page.waitForSelector('[data-act="hero"]');
  await checkScreen('menu');
  assert.ok(loaded.has(base + 'assets/ui/crimson.webp'));
  assert.ok([...loaded].some(url => url.startsWith(base) && url.endsWith('.woff2')));
  await click('hero');
  await checkScreen('selecao');
  assert.ok(loaded.has(base + 'assets/characters/hinako/artwork/hinako-selection-halfbody.webp'));
  await click('mask');
  await checkScreen('yokai');
  await click('map');
  await checkScreen('cenario');
  await click('difficulty');
  await checkScreen('dificuldade');
  await click('start');
  await page.waitForSelector('#avatar');
  await page.waitForSelector('#stage canvas');
  await checkScreen('partida');
  for (const asset of ['environments/land.webp', 'characters/miko.png', 'shared/icons/jade-icon.png']) {
    assert.ok(loaded.has(base + 'assets/' + asset), asset);
  }

  await page.goto(base + 'index.html?laboratorio=1');
  await click('settings');
  const legacy = { version: 3, jade: 73, unlocked: [0, 1], options: { music: 32 } };
  await page.locator('input[type=file]').setInputFiles({
    name: 'anterior.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(legacy))
  });
  await click('yes');
  const download = page.waitForEvent('download');
  await click('export');
  const migrated = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  assert.equal(migrated.version, 8);
  assert.equal(migrated.bless.length, 22);
  assert.equal(migrated.awards.length, 57);
  assert.deepEqual(migrated.pendingAwards, []);
  assert.equal(migrated.jade, legacy.jade);
  assert.equal(migrated.options.music, legacy.options.music);
  assert.equal(migrated.unlocked[1], 1);
  assert.deepEqual(migrated.knowledge, [0, 0, 0, 0, 0, 0]);
  await click('back');
  await click('hero');
  await click('fighter2');
  await checkScreen('vaelan-producao');
  await click('map');
  await click('difficulty');
  await click('mode1');
  await checkScreen('turbo-producao');
  await click('start');
  await page.waitForSelector('#avatar[alt="Vaelan"]');
  assert.match(await page.locator('#rank').textContent(), /Turbo/);
  await page.waitForSelector('#stage canvas');
  await checkScreen('partida-vaelan');
  assert.equal(await page.evaluate(() => typeof window.run), 'undefined');
  for (const asset of ['artwork/vaelan-selection-halfbody.webp', 'portraits/vaelan-portrait.webp',
    'sprites/idle.png', 'icons/vaelan-lanca-icon.png']) {
    assert.ok(loaded.has(base + 'assets/characters/vaelan/' + asset), asset);
  }
  await page.goto(base + 'index.html');
  await click('hero');
  await click('fighter3');
  await checkScreen('mo-producao');
  await click('map');
  await click('difficulty');
  await click('start');
  await page.waitForSelector('#avatar[alt="Mo Feng"]');
  await page.waitForSelector('#stage canvas');
  await checkScreen('partida-mo');
  assert.ok(loaded.has(base + 'assets/characters/mo_feng/sprites/attack.png'));
  await page.keyboard.press('Escape');
  await click('book');
  await page.waitForSelector('#sheet');
  await page.getByText('Mo Feng', { exact: true }).first().scrollIntoViewIfNeeded();
  await checkScreen('grimorio-mo');
  await click('back');
  await click('settings');
  for (const key of ['hudStats', 'hudCooldown', 'hudTips']) {
    await page.locator('[data-k="' + key + '"]').uncheck();
  }
  await click('back');
  await page.keyboard.press('Escape');
  await page.waitForSelector('main.play', { state: 'attached' });
  await page.keyboard.press('h');
  await page.keyboard.press('h');
  assert.equal(await page.locator('#hud').getAttribute('data-expanded'), 'false');
  assert.equal(await page.locator('#hud').getAttribute('data-tips'), 'false');
  assert.equal(await page.locator('#gear .cooldown').count(), 0);
  await checkScreen('mo-minimo');
  assert.equal(await page.evaluate(() => typeof window.run), 'undefined');
});
