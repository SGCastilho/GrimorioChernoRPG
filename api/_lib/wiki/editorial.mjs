import { connect } from './database.mjs';
import { fail } from '../admin/errors.mjs';
import { unavailable, invalidQuery } from './errors.mjs';
import { pagination, queryParams } from './validation.mjs';
import { localDatabase } from './local-provider.mjs';
import { formats, icons, validValue } from '../../../wiki/js/field-formats.js';

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const states = ['published', 'private', 'draft', 'archived'];
function id(value, nullable = false) {
  if (!(nullable && value === null) && (typeof value !== 'string' || !uuid.test(value))) invalidQuery();
  return value;
}
function string(value, max, required = false) {
  if (
    typeof value !== 'string' ||
    value.includes('\0') ||
    [...value].length > max ||
    (required && !value.trim())
  )
    invalidQuery();
  return value;
}
function handle(value) {
  if (!slug.test(string(value, 96, true))) invalidQuery();
  return value;
}
function keys(obj, fields) {
  if (
    !obj ||
    typeof obj !== 'object' ||
    Array.isArray(obj) ||
    Object.keys(obj).length !== fields.length ||
    fields.some((k) => !Object.hasOwn(obj, k))
  )
    invalidQuery();
}

async function rpc(config, name, args) {
  try {
    if (config.mode === 'mock') {
      const db = await localDatabase();
      // Names and parameter keys originate exclusively from the fixed mappings below.
      const params = Object.keys(args)
        .map((key, i) => key + ' => $' + (i + 1))
        .join(',');
      const values = Object.values(args).map((v) =>
        v && typeof v === 'object' ? JSON.stringify(v) : v
      );
      return (await db.query('select public.' + name + '(' + params + ') as result', values)).rows[0]
        .result;
    }
    const { data, error } = await connect(config).rpc(name, args);
    if (error) throw error;
    return data;
  } catch (error) {
    if (error.code === 'P0002') fail(404, 'NOT_FOUND', 'Registro indisponível.');
    if (error.code === '40001')
      fail(409, 'STALE_VERSION', 'O registro mudou. Recarregue antes de salvar.');
    if (error.code === '23505') fail(409, 'DUPLICATE_SLUG', 'Este slug já está em uso.');
    if (error.code === '23502')
      fail(400, 'REQUIRED', 'Preencha os atributos obrigatórios antes de publicar.');
    if (error.code === '23514')
      fail(
        400,
        'INCOMPATIBLE',
        'Definição ou valor incompatível. Confira o formato e as opções já utilizadas.'
      );
    if (['22023', '23503', '22P02', '22003'].includes(error.code)) invalidQuery();
    unavailable();
  }
}
export async function publicRead(request, config, op) {
  const allowed = {
    world: ['world'],
    article: ['world', 'slug', 'id'],
    catalog: ['world', 'q', 'type', 'page', 'limit', 'sort', 'tags']
  };
  if (!Object.hasOwn(allowed, op)) invalidQuery();
  const p = queryParams(request, ['op', ...allowed[op]]);
  const args = { op };
  if (op === 'article' && p.has('id')) {
    if (p.has('world') || p.has('slug')) invalidQuery();
    args.article_id = id(p.get('id'));
  } else {
    args.w = handle(p.get('world'));
    if (op === 'article') args.article = handle(p.get('slug'));
  }
  if (op === 'catalog') {
    if (p.has('sort') || p.has('tags')) return catalogPage(config, p, 'reader', args.w);
    const { offset, limit } = pagination(p);
    Object.assign(args, {
      q: string(p.get('q') ?? '', 160),
      kind: p.has('type') ? handle(p.get('type')) : '',
      skip_rows: offset,
      take_rows: limit
    });
  }
  return rpc(config, 'wiki_public_read', args);
}
export async function adminRead(request, config, op) {
  const allowed = {
    worlds: ['page', 'limit'],
    types: ['world'],
    settings: ['world'],
    entities: ['world', 'page', 'limit', 'q', 'type', 'status', 'sort', 'tags'],
    edit: ['world', 'id']
  };
  if (!Object.hasOwn(allowed, op)) invalidQuery();
  const p = queryParams(request, ['op', ...allowed[op]]);
  const args = { op };
  if (op !== 'worlds') args.w = id(p.get('world'));
  if (op === 'edit') args.e = id(p.get('id'));
  if (op === 'entities' && ['q', 'type', 'status', 'sort', 'tags'].some((key) => p.has(key))) {
    return catalogPage(config, p, 'editor', args.w.toLowerCase());
  }
  const { offset, limit } = pagination(p);
  return rpc(config, 'wiki_admin_read', { ...args, skip_rows: offset, take_rows: limit });
}
function catalogPage(config, params, audience, worldKey) {
  const sort = params.get('sort') ?? 'asc';
  const state = params.get('status') ?? '';
  if (
    !['asc', 'desc', ...(audience === 'editor' ? ['updated'] : [])].includes(sort) ||
    (state && !states.includes(state))
  )
    invalidQuery();
  const { offset, limit } = pagination(params);
  const type = params.get('type') ?? '';
  return rpc(config, 'wiki_catalog_page', {
    audience,
    world_key: worldKey,
    q: string(params.get('q') ?? '', 160),
    type_key: type ? handle(type) : '',
    state,
    sort_order: sort,
    skip_rows: offset,
    take_rows: limit,
    tag_filter: idList(params.get('tags') ? params.get('tags').split(',') : [])
  });
}
function idList(list) {
  if (!Array.isArray(list) || list.length > 100 || new Set(list).size !== list.length) invalidQuery();
  return list.map((value) => id(value));
}

