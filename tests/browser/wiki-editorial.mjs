import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright-core';
import { hashPassword } from '../../api/_lib/admin/auth.mjs';
import { createDevServer } from '../../tools/dev-admin-server.mjs';
import { localDatabase } from '../../tools/wiki-local-db.mjs';

test('oficina, publicação, URL estável e leitura responsiva em Chromium', async (t) => {
  const password = randomBytes(32).toString('hex');
  Object.assign(process.env, {
    NODE_ENV: 'test',
    GRIMORIO_WIKI_ENABLED: 'true',
    GRIMORIO_WIKI_MODE: 'mock',
    GRIMORIO_SESSION_SECRET: randomBytes(32).toString('hex'),
    GRIMORIO_ADMIN_PASSWORD_HASH: await hashPassword(password)
  });
  delete process.env.WIKI_LOCAL_DATA_DIR;
  const app = createDevServer();
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => app.close(resolve)));
  const browser = await chromium.launch({ executablePath: process.env.WIKI_BROWSER_PATH || undefined });
  t.after(() => browser.close());
  t.after(async () => {
    await (await localDatabase()).close();
  });
  const origin = 'http://127.0.0.1:' + app.address().port;
  const studio = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const reader = await browser.newPage({ viewport: { width: 360, height: 780 } });
  const errors = [];
  for (const page of [studio, reader]) page.on('pageerror', (error) => errors.push(error.name));
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  const title = 'Divindade fictícia de teste',
    notes = 'Somente o mestre conhece a sentinela privada';
  const material = '<img src=x onerror="document.body.dataset.inseguro=1">';
  studio.on('dialog', (d) => d.accept());
  await studio.goto(origin + '/admin');
  await studio.getByLabel('Senha').fill(password);
  await button(studio, 'Entrar').click();
  await studio.getByRole('link', { name: 'Gerenciar Wiki' }).click();
  await button(studio, 'Novo mundo').click();
  await studio.getByLabel('Nome', { exact: true }).fill('Teste fictício do navegador');
  await button(studio, 'Salvar mundo').click();
  await button(studio, 'Nova entidade').click();
  await studio.getByRole('button', { name: 'Divindade', exact: true }).click();
  await studio.getByLabel('Título').fill(title);
  await studio.getByLabel('Resumo', { exact: true }).fill('Resumo público fictício');
  await studio.getByLabel('Artigo', { exact: true }).fill(material);
  await studio.getByLabel('Notas privadas do mestre').fill(notes);
  await button(studio, 'Salvar rascunho').click();
  await studio.getByText('Rascunho salvo.', { exact: true }).waitFor();
  await button(studio, 'Pré-visualizar').click();
  await studio
    .locator('article.paper:not([hidden])')
    .waitFor({ timeout: 5000 })
    .catch(async (error) => {
      throw new Error('Prévia indisponível. ' + (await studio.locator('#feedback').innerText()), {
        cause: error
      });
    });
  assert.equal(await studio.locator('.article-body').textContent(), material);
  const fit = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  assert.equal(await fit(studio), true);
  await button(studio, 'Editar mundo').click();
  await studio.getByLabel('Estado', { exact: true }).selectOption('published');
  await button(studio, 'Salvar mundo').click();
  await studio.getByText('Mundo salvo.', { exact: true }).waitFor();
  const catalogue = origin + '/wiki?world=teste-ficticio-do-navegador';
  await reader.goto(catalogue);
  await reader.getByText('Nenhuma entidade encontrada.').waitFor();
  await button(studio, title).click();
  await button(studio, 'Publicar').click();
  await studio.getByText('Estado atualizado.').waitFor();
  await reader.reload();
  await button(reader, 'Ver em lista').click();
  await reader.getByRole('link', { name: new RegExp(title) }).click();
  await reader.getByRole('heading', { name: title }).waitFor();
  const share = reader.url();
  await reader.reload();
  await reader.getByText(material, { exact: true }).waitFor();
  assert.equal(await reader.locator('main img').count(), 0);
  assert.equal((await reader.locator('body').innerText()).includes(notes), false);
  assert.equal(await fit(reader), true);
  await studio.getByLabel('Título').fill('Segunda revisão fictícia');
  await button(studio, 'Salvar rascunho').click();
  await studio.getByText('Rascunho salvo.').waitFor();
  await reader.goto(share);
  await reader.getByRole('heading', { name: title }).waitFor();
  await button(studio, 'Publicar').click();
  await studio.getByText('Estado atualizado.').waitFor();
  await reader.setViewportSize({ width: 1366, height: 900 });
  await reader.reload();
  await reader.getByRole('heading', { name: 'Segunda revisão fictícia' }).waitFor();
  await button(studio, 'Despublicar').click();
  await studio.getByText('Estado atualizado.').waitFor();
  await reader.reload();
  await reader.getByText('Registro indisponível.').waitFor();
  assert.deepEqual(errors, []);
  await reader.close();
  await studio.close();
});
