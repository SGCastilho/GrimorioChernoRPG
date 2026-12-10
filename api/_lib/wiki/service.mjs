import { unavailable } from './errors.mjs';
import { repository } from './repository.mjs';
import { adminWorld, publicWorld } from './serialize.mjs';

function pageOf(rows, { page, limit }, serialize) {
  const items = rows.map(serialize);
  return { worlds: items.slice(0, limit), page, limit, hasMore: items.length > limit };
}

export function wikiService(config, createRepository = repository) {
  async function run(operation) {
    try {
      return await operation(createRepository(config));
    } catch {
      unavailable();
    }
  }
  return {
    publicWorlds: window => run(async repo => pageOf(await repo.listPublicWorlds(window), window, publicWorld)),
    adminWorlds: window => run(async repo => pageOf(await repo.listAdminWorlds(window), window, adminWorld)),
    check: () => run(repo => repo.check())
  };
}
