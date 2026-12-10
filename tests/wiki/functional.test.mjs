import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile,readdir } from 'node:fs/promises';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../../api/_lib/admin/auth.mjs';
import { createDevServer } from '../../tools/dev-admin-server.mjs';
const db=new PGlite(), migrations=new URL('../../supabase/migrations/',import.meta.url);
const server=createDevServer(), password=randomBytes(32).toString('hex');let origin,headers;
before(async()=>{
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for(const file of (await readdir(migrations)).filter(f=>f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file,migrations),'utf8'));
  process.env.NODE_ENV='test';process.env.GRIMORIO_WIKI_ENABLED='true';process.env.GRIMORIO_WIKI_MODE='mock';process.env.GRIMORIO_ADMIN_PASSWORD_HASH=await hashPassword(password);process.env.GRIMORIO_SESSION_SECRET=randomBytes(32).toString('hex');
  server.listen(0,'127.0.0.1');await once(server,'listening');origin='http://127.0.0.1:'+server.address().port;
  const login=await fetch(origin+'/api/admin/login',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({password})});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];const session=await (await fetch(origin+'/api/admin/session',{headers:{cookie}})).json();headers={cookie,origin,'x-csrf-token':session.csrfToken,'Content-Type':'application/json'};
});
after(async()=>{await db.close();await new Promise(resolve=>server.close(resolve));});
const query=async(sql,args=[]) => (await db.query(sql,args)).rows;
const sqlCommand=async p=>(await query('select public.wiki_command($1::jsonb) as result',[JSON.stringify(p)]))[0].result;
const sqlCatalog=async(world,admin=false,q='',type='')=>(await query('select public.wiki_catalog($1,$2,$3,0,20,$4) as result',[world,q,type,admin]))[0].result;
const sqlDetail=async(world,entity,admin=false)=>(await query('select public.wiki_entity($1,$2,$3) as result',[world,entity,admin]))[0].result;
const worldCommand=(slug,status='published')=>({action:'world.create',name:'Mundo '+slug,slug,description:'Fictício',status});
const createCommand=(worldId,typeId,slug,title='Título inicial')=>({action:'entity.create',worldId,typeId,slug,title,summary:'Resumo',body:'Texto público'});
const saveCommand=(e,title)=>({action:'entity.save',worldId:e.worldId,id:e.id,expectedRevisionId:e.revisionId,title,summary:'Novo resumo',body:'<script>segredo</script>'});
const stateCommand=(e,status)=>({action:'entity.state',worldId:e.worldId,id:e.id,expectedRevisionId:e.revisionId,expectedUpdatedAt:e.updatedAt,status});
test('SQL RPC: cadastro, snapshots, conflitos e isolamento',async()=>{
  await db.exec('set role service_role');
  try{
    const a=await sqlCommand(worldCommand('mundo-a'));const b=await sqlCommand(worldCommand('mundo-b','private'));
    const t=(await sqlCatalog(a.id,true)).types.find(t=>t.slug==='divindade');assert.ok(t);const tb=(await sqlCatalog(b.id,true)).types[0];
    await assert.rejects(sqlCommand(createCommand(a.id,tb.id,'cruzado')),{code:'P0002'});
    await sqlCommand({action:'type.create',worldId:a.id,slug:'guardiao',name:'Guardião'});
    const c=await sqlCommand(createCommand(a.id,t.id,'teste'));assert.equal((await sqlCatalog('mundo-a')).entities.length,0);assert.equal(await sqlDetail('mundo-a','teste'),null);
    let e=await sqlDetail(a.id,c.id,true);await sqlCommand(stateCommand(e,'published'));
    assert.equal((await sqlDetail('mundo-a','teste')).title,'Título inicial');
    e=await sqlDetail(a.id,c.id,true);await sqlCommand(saveCommand(e,'Título secreto'));await assert.rejects(sqlCommand(saveCommand(e,'Conflito')),{code:'40001'});
    assert.equal((await sqlCatalog('mundo-a',false,'secreto')).entities.length,0);assert.equal((await sqlDetail('mundo-a','teste')).body,'Texto público');
    const saved=await sqlDetail(a.id,c.id,true);await assert.rejects(sqlCommand(stateCommand(e,'published')),{code:'40001'});await sqlCommand(stateCommand(saved,'published'));
    assert.equal((await sqlDetail('mundo-a','teste')).title,'Título secreto');assert.equal((await sqlCatalog('mundo-a',false,'secreto','divindade')).entities.length,1);
    e=await sqlDetail(a.id,c.id,true);await sqlCommand(stateCommand(e,'private'));assert.equal(await sqlDetail('mundo-a','teste'),null);assert.deepEqual((await sqlCatalog('mundo-a')).types,[]);assert.equal(await sqlCatalog('mundo-b'),null);
    const w=(await query('select id,updated_at::text from public.worlds where id=$1',[a.id]))[0];await sqlCommand({action:'world.update',id:a.id,expectedUpdatedAt:w.updated_at,name:'Alterado',description:'',status:'private'});assert.equal(await sqlCatalog('mundo-a'),null);
    await assert.rejects(query('select * from public.entity_private_notes'),{code:'42501'});
  }finally{await db.exec('reset role');}
});
test('RPCs não podem ser chamadas por anon e authenticated',async()=>{for(const role of ['anon','authenticated']){await db.exec('set role '+role);try{await assert.rejects(sqlCatalog('mundo-a'),{code:'42501'});await assert.rejects(sqlDetail('mundo-a','teste'),{code:'42501'});await assert.rejects(sqlCommand(worldCommand('ataque')),{code:'42501'});}finally{await db.exec('reset role');}}});
async function http(path,opts={},status=200){const r=await fetch(origin+path,opts);assert.equal(r.status,status,await r.clone().text());return r.json();}
const adminGet=params=>http('/api/wiki/admin?'+new URLSearchParams(params),{headers});
const command=(body,status=200,h=headers)=>http('/api/wiki/admin?op=command',{method:'POST',headers:h,body:JSON.stringify(body)},status);
const pub=(op,params,status=200)=>http('/api/wiki/public?'+new URLSearchParams({op,...params}),{},status);
test('HTTP: fluxo funcional com sessão, publicação, pesquisa, estados e CSRF',async()=>{
  assert.equal((await fetch(origin+'/wiki/manage.html')).status,200);
  await command(worldCommand('sem-csrf'),403,{cookie:headers.cookie,origin,'Content-Type':'application/json'});
  await command({...worldCommand('invalido'),admin:true},400);
  const w=await command(worldCommand('wiki-teste'));const w2=await command(worldCommand('wiki-privado','private'));
  const t=(await adminGet({op:'catalog',world:w.id})).types.find(t=>t.slug==='divindade');const t2=(await adminGet({op:'catalog',world:w2.id})).types[0];
  await command(createCommand(w.id,t2.id,'cruzado'),404);
  await command({action:'type.create',worldId:w.id,slug:'guardiao',name:'Guardião'});
  const created=await command(createCommand(w.id,t.id,'deus-ficticio'));assert.equal((await pub('catalog',{world:'wiki-teste'})).entities.length,0);
  const getEntity=async()=> (await adminGet({op:'entity',world:w.id,entity:created.id})).entity;
  let e=await getEntity();await command(stateCommand(e,'published'));assert.equal((await pub('entity',{world:'wiki-teste',entity:'deus-ficticio'})).entity.title,'Título inicial');
  e=await getEntity();await command(saveCommand(e,'Título segredo'));await command(saveCommand(e,'Concorrente'),409);
  assert.equal((await pub('catalog',{world:'wiki-teste',q:'segredo'})).entities.length,0);const p=(await pub('entity',{world:'wiki-teste',entity:'deus-ficticio'})).entity;assert.deepEqual(Object.keys(p).sort(),['body','slug','summary','title','typeName']);assert.equal(p.body,'Texto público');
  await command(stateCommand(e,'published'),409);e=await getEntity();await command(stateCommand(e,'published'));assert.equal((await pub('catalog',{world:'wiki-teste',q:'segredo',type:'divindade'})).entities.length,1);
  e=await getEntity();await command(stateCommand(e,'private'));await pub('entity',{world:'wiki-teste',entity:'deus-ficticio'},404);await pub('catalog',{world:'wiki-privado'},404);
  await http('/api/wiki/admin?op=entity&world='+w.id+'&entity='+created.id,{},401);
});

test('a API aplica uma allowlist pública independente da projeção SQL',async()=>{
  const {wikiService}=await import('../../api/_lib/wiki/service.mjs');
  const e={slug:'x',title:'X',summary:'',type:'tipo',typeName:'Tipo',body:'texto',secret:'não publicar',revisionId:'privado'};
  const service=wikiService({},()=>({catalog:()=>({entities:[e],types:[{slug:'tipo',name:'Tipo',id:'privado'}],hasMore:false,secret:'privado'}),entityDetail:()=>e}));
  assert.deepEqual(await service.catalog({}),{entities:[{slug:'x',title:'X',summary:'',type:'tipo',typeName:'Tipo'}],types:[{slug:'tipo',name:'Tipo'}],hasMore:false});
  assert.deepEqual(await service.entityDetail({}),{slug:'x',title:'X',summary:'',body:'texto',typeName:'Tipo'});
});
