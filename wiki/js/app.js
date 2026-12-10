import { fetchWorlds } from './api.js';
import { catalog, individual, selectedWorld } from './catalog.js';

const byId = id => document.getElementById(id);
const choices = byId('choices');
const notice = byId('notice');
const paging = byId('paging');
const retry = byId('retry');
const title = byId('catalog-title');
const description = byId('description');
const placeholder = description.textContent;
let currentPage = 1;
let loadingVersion = 0;

function selectWorld(button, world) {
  for (const item of choices.children) item.setAttribute('aria-pressed', String(item === button));
  title.textContent = world.name;
  description.textContent = world.description;
  const url = new URL(location.href);
  url.searchParams.set('world', world.slug);
  history.replaceState({}, '', url);
  catalog(world);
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
  const version=++loadingVersion;
  choices.replaceChildren();
  document.getElementById('records').hidden=true;
  title.textContent = 'Em preparação';
  description.textContent = placeholder;
  notice.textContent = 'Carregando mundos…';
  paging.hidden = retry.hidden = true;
  try {
    const data = await fetchWorlds(page);
    if (version!==loadingVersion) return;
    currentPage = page;
    notice.textContent = data.worlds.length ? '' : 'Nenhum mundo publicado nesta página.';
    choices.replaceChildren(...data.worlds.map(worldButton));
    const requested=new URLSearchParams(location.search).get('world');
    const selected = data.worlds.findIndex(world => world.slug === requested);
    if (selected >= 0) selectWorld(choices.children[selected], data.worlds[selected]);
    else if (requested && page===1) await selectedWorld(requested);
    else if (choices.firstChild) selectWorld(choices.firstChild, data.worlds[0]);
    paging.hidden = page === 1 && !data.hasMore;
    byId('page').textContent = 'Página ' + page;
    byId('prev').disabled = page === 1;
    byId('next').disabled = !data.hasMore;
  } catch {
    if (version!==loadingVersion) return;
    notice.textContent = 'A Wiki está indisponível no momento. O compêndio continua acessível.';
    retry.hidden = false;
  }
}

byId('prev').addEventListener('click', () => load(currentPage - 1));
byId('next').addEventListener('click', () => load(currentPage + 1));
retry.addEventListener('click', () => load(currentPage));
const route=new URLSearchParams(location.search);
if(route.has('articleId')) individual({id:route.get('articleId')});
else if(route.has('slug')) individual({world:route.get('world'),slug:route.get('slug')});
else load(1);
