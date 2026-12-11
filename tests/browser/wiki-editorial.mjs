import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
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
  const capture = async (page,name) => {
    if (process.env.WIKI_SCREENSHOTS) await page.screenshot({
      path:path.join(process.env.WIKI_SCREENSHOTS,name+'.png'),
      animations:'disabled',
      fullPage:name === 'catalogo-notebook'
    });
  };
  const studio = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const reader = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await reader.route('**/*',route => route.request().url().startsWith(origin+'/') ? route.continue() : route.abort());
  const errors = [];
  for (const page of [studio, reader]) page.on('pageerror', (error) => errors.push(error.name));
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  const title = 'Divindade fictícia de teste',
    notes = 'Somente o mestre conhece a sentinela privada';
  const material = '<img src=x onerror="document.body.dataset.inseguro=1">';
  await reader.goto(origin + '/#/home');
  await button(reader,'Abrir menu').click();
  const classes = reader.locator('.classes-toggle');
  await classes.waitFor();
  assert.equal(await classes.getAttribute('aria-expanded'),'false');
  await classes.press('Space');
  assert.equal(await classes.getAttribute('aria-expanded'),'true');
  const classLinks = reader.locator('#classNavItems a[href^="#/class/"]');
  assert.equal(await classLinks.count(), Number(await classes.locator('.nav-subcount').textContent()));
  const classLink = await classLinks.first().getAttribute('href');
  await reader.reload();
  await button(reader,'Abrir menu').click();
  assert.equal(await classes.getAttribute('aria-expanded'),'true');
  await classes.click();
  assert.equal(await classes.getAttribute('aria-expanded'),'false');
  await reader.goto(origin+'/'+classLink);
  await reader.locator('#classNavItems a.active').waitFor({state:'attached'});
  assert.equal(await classes.getAttribute('aria-expanded'),'true');
  assert.equal(await reader.evaluate(()=>[...document.body.childNodes].some(n=>n.nodeType===3&&n.textContent.includes(String.fromCharCode(92)+'n'))),false);
  await reader.setViewportSize({width:1366,height:900});
  await reader.locator('#sidebar').hover();
  await reader.getByRole('button',{name:'Fixar menu lateral'}).click();
  await reader.locator('#sidebar.is-pinned').waitFor();
  await capture(reader,'compendio-desktop');
  await reader.locator('#navContent a[href="/wiki"]').click();
  await reader.getByRole('heading',{name:'Wiki de mundos'}).waitFor();
  await reader.locator('#navContent a[href="/#/home"]').click();
  await reader.waitForURL('**/#/home');
  studio.on('dialog', (d) => d.accept());
  await studio.goto(origin + '/admin');
  await studio.getByLabel('Senha').fill(password);
  await button(studio, 'Entrar').click();
  await studio.getByRole('link', { name: 'Gerenciar Wiki' }).click();
  await button(studio, 'Novo mundo').click();
  await studio.getByLabel('Nome', { exact: true }).fill('Teste fictício do navegador');
  await button(studio, 'Salvar mundo').click();
  await button(studio, 'Nova entidade').click();
  await studio.setViewportSize({width:1024,height:768});
  await studio.getByRole('button',{name:'Divindade',exact:true}).waitFor();
  await capture(studio,'tipos-notebook');
  await studio.getByRole('button', { name: 'Divindade', exact: true }).click();
  assert.equal(await studio.locator('.context-panel select[aria-label="Tipo principal"]').count(),1);
  await studio.setViewportSize({width:390,height:844});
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
  await capture(studio,'editor-mobile');
  await button(studio, 'Editar mundo').click();
  await studio.getByLabel('Estado', { exact: true }).selectOption('published');
  await button(studio, 'Salvar mundo').click();
  await studio.getByText('Mundo salvo.', { exact: true }).waitFor();
  await studio.getByRole('searchbox',{name:'Pesquisar por título'}).fill('resultado inexistente');
  await studio.getByText('Nenhuma entidade corresponde aos filtros.').waitFor();
  await studio.getByRole('searchbox',{name:'Pesquisar por título'}).fill('');
  await studio.getByLabel('Tipo de entidade').selectOption('divindade');
  await studio.getByLabel('Estado de publicação').selectOption('draft');
  await studio.getByLabel('Ordenar entidades').selectOption('desc');
  await button(studio,title).waitFor();
  await studio.setViewportSize({width:1366,height:900});
  await capture(studio,'oficina-desktop');
  const catalogue = origin + '/wiki?world=teste-ficticio-do-navegador';
  await reader.goto(catalogue);
  await reader.getByText('Nenhuma entidade encontrada.').waitFor();
  await button(studio, title).click();
  await button(studio, 'Publicar').click();
  await studio.getByText('Publicação concluída.').waitFor();
  await reader.reload();
  await reader.setViewportSize({width:1024,height:768});
  await reader.getByRole('link',{name:new RegExp(title)}).waitFor();
  await capture(reader,'catalogo-notebook');
  await button(reader, 'Ver em lista').click();
  await reader.setViewportSize({width:360,height:780});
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
  await studio.getByText('Publicação concluída.').waitFor();
  await reader.setViewportSize({ width: 1366, height: 900 });
  await reader.reload();
  await reader.getByRole('heading', { name: 'Segunda revisão fictícia' }).waitFor();
  await button(studio, 'Despublicar').click();
  await studio.getByText('Estado atualizado.').waitFor();
  await reader.reload();
  await reader.getByText('Registro indisponível.').waitFor();
  await button(studio,'Tipos e atributos').click();
  await button(studio,'Criar tipo').click();
  await studio.getByLabel('Nome',{exact:true}).first().fill('Guardião Espiritual');
  await studio.getByLabel('Nome plural').fill('Guardiões Espirituais');
  await studio.getByLabel('Ícone').selectOption('☀');
  await studio.getByLabel('Cor',{exact:true}).fill('#aa7733');
  await button(studio,'Salvar tipo').click();
  for(const [field,privateField] of [['Domínio',false],['Segredo',true]]) {
    await button(studio,'Criar atributo').click();
    await studio.getByLabel('Nome',{exact:true}).fill(field);
    if(privateField) await studio.getByLabel('Privado',{exact:true}).check();
    await button(studio,'Salvar atributo').click();
    await studio.getByRole('button',{name:field+' · Texto curto',exact:true}).waitFor();
  }
  await button(studio,'Entidades').click();
  await button(studio,'Nova entidade').click();
  await button(studio,'Guardião Espiritual').click();
  await studio.getByLabel('Título').fill('Sentinela fictícia');
  await studio.getByLabel('Domínio',{exact:true}).fill('Bosque');
  await studio.getByLabel('Segredo · Privado').fill('Sentinela privada do atributo');
  await studio.getByText('Também é',{exact:true}).click();
  await studio.getByRole('checkbox',{name:'Divindade',exact:true}).check();
  await studio.locator('.context-details summary').filter({hasText:/^Tags$/}).click();
  await studio.getByText('Criar tag',{exact:true}).click();
  await studio.getByLabel('Nome',{exact:true}).fill('Floresta');
  await button(studio,'Salvar tag').click();
  await studio.getByRole('checkbox',{name:'Floresta',exact:true}).waitFor();
  await button(studio,'Salvar rascunho').click();
  await studio.getByText('Rascunho salvo.',{exact:true}).waitFor();
  await button(studio,'Publicar').click();
  await studio.getByText('Publicação concluída.',{exact:true}).waitFor();
  await reader.goto(catalogue);
  await reader.getByLabel('Filtrar por tipo').selectOption('divindade');
  await reader.locator('.tag-filter summary').click();
  await reader.getByLabel('Floresta',{exact:true}).check();
  await reader.getByText('1 entidade publicada',{exact:true}).waitFor();
  await reader.getByRole('link',{name:/Sentinela fictícia/}).click();
  await reader.getByText('Bosque',{exact:true}).waitFor();
  assert.ok(!(await reader.locator('main').innerText()).includes('Segredo'));
  await studio.getByLabel('Domínio',{exact:true}).fill('Lago');
  await button(studio,'Salvar rascunho').click();
  await studio.getByText('Rascunho salvo.',{exact:true}).waitFor();
  await reader.reload();
  await reader.getByText('Bosque',{exact:true}).waitFor();
  for(const width of [390,1024,1366]){
    await reader.setViewportSize({width,height:844});
    assert.equal(await fit(reader),true);
    await capture(reader,'ficha-'+width);
  }
  assert.deepEqual(errors, []);
  await reader.close();
  await studio.close();
});
