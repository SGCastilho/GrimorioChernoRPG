import { json, safe, readJson } from '../_lib/admin/http.mjs';
import { adminRead, command } from '../_lib/wiki/editorial.mjs';
import { requireWikiAdmin } from '../_lib/wiki/authorization.mjs';
import { requireWiki } from '../_lib/wiki/config.mjs';
import { wikiService } from '../_lib/wiki/service.mjs';
import { pagination, queryParams } from '../_lib/wiki/validation.mjs';

export const GET = safe(async request => {
  requireWikiAdmin(request);
  const op = new URL(request.url).searchParams.get('op');
  if (op) return json({ok:true, data:await adminRead(request,requireWiki(),op)});
  const window = pagination(queryParams(request, ['page', 'limit']));
  return json({ ok: true, ...await wikiService(requireWiki()).adminWorlds(window) });
});

// Diagnóstico explícito sem mutação. Exercita as mesmas proteções dos futuros comandos.
export const POST = safe(async request => {
  requireWikiAdmin(request);
  const op = new URL(request.url).searchParams.get('op');
  if (op) {
    queryParams(request,['op']);
    return json({ok:true,data:await command(requireWiki(),op,await readJson(request,104*1024))});
  }
  queryParams(request, []);
  const config = requireWiki();
  const result = await wikiService(config).check();
  return json({ ok: true, mode: config.mode, connected: result.connected });
});
