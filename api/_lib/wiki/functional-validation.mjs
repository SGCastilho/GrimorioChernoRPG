import { fail } from '../admin/errors.mjs';
import { invalidQuery } from './errors.mjs';
export const bad = () => fail(400, 'INVALID_WIKI_INPUT', 'Confira os campos informados.');
export const missing = () => fail(404, 'WIKI_NOT_FOUND', 'Registro não encontrado.');
export const conflict = () => fail(409, 'WIKI_CONFLICT', 'O registro foi alterado ou o identificador já existe. Atualize a página.');
const states = ['draft','published','private','archived'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function id(v) { if (typeof v !== 'string' || !uuid.test(v)) bad(); return v.toLowerCase(); }
export function slug(v) { if (typeof v !== 'string' || v.length > 96 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) bad(); return v; }
export function str(v, max, required = false) { if (typeof v !== 'string' || v.length > max || v.includes('\0') || (required && !v.trim())) bad(); return v.trim(); }
function state(v) { if (!states.includes(v)) bad(); return v; }
function keys(o, fields) { if (Object.keys(o).some(k => !fields.includes(k))) bad(); }
export function command(o) {
  switch (o.action) {
    case 'world.create': keys(o,['action','slug','name','description','status']); return {action:o.action,slug:slug(o.slug),name:str(o.name,160,true),description:str(o.description,2000),status:state(o.status)};
    case 'world.update': keys(o,['action','id','name','description','status','expectedUpdatedAt']); return {action:o.action,id:id(o.id),name:str(o.name,160,true),description:str(o.description,2000),status:state(o.status),expectedUpdatedAt:str(o.expectedUpdatedAt,80,true)};
    case 'type.create': keys(o,['action','worldId','slug','name']); return {action:o.action,worldId:id(o.worldId),slug:slug(o.slug),name:str(o.name,160,true)};
    case 'entity.create': keys(o,['action','worldId','typeId','slug','title','summary','body']); return {action:o.action,worldId:id(o.worldId),typeId:id(o.typeId),slug:slug(o.slug),...text(o)};
    case 'entity.save': keys(o,['action','id','worldId','expectedRevisionId','title','summary','body']); return {action:o.action,id:id(o.id),worldId:id(o.worldId),expectedRevisionId:id(o.expectedRevisionId),...text(o)};
    case 'entity.state': keys(o,['action','id','worldId','expectedRevisionId','expectedUpdatedAt','status']); return {action:o.action,id:id(o.id),worldId:id(o.worldId),expectedRevisionId:id(o.expectedRevisionId),expectedUpdatedAt:str(o.expectedUpdatedAt,80,true),status:state(o.status)};
    default: bad();
  }
}
function text(o) { return {title:str(o.title,240,true),summary:str(o.summary,4000),body:str(o.body,20000)}; }
export function catalogParams(p, window, admin=false) {
  const world = p.get('world');
  if (!world) invalidQuery();
  return {world:admin?id(world):slug(world),query:str(p.get('q')??'',120),type:p.has('type')?slug(p.get('type')):'',...window};
}
