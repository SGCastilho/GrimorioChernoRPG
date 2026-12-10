import { connect } from './database.mjs';
import { unavailable } from './errors.mjs';
import { mockRepository } from './mock-repository.mjs';
import { supabaseRepository } from './supabase-repository.mjs';
import { localDatabase } from './local-provider.mjs';

export function repository(config) {
  if (config.mode === 'mock') {
    const read = async (onlyPublished,{offset,limit}) => {
      const db = await localDatabase();
      return (await db.query('select id,name,slug,description,status,updated_at from public.worlds ' +
        (onlyPublished ? "where status='published' " : '') + 'order by slug offset $1 limit $2',[offset,limit+1])).rows;
    };
    return { listAdminWorlds: page=>read(false,page), listPublicWorlds: page=>read(true,page), check:mockRepository().check };
  }
  if (config.mode === 'supabase') return supabaseRepository(connect(config));
  unavailable();
}
