import {action,el,sigil,tagFilter,tagBadges} from './common.js';

function select(label, options) {
  const node = el('select');
  node.setAttribute('aria-label', label);
  node.append(...options.map(([value, text]) => new Option(text, value)));
  return node;
}

export function studioCatalog({panel,types,labels,load,edit,create}) {
  const header = el('div', undefined, 'catalog-heading');
  const description = el('p', 'Consultando entidades…');
  description.setAttribute('role','status');
  const add = action('Nova entidade', create);
  add.className = 'primary';
  header.append(description, add);

  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Pesquisar por título';
  search.setAttribute('aria-label', 'Pesquisar por título');
  search.maxLength = 160;
  const type = select('Tipo de entidade', [['','Todos os tipos'], ...types.map(t => [t.slug,t.name])]);
  const state = select('Estado de publicação', [['','Todos os estados'], ...Object.entries(labels)]);
  const sort = select('Ordenar entidades', [['asc','Título A–Z'], ['desc','Título Z–A'], ['updated','Atualização recente']]);
  const list = el('div', undefined, 'cards');
  const pager = el('nav', undefined, 'toolbar');
  pager.setAttribute('aria-label','Páginas de entidades');
  const layout = action('Ver em lista', () => {
    const cards = list.className === 'cards';
    list.className = cards ? 'list' : 'cards';
    layout.textContent = cards ? 'Ver em cards' : 'Ver em lista';
  });
  const controls = el('div', undefined, 'catalog-controls');
  const tags=tagFilter();
  controls.append(search, type, tags.box,state, sort, layout, action('Limpar filtros',()=>{
    search.value=type.value=state.value='';tags.reset();sort.value='asc';refilter(0);
  }));
  panel.append(header, controls, list, pager);

  const limit = 12;
  let page = 1;
  let revision = 0;
  let timer;
  async function update() {
    if (!panel.contains(controls)) return;
    const ticket = ++revision;
    description.textContent = 'Consultando entidades…';
    list.replaceChildren();
    pager.replaceChildren();
    try {
      const batch = await load({page,limit,q:search.value,type:type.value,status:state.value,sort:sort.value,tags:tags.value()});
      if (ticket !== revision || !panel.contains(controls)) return;
      tags.draw(batch.tags||[],()=>refilter(0));
      description.textContent = batch.total === 1 ? '1 entidade' : batch.total + ' entidades';
      for (const item of batch.items) {
        const card = action('', () => edit(item));
        card.className = 'entry editorial-entry';
        card.setAttribute('aria-label', item.title);
        const details = el('div', undefined, 'entry-details');
        details.append(el('small',item.type_name),el('h3',item.title),
          el('span',labels[item.status],'badge badge-' + item.status));
        details.append(tagBadges(item.tags,2));
        card.append(sigil(item), details);
        list.append(card);
      }
      if (!batch.items.length) {
        list.append(el('p',search.value || type.value || state.value || tags.value()
          ? 'Nenhuma entidade corresponde aos filtros.' : 'Este mundo ainda não tem entidades.','empty-state'));
      }
      if (page > 1) pager.append(action('← Anterior', () => {page--;update();}));
      if (batch.total > limit) pager.append(el('span','Página '+page+' de '+Math.ceil(batch.total/limit)));
      if (page*limit < batch.total) pager.append(action('Próxima →', () => {page++;update();}));
    } catch (error) {
      if (ticket !== revision || !panel.contains(controls)) return;
      description.textContent = error.message;
      pager.append(action('Tentar novamente',update));
    }
  }
  function refilter(delay) {
    page = 1;
    revision++;
    clearTimeout(timer);
    timer = setTimeout(update, delay);
  }
  search.addEventListener('input', () => refilter(180));
  for (const control of [type,state,sort]) control.addEventListener('change', () => refilter(0));
  update();
}
