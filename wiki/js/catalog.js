import { request, el, link, action, renderArticle, sigil,tagFilter,tagBadges } from './common.js';
const read = async (op, params) =>
  (await request('/api/wiki/public?' + new URLSearchParams({ op, ...params }))).data;
const host = document.getElementById('records');
let generation = 0;
export async function individual(params) {
  const area = document.querySelector('main');
  area.replaceChildren(el('p', 'Carregando artigo…'));
  try {
    const article = await read('article', params);
    const paper = el('article', undefined, 'paper');
    renderArticle(paper, article);
    area.replaceChildren(
      link('← ' + article.world_name, '/wiki?' + new URLSearchParams({ world: article.world })),
      paper
    );
    document.title = article.title + ' · Grimório';
  } catch (error) {
    area.replaceChildren(link('← Catálogo', '/wiki'), el('p', error.message));
  }
}
export function catalog(world) {
  generation++;
  host.hidden = false;
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Buscar por nome ou resumo';
  search.maxLength = 160;
  search.setAttribute('aria-label', 'Pesquisar entidades');
  const types = el('select');
  types.setAttribute('aria-label', 'Filtrar por tipo');
  const sort = el('select');
  sort.setAttribute('aria-label', 'Ordenar entidades');
  sort.append(new Option('Título A–Z','asc'), new Option('Título Z–A','desc'));
  let page = 1,
    layout = 'cards',
    timer;
  const results = el('div', undefined, layout),
    info = el('p'),
    pager = el('div', undefined, 'toolbar');
  const toggle = action('Ver em lista', () => {
    layout = layout === 'cards' ? 'list' : 'cards';
    results.className = layout;
    toggle.textContent = layout === 'cards' ? 'Ver em lista' : 'Ver em cards';
  });
  const bar = el('div', undefined, 'toolbar');
  const tags=tagFilter();
  bar.append(search, types,tags.box, sort, toggle,action('Limpar filtros',()=>{
    search.value='';types.value='';tags.reset();sort.value='asc';page=1;update();
  }));
  host.replaceChildren(bar, info, results, pager);
  async function update() {
    if (!host.contains(search)) return;
    const seq = ++generation;
    info.textContent = 'Consultando catálogo…';
    results.replaceChildren();
    pager.replaceChildren();
    const filter = types.value;
    try {
      const data = await read('catalog', {
        world: world.slug,
        q: search.value,
        page,
        limit: 12,
        sort: sort.value,
        tags:tags.value(),
        ...(filter ? { type: filter } : {})
      });
      if (seq !== generation || !host.contains(search)) return;
      types.replaceChildren(
        new Option('Todos os tipos', ''),
        ...data.types.map((t) => new Option(t.name, t.slug))
      );
      types.value = filter;
      tags.draw(data.tags||[],()=>{page=1;update();});
      info.textContent = data.total === 0 ? 'Nenhuma entidade encontrada.'
        : data.total === 1 ? '1 entidade publicada' : data.total + ' entidades publicadas';
      for (const item of data.items) {
        const a = link('', '/wiki?' + new URLSearchParams({ articleId: item.id }));
        a.className = 'entry';
        a.append(
          sigil(item),
          el('small', item.type_name),
          el('h3', item.title),
          el('p', item.summary), tagBadges(item.tags,2)
        );
        results.append(a);
      }
      if (page > 1)
        pager.append(
          action('← Anterior', () => {
            page--;
            update();
          })
        );
      if (page * 12 < data.total)
        pager.append(
          action('Próxima →', () => {
            page++;
            update();
          })
        );
    } catch (error) {
      if (seq === generation) {
        info.textContent = error.message;
        pager.append(action('Tentar novamente', update));
      }
    }
  }
  search.oninput = () => {
    page = 1;
    generation++;
    clearTimeout(timer);
    timer = setTimeout(update, 180);
  };
  types.onchange = () => {
    page = 1;
    update();
  };
  sort.onchange = () => {page=1;update();};
  update();
}
export async function selectedWorld(slug) {
  const data = await read('world', { world: slug });
  document.getElementById('catalog-title').textContent = data.name;
  document.getElementById('description').textContent = data.description;
  catalog(data);
}
