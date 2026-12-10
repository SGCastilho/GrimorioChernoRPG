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

export function supabaseRepository(client) {
  return {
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
