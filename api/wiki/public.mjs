import { json, safe } from '../_lib/admin/http.mjs';
import { requireWiki, wikiConfig } from '../_lib/wiki/config.mjs';
import { invalidQuery } from '../_lib/wiki/errors.mjs';
import { wikiService } from '../_lib/wiki/service.mjs';
import { pagination, queryParams } from '../_lib/wiki/validation.mjs';
import { catalogParams, slug } from '../_lib/wiki/functional-validation.mjs';
export const GET = safe(async request => {
  const op = new URL(request.url).searchParams.get('op');
  if(op==='catalog') {
    const p=queryParams(request,['op','world','q','type','page','limit']);
    return json({ok:true,...await wikiService(requireWiki()).catalog(catalogParams(p,pagination(p)))});
  }
  if(op==='entity') {
    const p=queryParams(request,['op','world','entity']);
    return json({ok:true,entity:await wikiService(requireWiki()).entityDetail({world:slug(p.get('world')),entity:slug(p.get('entity'))})});
  }
  const params = queryParams(request, ['op', 'page', 'limit']);
  if (params.get('op') === 'status' && params.size === 1) return json({ ok: true, available: Boolean(wikiConfig()) });
  if (params.get('op') !== 'worlds') invalidQuery();
  return json({ ok: true, ...await wikiService(requireWiki()).publicWorlds(pagination(params)) });
});
