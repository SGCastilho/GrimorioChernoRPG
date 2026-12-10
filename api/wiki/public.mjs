import { json, safe } from '../_lib/admin/http.mjs';
import { requireWiki, wikiConfig } from '../_lib/wiki/config.mjs';
import { invalidQuery } from '../_lib/wiki/errors.mjs';
import { wikiService } from '../_lib/wiki/service.mjs';
import { pagination, queryParams } from '../_lib/wiki/validation.mjs';

export const GET = safe(async request => {
  const params = queryParams(request, ['op', 'page', 'limit']);
  if (params.get('op') === 'status' && params.size === 1) {
    return json({ ok: true, available: Boolean(wikiConfig()) });
  }
  if (params.get('op') !== 'worlds') invalidQuery();
  const result = await wikiService(requireWiki()).publicWorlds(pagination(params));
  return json({ ok: true, ...result });
});
