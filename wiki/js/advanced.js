import { el, action } from './common.js';
import { formats, icons, validValue } from './field-formats.js';

export function section(host, name, open = false) {
  const box = el('details', undefined, 'metadata-section');
  box.open = open;
  box.append(el('summary', name));
  host.append(box);
  return box;
}
function labeled(host, name, node) {
  const label = el('label', name);
  label.append(node);
  host.append(label);
  return node;
}
function input(host, name, value = '', type = 'text') {
  const node = el('input');
  node.type = type;
  if (type === 'checkbox') node.checked = Boolean(value);
  else node.value = value ?? '';
  return labeled(host, name, node);
}
function select(host, name, items, value) {
  const node = el('select');
  node.append(...items.map(([key, text]) => new Option(text, key)));
  if (value != null) node.value = value;
  return labeled(host, name, node);
}
export function slug(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96)
    .replace(/-$/, '');
}
function identity(host, row) {
  const name = input(host, 'Nome', row.name),
    handle = input(host, 'Slug', row.slug);
  let auto = !row.slug;
  name.oninput = () => {
    if (auto) handle.value = slug(name.value);
  };
  handle.oninput = () => {
    auto = !handle.value;
  };
  return () => ({ name: name.value.trim(), slug: handle.value });
}
function choices(host, name, list, selected) {
  const container = el('div', undefined, 'check-list');
  const search = input(host, 'Pesquisar ' + name, '', 'search');
  const ids = new Set(selected || []);
  for (const item of list) {
    const node = input(container, item.name, ids.has(item.id), 'checkbox');
    node.onchange = () => (node.checked ? ids.add(item.id) : ids.delete(item.id));
  }
  search.oninput = () => {
    for (const label of container.children)
      label.hidden = !label.textContent.toLocaleLowerCase().includes(search.value.toLocaleLowerCase());
  };
  host.append(container);
  return () => [...ids];
}
function reference(host, name, initial, ctx) {
  const search = input(host, 'Pesquisar entidade para ' + name, '', 'search');
  const results = select(host, name, [['', 'Sem referência']], null);
  let ticket = 0,
    timer;
  if (initial) results.add(new Option('Referência selecionada', initial, true, true));
  async function update() {
    const current = ++ticket;
    try {
      const data = await ctx.get('entities', {
        world: ctx.world,
        q: search.value,
        sort: 'asc',
        limit: 50
      });
      if (current !== ticket) return;
      const currentId = results.value;
      const items = data.items.map((item) => new Option(item.title, item.id));
      if (currentId && !data.items.some((item) => item.id === currentId)) {
        const entity = await ctx.get('edit', { world: ctx.world, id: currentId });
        items.unshift(new Option(entity.title, currentId));
      }
      if (current !== ticket) return;
      results.replaceChildren(new Option('Sem referência', ''), ...items);
      results.value = currentId;
    } catch (error) {
      if (current === ticket) ctx.status(error.message);
    }
  }
  search.oninput = () => {
    ticket++;
    clearTimeout(timer);
    timer = setTimeout(update, 200);
  };
  update();
  return () => results.value || null;
}
function valueControl(host, f, value, ctx, label = f.name) {
  if (f.format === 'reference') return reference(host, label, value, ctx);
  let node;
  if (f.format === 'long') {
    node = labeled(host, label, el('textarea'));
    node.value = value ?? '';
    node.maxLength = 8000;
  } else if (f.format === 'boolean')
    node = select(
      host,
      label,
      [
        ['', 'Sem valor'],
        ['true', 'Sim'],
        ['false', 'Não']
      ],
      value == null ? '' : String(value)
    );
  else if (['single', 'multi'].includes(f.format)) {
    node = select(
      host,
      label,
      [...(f.format === 'single' ? [['', 'Sem valor']] : []), ...f.options.map((v) => [v, v])],
      null
    );
    node.multiple = f.format === 'multi';
    for (const option of node.options)
      option.selected = Array.isArray(value)
        ? value.includes(option.value)
        : option.value === (value ?? '');
  } else {
    const numeric = ['integer', 'decimal'].includes(f.format);
    node = input(host, label, value, numeric ? 'number' : f.format === 'date' ? 'date' : 'text');
    if (numeric) node.step = f.format === 'integer' ? '1' : 'any';
    if (f.format === 'short') node.maxLength = 500;
  }
  return () => {
    let v = node.value || null;
    if (f.format === 'multi') v = [...node.selectedOptions].map((o) => o.value);
    if (v !== null && ['decimal', 'integer'].includes(f.format)) v = node.valueAsNumber;
    if (v !== null && f.format === 'boolean') v = v === 'true';
    if (!node.checkValidity() || !validValue(f, v)) throw Error('Confira o valor de ' + label + '.');
    return v;
  };
}