function configCommand(config, op, data) {
  const common = ['world', 'version'];
  const layouts = {
    type: ['id', 'name', 'plural', 'slug', 'description', 'color', 'icon', 'position', 'archived'],
    tag: ['id', 'name', 'slug', 'color', 'archived'],
    duplicate: ['type', 'name', 'slug'],
    templates: ['type'],
    field: [
      'type',
      'id',
      'owner_id',
      'name',
      'slug',
      'help',
      'format',
      'options',
      'initial',
      'required',
      'private',
      'archived',
      'position'
    ]
  };
  keys(data, [...common, ...layouts[op]]);
  const { world, ...d } = data;
  if (!Number.isInteger(d.version) || d.version < 0 || d.version > 2147483646) invalidQuery();
  if ('type' in d) id(d.type);
  if ('id' in d) id(d.id, true);
  if ('owner_id' in d) id(d.owner_id, true);
  if ('slug' in d) handle(d.slug);
  if ('name' in d) string(d.name, op === 'tag' ? 100 : 160, true);
  if ('plural' in d) string(d.plural, 160, true);
  for (const key of ['description', 'help']) if (key in d) string(d[key], 2000);
  if ('position' in d && (!Number.isInteger(d.position) || Math.abs(d.position) > 1000000))
    invalidQuery();
  for (const key of ['archived', 'required', 'private'])
    if (key in d && typeof d[key] !== 'boolean') invalidQuery();
  if ('icon' in d && !icons.includes(d.icon)) invalidQuery();
  if ('color' in d && !/^#[0-9a-f]{6}$/i.test(d.color)) invalidQuery();
  if (op === 'field') {
    if (
      !Object.hasOwn(formats, d.format) ||
      !Array.isArray(d.options) ||
      d.options.length > 100 ||
      new Set(d.options).size !== d.options.length ||
      ['single', 'multi'].includes(d.format) !== Boolean(d.options.length)
    )
      invalidQuery();
    d.options.forEach((v) => string(v, 160, true));
    if (!validValue(d, d.initial)) invalidQuery();
  }
  return rpc(config, 'wiki_config_save', { w: id(world), op, d });
}
export async function command(config, op, data) {
  if (['type', 'field', 'templates', 'duplicate', 'tag'].includes(op))
    return configCommand(config, op, data);
  const fields = {
    world: ['id', 'version', 'name', 'slug', 'description', 'status'],
    draft: ['world', 'id', 'version', 'type', 'title', 'slug', 'summary', 'content', 'notes'],
    visibility: ['world', 'id', 'version', 'status']
  };
  if (!Object.hasOwn(fields, op)) invalidQuery();
  const advanced = op === 'draft' && data && Object.hasOwn(data, 'metadata');
  keys(data, advanced ? [...fields.draft, 'metadata'] : fields[op]);
  if (!Number.isSafeInteger(data.version) || data.version < 0 || data.version > 2147483646)
    invalidQuery();
  const expected = data.version;
  if (op !== 'draft' && !states.includes(data.status)) invalidQuery();
  if (op === 'world')
    return rpc(config, 'wiki_world_save', {
      w: id(data.id, true),
      expected,
      title: string(data.name, 160, true),
      handle: handle(data.slug),
      blurb: string(data.description, 2000),
      state: data.status
    });
  const entity = { w: id(data.world), e: id(data.id, op === 'draft'), expected };
  if (op === 'visibility') return rpc(config, 'wiki_visibility', { ...entity, state: data.status });
  keys(data.content, ['version', 'text']);
  if (data.content.version !== 1) invalidQuery();
  if (advanced) {
    const m = data.metadata;
    keys(m, ['version', 'values', 'secondary', 'tags']);
    idList(m.secondary);
    idList(m.tags);
    if (
      m.secondary.includes(data.type) ||
      !Number.isInteger(m.version) ||
      !m.values ||
      typeof m.values !== 'object' ||
      Array.isArray(m.values)
    )
      invalidQuery();
    const settings = await rpc(config, 'wiki_admin_read', { op: 'settings', w: entity.w });
    const type = settings.types.find((t) => t.id === id(data.type));
    if (!type) invalidQuery();
    if (m.version !== type.version)
      fail(409, 'STALE_VERSION', 'O template mudou. Recarregue antes de salvar.');
    const fields = [...type.fields];
    if (entity.e)
      fields.push(
        ...(await rpc(config, 'wiki_admin_read', { op: 'edit', w: entity.w, e: entity.e })).exclusive
      );
    for (const [key, value] of Object.entries(m.values)) {
      const f = fields.find((f) => f.id === key && f.type_id === data.type && !f.archived);
      if (!f || !validValue(f, value)) invalidQuery();
    }
  }
  return rpc(config, 'wiki_draft_save', {
    ...entity,
    kind: id(data.type),
    title: string(data.title, 240, true),
    handle: handle(data.slug),
    blurb: string(data.summary, 4000),
    doc: { version: 1, text: string(data.content.text, 40000) },
    notes: string(data.notes, 8000),
    ...(advanced ? { metadata: data.metadata } : {})
  });
}
