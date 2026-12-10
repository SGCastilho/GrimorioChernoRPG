import { createClient } from '@supabase/supabase-js';

// Não herdar tokens do usuário nem seguir redirecionamentos com uma chave privilegiada.
export function connect({ url, key }) {
  return createClient(url, key, {
    db: { retry: false },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch(input, init) {
        const timeout = AbortSignal.timeout(5000);
        const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
        return fetch(input, { ...init, signal, redirect: 'error' });
      }
    }
  });
}
