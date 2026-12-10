import { fetchWorlds } from './api.js';

const byId = id => document.getElementById(id);
const choices = byId('choices');
const notice = byId('notice');
const paging = byId('paging');
const retry = byId('retry');
const title = byId('catalog-title');
const description = byId('description');
const placeholder = description.textContent;
let currentPage = 1;

function selectWorld(button, world) {
  for (const item of choices.children) item.setAttribute('aria-pressed', String(item === button));
  title.textContent = world.name;
  description.textContent = world.description;
}

function worldButton(world) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = world.name;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => selectWorld(button, world));
  return button;
}

async function load(page) {
  choices.replaceChildren();
  title.textContent = 'Em preparação';
  description.textContent = placeholder;
  notice.textContent = 'Carregando mundos…';
  paging.hidden = retry.hidden = true;
  try {
    const data = await fetchWorlds(page);
    currentPage = page;
    notice.textContent = data.worlds.length ? '' : 'Nenhum mundo publicado nesta página.';
    choices.replaceChildren(...data.worlds.map(worldButton));
    if (choices.firstChild) selectWorld(choices.firstChild, data.worlds[0]);
    paging.hidden = page === 1 && !data.hasMore;
    byId('page').textContent = 'Página ' + page;
    byId('prev').disabled = page === 1;
    byId('next').disabled = !data.hasMore;
  } catch {
    notice.textContent = 'A Wiki está indisponível no momento. O compêndio continua acessível.';
    retry.hidden = false;
  }
}

byId('prev').addEventListener('click', () => load(currentPage - 1));
byId('next').addEventListener('click', () => load(currentPage + 1));
retry.addEventListener('click', () => load(currentPage));
load(1);
