import { randomUUID } from 'node:crypto';
import { conflict, missing } from './functional-validation.mjs';
const types = [], entities = [];
const defaults = [['personagem','Personagem'],['divindade','Divindade'],['local','Local'],['organizacao','Organização'],['criatura','Criatura'],['item','Item'],['evento','Evento'],['conceito','Conceito'],['raca','Raça'],['resumo-de-sessao','Resumo de sessão'],['rota','Rota']];
let clock = 0;
const now = () => new Date(clock = Math.max(Date.now(), clock+1)).toISOString();
function latest(e) { return e.revisions.at(-1); }
function record(e,t,r,admin,detail=false) {
  const basic={slug:e.slug,title:r.title,summary:r.summary,typeName:t.name};
  if (!detail) basic.type=t.slug; else basic.body=r.body;
  if(admin) Object.assign(basic,{id:e.id,status:e.status,updatedAt:e.updatedAt,revisionId:r.id},detail?{worldId:e.worldId,typeId:e.typeId}:{});
  return basic;
}
export function functionalMock(worlds) {
  function world(key,admin) { const w=worlds.find(w=>admin?w.id===key:w.slug===key&&w.status==='published'); if(!w) missing(); return w; }
  function entity(w,key,admin) { const e=entities.find(e=>e.worldId===w.id&&(admin?e.id===key:e.slug===key&&e.status==='published')); if(!e) missing(); return e; }
  function revision(e,p) { const r={id:randomUUID(),title:p.title,summary:p.summary,body:p.body}; e.revisions.push(r); e.updatedAt=now(); return {id:e.id,revisionId:r.id}; }
  return {
    catalog(p,admin) {
      const w=world(p.world,admin), localTypes=types.filter(t=>t.worldId===w.id);
      const items=entities.filter(e=>e.worldId===w.id&&(admin||e.status==='published')).map(e=>record(e,localTypes.find(t=>t.id===e.typeId),admin?latest(e):e.revisions.find(r=>r.id===e.published),admin)).filter(e=>(!p.type||e.type===p.type)&&(!p.query||(e.title+' '+e.summary).toLowerCase().includes(p.query.toLowerCase()))).sort((a,b)=>a.title.toLowerCase().localeCompare(b.title.toLowerCase())||a.slug.localeCompare(b.slug));
      return {entities:items.slice(p.offset,p.offset+p.limit),hasMore:items.length>p.offset+p.limit,types:localTypes.filter(t=>admin||entities.some(e=>e.typeId===t.id&&e.status==='published')).map(t=>({...admin?{id:t.id}:{},slug:t.slug,name:t.name}))};
    },
    entityDetail(p,admin) {const e=entity(world(p.world,admin),p.entity,admin); return record(e,types.find(t=>t.id===e.typeId),admin?latest(e):e.revisions.find(r=>r.id===e.published),admin,true);},
    command(p) {
      switch(p.action) {
        case 'world.create': {if(worlds.some(w=>w.slug===p.slug)) conflict(); const w={id:randomUUID(),slug:p.slug,name:p.name,description:p.description,status:p.status,updated_at:now()}; worlds.push(w); for(const [slug,name] of defaults) types.push({id:randomUUID(),worldId:w.id,slug,name}); return {id:w.id};}
        case 'world.update': {const w=world(p.id,true); if(w.updated_at!==p.expectedUpdatedAt) conflict(); Object.assign(w,{name:p.name,description:p.description,status:p.status,updated_at:now()}); return {id:w.id};}
        case 'type.create': {world(p.worldId,true); if(types.some(t=>t.worldId===p.worldId&&t.slug===p.slug)) conflict(); const t={id:randomUUID(),worldId:p.worldId,slug:p.slug,name:p.name}; types.push(t); return {id:t.id};}
        case 'entity.create': {world(p.worldId,true); if(!types.some(t=>t.worldId===p.worldId&&t.id===p.typeId)) missing(); if(entities.some(e=>e.worldId===p.worldId&&e.slug===p.slug)) conflict(); const e={id:randomUUID(),worldId:p.worldId,typeId:p.typeId,slug:p.slug,status:'draft',revisions:[]}; entities.push(e); return revision(e,p);}
        case 'entity.save': {const e=entity(world(p.worldId,true),p.id,true); if(latest(e).id!==p.expectedRevisionId) conflict(); return revision(e,p);}
        case 'entity.state': {const e=entity(world(p.worldId,true),p.id,true); if(latest(e).id!==p.expectedRevisionId||e.updatedAt!==p.expectedUpdatedAt) conflict(); e.status=p.status; e.published=p.status==='published'?latest(e).id:null; e.updatedAt=now(); return {id:e.id,revisionId:latest(e).id};}
      }
    }
  };
}
