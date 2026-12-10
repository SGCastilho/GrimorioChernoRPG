import { connect } from './database.mjs';
import { unavailable } from './errors.mjs';
import { mockRepository } from './mock-repository.mjs';
import { supabaseRepository } from './supabase-repository.mjs';

export function repository(config) {
  if (config.mode === 'mock') return mockRepository();
  if (config.mode === 'supabase') return supabaseRepository(connect(config));
  unavailable();
}
