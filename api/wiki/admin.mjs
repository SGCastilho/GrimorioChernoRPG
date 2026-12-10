import { json, safe, readJson } from '../_lib/admin/http.mjs';
import { requireWikiAdmin } from '../_lib/wiki/authorization.mjs';
import { requireWiki } from '../_lib/wiki/config.mjs';
import { wikiService } from '../_lib/wiki/service.mjs';
import { pagination, queryParams } from '../_lib/wiki/validation.mjs';
import { catalogParams, command, id } from '../_lib/wiki/functional-validation.mjs';
import { invalidQuery } from '../_lib/wiki/errors.mjs';
export const GET = safe(async request => {
  requireWikiAdmin(request);
  const op=new URL(request.url).searchParams.get('op');
  if(op==='catalog') {
    const p=queryParams(request,['op','world','q','type','page','limit']);
    return json({ok:true,...await wikiService(requireWiki()).catalog(catalogParams(p,pagination(p),true),true)});
  }
  if(op==='entity') {
    const p=queryParams(request,['op','world','entity']);
    return json({ok:true,entity:await wikiService(requireWiki()).entityDetail({world:id(p.get('world')),entity:id(p.get('entity'))},true)});
  }
  const window=pagination(queryParams(request,['page','limit']));
  return json({ok:true,...await wikiService(requireWiki()).adminWorlds(window)});
});
export const POST = safe(async request => {
  requireWikiAdmin(request);
  const p=queryParams(request,['op']);
  const config=requireWiki();
  if(p.get('op')==='command') {
    const input=command(await readJson(request,110*1024));
    return json({ok:true,...await wikiService(config).command(input)});
  }
  if(p.size) invalidQuery();
  const result=await wikiService(config).check();
  return json({ok:true,mode:config.mode,connected:result.connected});
});
