import { AdminError } from '../admin/errors.mjs';
import { unavailable } from './errors.mjs';
import { repository } from './repository.mjs';
import { adminWorld, publicWorld } from './serialize.mjs';

function pageOf(rows, { page, limit }, serialize) {
  const items = rows.map(serialize);
  return { worlds: items.slice(0, limit), page, limit, hasMore: items.length > limit };
}

function publicFields(record, fields) {
  if (!record || !fields.every(k => typeof record[k] === 'string')) unavailable();
  return Object.fromEntries(fields.map(k => [k, record[k]]));
}
function publicCatalog(result) {
  if (!Array.isArray(result?.entities) || !Array.isArray(result?.types) || typeof result.hasMore !== 'boolean') unavailable();
  return { entities: result.entities.map(e => publicFields(e, ['slug','title','summary','type','typeName'])),
    types: result.types.map(t => publicFields(t,['slug','name'])), hasMore:result.hasMore };
}
export function wikiService(config, createRepository = repository) {
  async function run(operation) {
    try {
      return await operation(createRepository(config));
    } catch (error) {
      if (error instanceof AdminError) throw error;
      unavailable();
    }
  }
  return {
    publicWorlds: window => run(async repo => pageOf(await repo.listPublicWorlds(window), window, publicWorld)),
    adminWorlds: window => run(async repo => pageOf(await repo.listAdminWorlds(window), window, adminWorld)),
    check: () => run(repo => repo.check()),
    catalog: (p,admin=false) => run(async repo => {
      const result=await repo.catalog(p,admin); return admin?result:publicCatalog(result);
    }),
    entityDetail: (p,admin=false) => run(async repo => {
      const result=await repo.entityDetail(p,admin); return admin?result:publicFields(result,['slug','title','summary','body','typeName']);
    }),
    command: p => run(repo => repo.command(p))
  };
}
