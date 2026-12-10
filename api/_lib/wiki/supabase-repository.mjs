import { bad, conflict, missing } from './functional-validation.mjs';
import { unavailable } from './errors.mjs';

async function rows(query) {
  const { data, error } = await query;
  if (error || !Array.isArray(data)) unavailable();
  return data;
}

// Um registro extra permite calcular hasMore sem expor totais ou contar linhas privadas.
function windowed(query, { offset, limit }) {
  return rows(query.order('slug').range(offset, offset + limit));
}

async function rpc(client, name, args) {
  const {data,error}=await client.rpc(name,args);
  if(error){if(['23505','40001'].includes(error.code)) conflict(); if(error.code==='P0002') missing(); if(['22023','22P02','22007','23514','23502'].includes(error.code)) bad(); unavailable();}
  if(data===null) missing();
  if(typeof data!=='object'||Array.isArray(data)) unavailable();
  return data;
}
export function supabaseRepository(client) {
  return {
    catalog(p, admin) {return rpc(client,'wiki_catalog',{p_world:p.world,p_query:p.query,p_type:p.type,p_offset:p.offset,p_limit:p.limit,p_admin:admin});},
    entityDetail(p,admin) {return rpc(client,'wiki_entity',{p_world:p.world,p_entity:p.entity,p_admin:admin});},
    command(p) {return rpc(client,'wiki_command',{p});},
    listPublicWorlds(window) {
      return windowed(client.from('worlds')
        .select('slug,name,description,status').eq('status', 'published'), window);
    },
    listAdminWorlds(window) {
      return windowed(client.from('worlds')
        .select('id,slug,name,description,status,updated_at'), window);
    },
    async check() {
      await rows(client.from('worlds').select('id').limit(1));
      return { connected: true };
    }
  };
}