export function fieldForm(host, t, f, ctx, done, owner = null) {
  const form = el('div', undefined, 'definition-form');
  host.replaceChildren(form);
  const identityData = identity(form, f);
  const help = input(form, 'Ajuda', f.help);
  const format = select(form, 'Formato', Object.entries(formats), f.format || 'short');
  const lines = labeled(form, 'Opções (uma por linha)', el('textarea'));
  lines.value = (f.options || []).join('\n');
  const defaults = el('div');
  form.append(defaults);
  const position = input(form, 'Ordem', f.position ?? 0, 'number');
  const required = input(form, 'Obrigatório', f.required, 'checkbox'),
    privacy = input(form, 'Privado', f.private, 'checkbox'),
    archived = input(form, 'Arquivado', f.archived, 'checkbox');
  const allowed = () =>
    lines.value
      .split(/\r?\n/)
      .map((v) => v.trim())
      .filter(Boolean);
  let initial;
  function updateDefault(value) {
    const options = ['multi', 'single'].includes(format.value);
    lines.parentElement.hidden = !options;
    defaults.replaceChildren();
    initial = valueControl(
      defaults,
      { format: format.value, options: options ? allowed() : [] },
      value,
      ctx,
      'Valor padrão'
    );
  }
  format.onchange = () => updateDefault(null);
  lines.onchange = () => updateDefault(null);
  updateDefault(f.initial);
  form.append(
    ctx.button('Salvar atributo', async () => {
      const field = {
        ...identityData(),
        format: format.value,
        help: help.value,
        options: ['multi', 'single'].includes(format.value) ? allowed() : [],
        initial: initial(),
        position: Number(position.value),
        required: required.checked,
        private: privacy.checked,
        archived: archived.checked,
        id: f.id || null,
        type: t.id,
        version: t.version,
        owner_id: owner
      };
      await ctx.save('field', field);
      await done();
    }),
    ctx.button('Voltar', done)
  );
}

function tagForm(host, row, ctx, done) {
  const form = el('div', undefined, 'definition-form');
  host.replaceChildren(form);
  const data = identity(form, row),
    color = input(form, 'Cor', row.color || '#caa766', 'color'),
    archived = input(form, 'Arquivada', row.archived, 'checkbox');
  form.append(
    ctx.button('Salvar tag', async () => {
      const id = await ctx.save('tag', {
        ...data(),
        color: color.value,
        archived: archived.checked,
        id: row.id || null,
        version: row.version || 0
      });
      await done(id);
    })
  );
}

export function manager(host, settings, ctx, active = null, newType = false) {
  const navigation = el('div', undefined, 'actions');
  const body = el('div', undefined, 'definition-form');
  host.append(navigation, body);
  const refresh = async (id) => ctx.manage(id);
  function typeForm(t = {}) {
    body.replaceChildren(el('h3', t.name || 'Criar tipo'));
    const data = identity(body, t);
    const plural = input(body, 'Nome plural', t.plural);
    const description = input(body, 'Descrição', t.description);
    const icon = select(
      body,
      'Ícone',
      icons.map((i) => [i, i]),
      t.icon
    );
    const color = input(body, 'Cor', t.color || '#caa766', 'color');
    const position = input(body, 'Ordem de exibição', t.position ?? 0, 'number');
    const archived = input(body, 'Arquivado', !!t.archived_at, 'checkbox');
    body.append(
      ctx.button('Salvar tipo', async () => {
        const id = await ctx.save('type', {
          ...data(),
          plural: plural.value,
          description: description.value,
          icon: icon.value,
          color: color.value,
          position: Number(position.value),
          archived: archived.checked,
          id: t.id || null,
          version: t.version || 0
        });
        await refresh(id);
      })
    );
    if (!t.id) return;
    const attrs = section(body, 'Atributos do tipo', true);
    for (const f of t.fields)
      attrs.append(
        ctx.button(f.name + ' · ' + formats[f.format] + (f.archived ? ' · Arquivado' : ''), () => {
          fieldForm(body, t, f, ctx, () => refresh(t.id));
        })
      );
    attrs.append(ctx.button('Criar atributo', () => fieldForm(body, t, {}, ctx, () => refresh(t.id))));
    if (t.template_key)
      attrs.append(
        ctx.button('Instalar atributos sugeridos', async () => {
          await ctx.save('templates', { type: t.id, version: t.version });
          await refresh(t.id);
        })
      );
    const copy = section(body, 'Duplicar template');
    const copyData = identity(copy, { name: t.name + ' (cópia)', slug: t.slug + '-copia' });
    copy.append(
      ctx.button('Duplicar tipo', async () =>
        refresh(await ctx.save('duplicate', { ...copyData(), type: t.id, version: t.version }))
      )
    );
  }
  const menu = select(
    navigation,
    'Tipo para gerenciar',
    [
      ['', 'Escolha um tipo'],
      ...settings.types.map((t) => [t.id, t.name + (t.archived_at ? ' · Arquivado' : '')])
    ],
    active
  );
  menu.onchange = () =>
    menu.value ? typeForm(settings.types.find((t) => t.id === menu.value)) : body.replaceChildren();
  navigation.append(
    action('Criar tipo', () => {
      menu.value = '';
      typeForm();
    }),
    action('Gerenciar tags', () => {
      body.replaceChildren();
      const box = el('div');
      const tags = select(
        body,
        'Tag para gerenciar',
        [
          ['', 'Nova tag'],
          ...settings.tags.map((t) => [t.id, t.name + (t.archived ? ' · Arquivada' : '')])
        ],
        null
      );
      body.append(box);
      tags.onchange = () =>
        tagForm(box, settings.tags.find((t) => t.id === tags.value) || {}, ctx, () => refresh());
      tags.onchange();
    })
  );
  if (newType) typeForm();
  else if (active) menu.onchange();
}

