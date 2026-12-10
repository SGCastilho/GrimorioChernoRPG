import { unavailable } from './errors.mjs';
import { homologationOrigin } from './homologation.mjs';

function isLocal(env) {
  if (env.VERCEL_ENV && env.VERCEL_ENV !== 'development') return false;
  if (env.NODE_ENV && !['development', 'test'].includes(env.NODE_ENV)) return false;
  return env.VERCEL_ENV === 'development' || ['development', 'test'].includes(env.NODE_ENV);
}

export function wikiConfig(env = process.env) {
  const enabled = env.GRIMORIO_WIKI_ENABLED ?? 'false';
  if (enabled === 'false') return null;
  if (enabled !== 'true') unavailable();
  // Durante a homologação a Wiki só pode abrir fora do destino de produção.
  if (env.VERCEL_ENV === 'production' || env.VERCEL_TARGET_ENV === 'production') unavailable();
  if ((env.VERCEL === '1' || env.NODE_ENV === 'production') && !['preview', 'development'].includes(env.VERCEL_ENV)) unavailable();

  const mode = env.GRIMORIO_WIKI_MODE;
  if (mode === 'mock' && isLocal(env)) return { mode };
  if (mode !== 'supabase') unavailable();

  const { SUPABASE_URL: endpoint, SUPABASE_SECRET_KEY: key } = env;
  if (!URL.canParse(endpoint) || !/^sb_secret_[a-zA-Z0-9_-]{20,}$/.test(key)) unavailable();
  const url = new URL(endpoint);
  if (env.VERCEL_ENV === 'preview' && url.origin !== homologationOrigin) unavailable();
  const local = isLocal(env) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    && ['http:', 'https:'].includes(url.protocol);
  const hosted = url.protocol === 'https:' && !url.port && /^[a-z0-9-]+\.supabase\.co$/.test(url.hostname);
  if ((!hosted && !local) || url.origin !== endpoint.replace(/\/$/, '')) unavailable();
  return { mode, url: url.origin, key };
}

export function requireWiki() {
  return wikiConfig() ?? unavailable();
}
