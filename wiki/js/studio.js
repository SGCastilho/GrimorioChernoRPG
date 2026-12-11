import { request, el, action, link, renderArticle, sigil, contentText } from './common.js';

import { studioCatalog } from './studio-catalog.js';
import { manager, editorialMetadata, section, fieldForm } from './advanced.js';

const root = document.querySelector('#studio'),
  feedback = document.querySelector('#feedback');
const labels = { draft: 'Rascunho', published: 'Publicado', private: 'Privado', archived: 'Arquivado' };
let csrf,
  worlds = [],
  world,
  types = [],
  settings = {types:[],tags:[]},
  panel,
  details,
  dirty = false,
  busy = false;
function status(text) {
  feedback.textContent = text;
}
function changed(value) {
  dirty = value;
  if (value) status('Alterações não salvas.');
}
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});
function mayLeave() {
  return !dirty || confirm('Descartar as alterações não salvas?');
}
async function run(fn) {
  if (busy) return;
  busy = true;
  root.inert = true;
  try {
    await fn();
  } catch (error) {
    status(error.message);
  } finally {
    root.inert = false;
    busy = false;
  }
}
function button(text, fn) {
  return action(text, () => run(fn));
}
const get = async (op, params = {}) =>
  (await request('/api/wiki/admin?' + new URLSearchParams({ op, ...params }))).data;
const post = async (op, body) =>
  (
    await request('/api/wiki/admin?op=' + op, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify(body)
    })
  ).data;
