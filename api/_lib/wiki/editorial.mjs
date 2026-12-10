import { connect } from './database.mjs';
import { fail } from '../admin/errors.mjs';
import { unavailable, invalidQuery } from './errors.mjs';
import { pagination, queryParams } from './validation.mjs';
import { localDatabase } from './local-provider.mjs';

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
    if (['22023', '23503', '23514', '23502'].includes(error.code)) invalidQuery();
    unavailable();
  }
}
export async function publicRead(request, config, op) {
  const allowed = {
    world: ['world'],
    article: ['world', 'slug', 'id'],
    catalog: ['world', 'q', 'type', 'page', 'limit', 'sort']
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
    if (p.has('sort')) return catalogPage(config, p, 'reader', args.w);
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
    entities: ['world', 'page', 'limit', 'q', 'type', 'status', 'sort'],
    edit: ['world', 'id']
  };
  if (!Object.hasOwn(allowed, op)) invalidQuery();
  const p = queryParams(request, ['op', ...allowed[op]]);
  const args = { op };
  if (op !== 'worlds') args.w = id(p.get('world'));
  if (op === 'edit') args.e = id(p.get('id'));
  if (op === 'entities' && ['q','type','status','sort'].some(key => p.has(key))) {
    return catalogPage(config, p, 'editor', args.w.toLowerCase());
  }
  const { offset, limit } = pagination(p);
  return rpc(config, 'wiki_admin_read', { ...args, skip_rows: offset, take_rows: limit });
}
function catalogPage(config, params, audience, worldKey) {
  const sort = params.get('sort') ?? 'asc';
  const state = params.get('status') ?? '';
  if (!['asc','desc',...(audience === 'editor' ? ['updated'] : [])].includes(sort)
    || (state && !states.includes(state))) invalidQuery();
  const {offset,limit} = pagination(params);
  const type = params.get('type') ?? '';
  return rpc(config, 'wiki_catalog_page', {
    audience, world_key:worldKey, q:string(params.get('q') ?? '',160),
    type_key:type ? handle(type) : '', state, sort_order:sort, skip_rows:offset, take_rows:limit
  });
}
export function command(config, op, data) {
  const fields = {
    world: ['id', 'version', 'name', 'slug', 'description', 'status'],
    draft: ['world', 'id', 'version', 'type', 'title', 'slug', 'summary', 'content', 'notes'],
    visibility: ['world', 'id', 'version', 'status']
  };
  if (!Object.hasOwn(fields, op)) invalidQuery();
  keys(data, fields[op]);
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
  return rpc(config, 'wiki_draft_save', {
    ...entity,
    kind: id(data.type),
    title: string(data.title, 240, true),
    handle: handle(data.slug),
    blurb: string(data.summary, 4000),
    doc: { version: 1, text: string(data.content.text, 40000) },
    notes: string(data.notes, 8000)
  });
}