export function editorialMetadata(host, row, type, settings, ctx) {
  const secondary = section(host, 'Também é'),
    attrs = section(host, 'Atributos', true),
    tags = section(host, 'Tags');
  const initialValues = { ...row.values };
  let selectedSecondary = [...(row.secondary || [])];
  let classify,
    controls = [];
  function renderType() {
    const t = settings.types.find((t) => t.id === type.value);
    secondary.replaceChildren(el('summary', 'Também é'));
    selectedSecondary = selectedSecondary.filter((id) => id !== t.id);
    classify = choices(
      secondary,
      'tipos',
      settings.types.filter((x) => x.id !== t.id && (!x.archived_at || row.secondary?.includes(x.id))),
      selectedSecondary
    );
    attrs.replaceChildren(el('summary', 'Atributos'));
    const fields = [...t.fields, ...(row.exclusive || []).filter((f) => f.type_id === t.id)]
      .filter((f) => !f.archived)
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
    controls = fields.map((f) => {
      const label = f.name + (f.required ? ' *' : '') + (f.private ? ' · Privado' : '');
      const read = valueControl(
        attrs,
        f,
        Object.hasOwn(initialValues, f.id) ? initialValues[f.id] : f.initial,
        ctx,
        label
      );
      if (f.help) attrs.append(el('small', f.help));
      return [f, read];
    });
    if (!fields.length) attrs.append(el('small', 'Este tipo ainda não possui atributos.'));
    if (row.id) {
      attrs.append(ctx.button('Atributo exclusivo', () => ctx.exclusive(t)));
      for (const f of (row.exclusive || []).filter((f) => f.type_id === t.id)) {
        attrs.append(ctx.button('Editar definição · ' + f.name, () => ctx.exclusive(t, f)));
      }
    }
  }
  let previousType = type.value;
  type.addEventListener('change', () => {
    try {
      for (const [f, read] of controls) initialValues[f.id] = read();
      selectedSecondary = classify();
      previousType = type.value;
      renderType();
    } catch (error) {
      type.value = previousType;
      ctx.status(error.message);
    }
  });
  renderType();
  const options = el('div'),
    create = section(tags, 'Criar tag');
  tags.insertBefore(options, create);
  let readTags;
  function drawTags(ids) {
    options.replaceChildren();
    readTags = choices(
      options,
      'tags',
      settings.tags.filter((t) => !t.archived || ids.includes(t.id)),
      ids
    );
  }
  drawTags(row.tags || []);
  const inlineForm = create.appendChild(el('div'));
  async function added(id) {
    settings.tags = (await ctx.get('settings', { world: ctx.world })).tags;
    drawTags([...readTags(), id]);
    create.open = false;
    ctx.changed(true);
    tagForm(inlineForm, {}, ctx, added);
  }
  tagForm(inlineForm, {}, ctx, added);
  return (publishing = false) => {
    const values = {};
    for (const [f, read] of controls) {
      const value = read();
      if (
        publishing &&
        f.required &&
        (value == null ||
          (typeof value === 'string' && !value.trim()) ||
          (Array.isArray(value) && !value.length))
      )
        throw Error('Preencha o atributo ' + f.name + '.');
      values[f.id] = value;
    }
    return {
      version: settings.types.find((t) => t.id === type.value).version,
      values,
      secondary: classify(),
      tags: readTags()
    };
  };
}