function field(host, name, value = '', options = {}) {
  const label = el('label', name);
  const input = el(options.rows ? 'textarea' : 'input');
  if (options.rows) input.rows = options.rows;
  input.value = value;
  if (options.max) input.maxLength = options.max;
  input.addEventListener('input', () => changed(true));
  label.append(input);
  host.append(label);
  return input;
}
function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96)
    .replace(/-$/, '');
}
function slugField(host, title, value) {
  const input = field(host, 'Slug', value, { max: 96 });
  let auto = !value;
  input.oninput = () => {
    auto = !input.value;
  };
  title.addEventListener('input', () => {
    if (auto) input.value = slugify(title.value);
  });
  return input;
}
function toolbar(...nodes) {
  const box = el('div', undefined, 'actions');
  box.append(...nodes);
  return box;
}
function pageTitle(text) {
  panel.replaceChildren(el('h2', text));
  changed(false);
  status('');
  details.replaceChildren();
}
async function choose(id) {
  const nextWorld = worlds.find((w) => w.id === id) || worlds[0];
  settings = nextWorld ? await get('settings', { world: nextWorld.id }) : {types:[],tags:[]};
  world = nextWorld;
  types = settings.types;
  if (world) localStorage.setItem('grimorio.wiki.active', world.id);
  const aside = el('aside', undefined, 'panel context-panel'),
    label = el('label', 'Mundo ativo'),
    select = el('select');
  select.replaceChildren(...worlds.map((w) => new Option(w.name, w.id)));
  if (world) select.value = world.id;
  select.onchange = () => {
    const id = select.value;
    select.value = world?.id || '';
    if (mayLeave()) run(() => choose(id));
  };
  label.append(select);
  aside.append(el('h2', 'Contexto'));
  aside.append(
    label,
    button('Novo mundo', () => {
      if (mayLeave()) worldForm(null);
    })
  );
  if (world)
    aside.append(
      toolbar(
        button('Editar mundo', () => {
          if (mayLeave()) worldForm(world);
        }),
        button('Entidades', () => {
          if (mayLeave()) return listEntities();
        }),
        button('Tipos e atributos', () => { if (mayLeave()) return manage(); })
      )
    );
  details = el('section', undefined, 'context-details');
  aside.append(details);
  panel = el('section', undefined, 'panel studio-main');
  const layout = el('div', undefined, 'workspace');
  layout.append(panel, aside);
  root.replaceChildren(layout);
  if (world) await listEntities();
  else worldForm(null);
}
async function refresh(id) {
  const data = [];
  let page = 1;
  while (true) {
    const batch = await get('worlds', { page, limit: 50 });
    data.push(...batch.items);
    if (data.length >= batch.total || !batch.items.length) break;
    page++;
  }
  worlds = data;
  await choose(id);
}
function worldForm(w) {
  pageTitle(w ? 'Editar mundo' : 'Novo mundo');
  const title = field(panel, 'Nome', w?.name, { max: 160 }),
    slug = slugField(details, title, w?.slug),
    description = field(panel, 'Descrição', w?.description, { rows: 4, max: 2000 });
  const label = el('label', 'Estado'),
    state = el('select');
  state.setAttribute('aria-label', 'Estado');
  state.append(...Object.entries(labels).map(([key, text]) => new Option(text, key)));
  state.value = w?.status || 'draft';
  state.onchange = () => changed(true);
  label.append(state);
  details.append(label);
  if (w) details.append(dates(w));
  panel.append(
    button('Salvar mundo', async () => {
      if (
        (w?.status || 'draft') !== state.value &&
        !confirm(
          'Alterar o estado do mundo para ' +
            labels[state.value] +
            '? A visibilidade dos artigos acompanha o mundo.'
        )
      )
        return;
      const id = await post('world', {
        id: w?.id || null,
        version: w?.version || 0,
        name: title.value,
        slug: slug.value,
        description: description.value,
        status: state.value
      });
      changed(false);
      await refresh(id);
      status('Mundo salvo.');
    })
  );
}
function dates(row) {
  return el(
    'small',
    'Criado em ' +
      new Date(row.created_at).toLocaleString('pt-BR') +
      ' · Atualizado em ' +
      new Date(row.updated_at).toLocaleString('pt-BR')
  );
}
function listEntities() {
  pageTitle(world.name);
  details.append(el('span', labels[world.status], 'badge badge-' + world.status), dates(world));
  studioCatalog({
    panel, types, labels,
    load: params => get('entities', {world:world.id,...params}),
    edit: item => run(async () => editor(await get('edit', {world:world.id,id:item.id}))),
    create: pickType
  });
}
function context() {
  return {world:world.id,get,button,status,changed,manage,save:(op,d)=>post(op,{...d,world:world.id})};
}
async function manage(id=null,newType=false) {
  settings=await get('settings',{world:world.id});
  types=settings.types;
  pageTitle('Tipos e atributos');
  manager(panel,settings,context(),id,newType);
}
function pickType() {
  pageTitle('Nova entidade');
  panel.append(toolbar(el('p', 'Escolha o tipo de entidade.'),button('Criar tipo',()=>manage(null,true))));
  const grid = el('div', undefined, 'type-grid');
  panel.append(grid);
  for (const t of types.filter(t=>!t.archived_at)) {
    const b = button('', () =>
      editor({
        id: null,
        type: t.id,
        title: '',
        summary: '',
        slug: '',
        notes: '',
        content: { version: 1, text: '' },
        version: 0,
        status: 'draft'
      })
    );
    b.classList.add('type-tile');
    b.setAttribute('aria-label',t.name);
    b.append(sigil(t), el('span', t.name),el('small',t.fields.filter(f=>!f.archived).length+' atributos'));
    grid.append(b);
  }
}
function editor(row) {
  pageTitle(row.title || 'Nova entidade');
  details.append(el('span', labels[row.status], 'badge badge-' + row.status));
  const typeLabel = el('label', 'Tipo principal'),
    type = el('select');
  type.setAttribute('aria-label', 'Tipo principal');
  type.append(...types.filter(t=>!t.archived_at||t.id===row.type).map((t) => new Option(t.name, t.id)));
  type.value = row.type;
  type.onchange = () => changed(true);
  typeLabel.append(type);
  section(details,'Classificação principal',true).append(typeLabel);
  const metaHost=el('div');
  details.append(metaHost);
  metaHost.addEventListener('change',()=>changed(true));
  metaHost.addEventListener('input',event=>{if(event.target.type!=='search') changed(true);});
  const metadata=editorialMetadata(metaHost,row,type,settings,{...context(),exclusive:async(t,f={})=>{
    if(dirty) await save();
    pageTitle(f.id?'Editar atributo exclusivo':'Atributo exclusivo');
    const host=el('div');panel.append(host);
    fieldForm(host,t,f,context(),async()=>{
      settings=await get('settings',{world:world.id});types=settings.types;
      editor(await get('edit',{world:world.id,id:row.id}));
    },row.id);
  }});
  const title = field(panel, 'Título', row.title, { max: 240 }),
    slug = slugField(details, title, row.slug);
  const summary = field(panel, 'Resumo', row.summary, { rows: 3, max: 4000 });
  const content = field(panel, 'Artigo', contentText(row.content), { rows: 11, max: 40000 });
  title.classList.add('title-input');
  const privateNotes = el('details', undefined, 'private-notes');
  privateNotes.open = true;
  privateNotes.append(el('summary','Notas do mestre · Privadas'));
  const notes = field(privateNotes, 'Notas privadas do mestre', row.notes, { rows: 4, max: 8000 });
  panel.append(privateNotes);
  const preview = el('article', undefined, 'paper');
  preview.hidden = true;
  if (row.id) details.append(dates(row));
  async function save() {
    const saved = await post('draft', {
      id: row.id,
      world: world.id,
      version: row.version,
      type: type.value,
      title: title.value,
      slug: slug.value,
      summary: summary.value,
      content: { version: 1, text: content.value },
      notes: notes.value,
      metadata: metadata()
    });
    row.id = saved.id;
    row.version = saved.version;
    changed(false);
  }
  async function transition(state) {
    if(state==='published') metadata(true);
    if (!confirm('Confirmar a mudança para ' + labels[state] + '?')) return;
    if (dirty || !row.id) await save();
    await post('visibility', { world: world.id, id: row.id, version: row.version, status: state });
    editor(await get('edit', { world: world.id, id: row.id }));
    status(state === 'published' ? 'Publicação concluída.' : 'Estado atualizado.');
  }
  const commands = toolbar(
      button('Salvar rascunho', async () => {
        await save();
        editor(await get('edit', { world: world.id, id: row.id }));
        status('Rascunho salvo.');
      }),
      button('Pré-visualizar', async () => {
        const session = await request('/api/admin/session');
        if (!session.authenticated) throw Error('Entre novamente no Grimório Admin.');
        renderArticle(preview, {
          title: title.value,
          summary: summary.value,
          type_name: type.selectedOptions[0]?.textContent,
          content: { version: 1, text: content.value }
        });
        preview.hidden = false;
        preview.scrollIntoView({ block: 'nearest' });
      }),
      button('Publicar', () => transition('published'))
  );
  commands.classList.add('editor-commands');
  commands.firstElementChild.classList.add('primary');
  panel.insertBefore(commands, panel.children[1]);
  if (row.id)
    details.append(
      toolbar(
        button('Despublicar', () => transition('draft')),
        button('Tornar privada', () => transition('private')),
        button(row.status === 'archived' ? 'Restaurar rascunho' : 'Arquivar', () =>
          transition(row.status === 'archived' ? 'draft' : 'archived')
        )
      )
    );
  panel.append(preview);
}
run(async () => {
  const session = await request('/api/admin/session');
  if (!session.authenticated) {
    root.replaceChildren(link('Entrar no Grimório Admin', '/admin'));
    return;
  }
  csrf = session.csrfToken;
  const logout = document.getElementById('logout');
  logout.hidden = false;
  logout.onclick = () =>
    run(async () => {
      if (!mayLeave()) return;
      await request('/api/admin/logout', { method: 'POST', headers: { 'X-CSRF-Token': csrf } });
      changed(false);
      location.assign('/admin');
    });
  await refresh(localStorage.getItem('grimorio.wiki.active'));
});
