import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { createDevServer } from '../../tools/dev-admin-server.mjs';
import { hashPassword } from '../../api/_lib/admin/auth.mjs';
import { localDatabase } from '../../tools/wiki-local-db.mjs';

let server, origin, session;
const password = randomBytes(24).toString('hex');
const worldPayload = (slug) => ({
  id: null,
  version: 0,
  name: 'Mundo fictício',
  slug,
  description: 'Teste local',
  status: 'draft'
});
const api = (scope, op, params = {}) =>
  origin + '/api/wiki/' + scope + '?' + new URLSearchParams({ op, ...params });
async function login() {
  const response = await fetch(origin + '/api/admin/login', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ password })
  });
  assert.equal(response.status, 200);
  return {
    cookie: response.headers.get('set-cookie').split(';')[0],
    origin,
    'x-csrf-token': (await response.json()).csrfToken
  };
}
async function call(
  scope,
  op,
  params = {},
  body,
  expected = 200,
  headers = scope === 'admin' ? session : {}
) {
  const response = await fetch(api(scope, op, params), {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const result = await response.json();
  assert.equal(response.status, expected, JSON.stringify(result));
  return result.data;
}
const save = (op, data, code = 200, h = session) => call('admin', op, {}, data, code, h);
const pub = (op, params, code = 200) => call('public', op, params, null, code);
const edit = (world, id) => call('admin', 'edit', { world, id });
before(async () => {
  Object.assign(process.env, {
    GRIMORIO_WIKI_ENABLED: 'true',
    GRIMORIO_WIKI_MODE: 'mock',
    NODE_ENV: 'test',
    GRIMORIO_ADMIN_PASSWORD_HASH: await hashPassword(password),
    GRIMORIO_SESSION_SECRET: randomBytes(32).toString('hex')
  });
  delete process.env.WIKI_LOCAL_DATA_DIR;
  server = createDevServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  session = await login();
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await (await localDatabase()).close();
});

test('RPCs protegidas e view inacessível aos papéis da aplicação', async () => {
  const db = await localDatabase();
  const sql = await readFile(new URL('../../tools/wiki-editorial-grants.sql', import.meta.url), 'utf8');
  assert.deepEqual((await db.query(sql)).rows, [
    { expected_functions: true, execute_grants: true, fixed_path: true, private_view: true }
  ]);
  await assert.rejects(db.query('select id from public.wiki_visible_articles'), { code: '42501' });
  const advanced = await readFile(new URL('../../tools/wiki-advanced-grants.sql',import.meta.url),'utf8');
  assert.deepEqual((await db.query(advanced)).rows,[{api:true,execute_grants:true,fixed_path:true,rls:true,isolated:true}]);
});
test('escritas exigem sessão, origem, CSRF e payload estrito', async () => {
  const data = worldPayload('teste-permissoes');
  await save('world', data, 401, { origin });
  await save('world', data, 403, { origin, cookie: session.cookie });
  await save('world', data, 403, { ...session, origin: 'https://example.invalid' });
  await save('world', { ...data, approved: true }, 400);
  await save('world', { ...data, slug: '<script>' }, 400);
  await call('admin', 'edit', { world: 'invalido' }, null, 401, {});
});
test('ciclo editorial com isolamento de mundos, versões, conteúdo, notas e metadados', async () => {
  const a = worldPayload('teste-editorial'),
    b = worldPayload('teste-fronteira');
  const world = await save('world', a),
    other = await save('world', b);
  await save('world', a, 409);
  const types = await call('admin', 'types', { world });
  assert.equal(types.length, 11);
  const type = types.find((t) => t.slug === 'divindade').id;
  const draft = {
    world,
    id: null,
    version: 0,
    type,
    title: 'Artigo fictício',
    slug: 'artigo',
    summary: 'Resumo público',
    content: { version: 1, text: 'Texto <img src=x onerror=alert(1)>' },
    notes: 'sentinela-privada'
  };
  await save('draft', { ...draft, world: other }, 400);
  await save('draft', { ...draft, content: { version: 1, text: 'x', html: 'x' } }, 400);
  const saved = await save('draft', draft);
  let row = await edit(world, saved.id);
  assert.equal(row.notes, draft.notes);
  const article = { id: row.id };
  await call('admin', 'edit', { world: other, id: row.id }, null, 404);
  await pub('article', article, 404);
  await pub('world', { world: a.slug }, 404);
  await save('world', { ...a, id: world, version: 1, status: 'published' });
  assert.equal((await pub('catalog', { world: a.slug })).total, 0);
  const state = (status, version) => save('visibility', { world, id: row.id, version, status });
  await state('published', row.version);
  const first = await pub('article', article);
  assert.equal(first.title, draft.title);
  assert.equal(first.content.text, draft.content.text);
  assert.ok(!JSON.stringify(first).includes(draft.notes));
  row = await edit(world, row.id);
  const change = {
    ...draft,
    id: row.id,
    version: row.version,
    slug: 'novo',
    title: 'Mudança secreta',
    summary: 'Novo resumo',
    type: types.find((t) => t.slug === 'item').id,
    content: { version: 1, text: 'Nova versão' }
  };
  const session2 = await login();
  const rev = await save('draft', change);
  await save('draft', { ...change, title: 'Conflito' }, 409, session2);
  await save('visibility', { world, id: row.id, version: row.version, status: 'published' }, 409);
  assert.deepEqual(await pub('article', article), first);
  for (const q of ['Mudança secreta', draft.notes, 'Novo resumo'])
    assert.equal((await pub('catalog', { world: a.slug, q })).total, 0);
  await pub('article', { world: a.slug, slug: 'novo' }, 404);
  assert.equal((await pub('catalog', { world: a.slug, type: 'item' })).total, 0);
  await state('published', rev.version);
  assert.equal((await pub('article', { world: a.slug, slug: 'novo' })).title, change.title);
  await pub('article', { world: a.slug, slug: 'artigo' }, 404);
  assert.equal((await pub('article', article)).type, 'item');
  await save('draft', { ...draft, slug: 'novo' }, 409);
  const extra = await save('draft', { ...draft, slug: 'outro', title: 'AAA' });
  const filtered = await call('admin','entities',{world,q:'mudança',type:'item',status:'published',sort:'desc',limit:1});
  assert.equal(filtered.total,1);
  assert.equal(filtered.items[0].id,row.id);
  assert.equal((await call('admin','entities',{world,status:'draft',sort:'updated',limit:1})).items[0].id,extra.id);
  assert.equal((await call('admin','entities',{world:other,q:'mudança',sort:'asc'})).total,0);
  await call('admin','entities',{world,sort:'unknown'},null,400);
  await save('visibility', { world, id: extra.id, version: extra.version, status: 'published' });
  const page = await pub('catalog', { world: a.slug, limit: 1 });
  assert.equal((await pub('catalog',{world:a.slug,sort:'desc',limit:1})).items[0].id,row.id);
  assert.equal(page.total, 2);
  assert.equal(page.items[0].title, 'AAA');
  assert.equal((await pub('catalog', { world: a.slug, page: 2, limit: 1 })).items[0].id, row.id);
  assert.equal((await pub('catalog', { world: a.slug, q: 'novo resumo', type: 'item' })).total, 1);
  for (const [i, status] of ['archived', 'published', 'private', 'published'].entries()) {
    await save('world', { ...a, id: world, version: 2 + i, status });
    await pub('article', article, status === 'published' ? 200 : 404);
  }
  await save('world', { ...a, id: world, version: 1 }, 409);
  assert.equal((await call('admin', 'types', { world })).length, 11);
  for (const status of ['draft', 'archived', 'published']) {
    row = await edit(world, row.id);
    await state(status, row.version);
    await pub('article', article, status === 'published' ? 200 : 404);
  }
  row = await edit(world, row.id);
  await state('draft', row.version);
  const direct = await fetch(origin + '/wiki?articleId=' + row.id);
  assert.equal(direct.status, 200);
  const html = await direct.text();
  assert.ok(!html.includes(draft.notes));
  await pub('article', article, 404);
});

test('classificação avançada por revisão, formatos, concorrência e revogação na leitura pública',async()=>{
  const world=await save('world',{...worldPayload('classificacao'),status:'published'});
  const foreign=await save('world',worldPayload('outro-escopo'));
  const settings=()=>call('admin','settings',{world});
  const typeData={world,id:null,version:0,name:'Guardião Espiritual',plural:'Guardiões Espirituais',slug:'guardiao-espiritual',
    description:'Tipo de teste',icon:'✦',color:'#996633',position:3,archived:false};
  const type=await save('type',typeData);
  const info=async(id=type)=>(await settings()).types.find(t=>t.id===id);
  const divinity=(await settings()).types.find(t=>t.slug==='divindade');
  const install=async()=>save('templates',{world,type:divinity.id,version:(await info(divinity.id)).version});
  await install();await install();
  assert.equal((await info(divinity.id)).fields.length,6);
  const createTag=(slug)=>save('tag',{world,id:null,version:0,name:slug,slug,color:'#caab66',archived:false});
  const red=await createTag('vermelho'), blue=await createTag('azul'), hidden=await createTag('tag-privada');
  await save('tag',{world,id:null,version:0,name:'VERMELHO',slug:'outra',color:'#caab66',archived:false},409);
  const draft=(slug,kind=type)=>({world,id:null,version:0,type:kind,title:slug,slug,summary:'',content:{version:1,text:'Texto'},notes:''});
  const ref=await save('draft',draft('alvo',divinity.id));
  await save('visibility',{world,...ref,status:'published'});
  const outsideType=(await call('admin','types',{world:foreign}))[0];
  const outside=await save('draft',{...draft('externa',outsideType.id),world:foreign});
  const config=async(field,code=200)=>save('field',{world,type,version:(await info()).version,...field},code);
  const valid={short:'Breve',long:'História',integer:17,decimal:1.5,date:'2024-02-29',boolean:false,
    single:'Ouro',multi:['Ouro','Prata'],reference:ref.id};
  const invalid={short:5,long:false,integer:1.5,decimal:'abc',date:'2023-02-29',boolean:'sim',
    single:'Bronze',multi:['Prata','Prata'],reference:'desconhecido'};
  const fields={};const values={};
  for(const [index,format] of Object.keys(valid).entries()){
    const data={id:null,owner_id:null,name:'Campo '+format,slug:format,help:'',format,
      options:['single','multi'].includes(format)?['Prata','Ouro']:[],initial:null,required:format==='short',
      private:format==='long',archived:false,position:9-index};
    const id=await config(data);
    fields[format]={...data,id};values[id]=valid[format];
  }
  assert.deepEqual((await info()).fields.map(f=>f.format),Object.keys(valid).reverse());
  const clone=await save('duplicate',{world,type,version:(await info()).version,name:'Cópia',slug:'copia'});
  assert.equal((await info(clone)).fields.length,9);
  const meta={version:(await info()).version,values:{},tags:[red,blue],secondary:[divinity.id]};
  let saved=await save('draft',{...draft('guardiao'),metadata:meta});
  const article={id:saved.id};
  const published=()=>pub('article',article);
  const visibility=(state,code=200)=>save('visibility',{world,...saved,status:state},code);
  const change=(metadata,code=200)=>save('draft',{...draft('guardiao'),...saved,metadata},code);
  await visibility('published',400);
  for(const [format,value] of Object.entries(invalid)) await change({...meta,values:{[fields[format].id]:value}},400);
  await change({...meta,values:{[fields.reference.id]:outside.id}},400);
  await change({...meta,secondary:[outsideType.id]},400);
  await change({...meta,secondary:[type]},400);
  await change({...meta,tags:[red,red]},400);
  const full={...meta,values};
  saved=await change(full);
  const originalVersion=saved.version;
  await visibility('published');
  const first=await published();
  assert.equal(first.attributes.length,8);
  assert.ok(!JSON.stringify(first).includes('História'));
  assert.ok(first.attributes.some(f=>f.value==='alvo'));
  const filter=(tags,more={})=>pub('catalog',{world:'classificacao',tags:tags.join(','),type:'divindade',sort:'asc',limit:1,...more});
  const combined=await filter([red,blue]);
  assert.equal(combined.total,1);assert.equal(combined.items[0].id,saved.id);
  assert.equal((await filter([])).total,2);
  assert.equal((await filter([],{page:2})).items[0].id,saved.id);
  await change(full,409);
  saved.version=(await edit(world,saved.id)).version;
  saved=await change({...full,tags:[hidden],secondary:[],values:{...values,[fields.short.id]:'Rascunho secreto'}});
  assert.ok(saved.version>originalVersion);
  assert.deepEqual(await published(),first);
  assert.ok(!JSON.stringify(await filter([])).includes('tag-privada'));
  assert.equal((await call('admin','entities',{world,tags:hidden,sort:'asc'})).total,1);
  await config({...fields.single,options:['Prata']},400);
  await config({...fields.integer,format:'short'},400);
  await config({...fields.short,name:'Nome novo',private:true});
  await change(full,409);
  const narrowed=await published();
  assert.ok(!JSON.stringify(narrowed).includes('Breve'));
  await save('visibility',{world,id:ref.id,version:(await edit(world,ref.id)).version,status:'private'});
  assert.ok(!(await published()).attributes.some(f=>f.name==='Campo reference'));
  await save('type',{...typeData,id:type,version:(await info()).version,name:'Renomeado',archived:true});
  assert.equal((await published()).type_name,'Guardião Espiritual');
  await save('draft',draft('indevido'),400);
  saved=await change({...full,version:(await info()).version});
  await visibility('published');
  assert.equal((await published()).type_name,'Renomeado');
  await save('type',{...typeData,id:type,version:(await info()).version});
  const edited=await edit(world,saved.id);
  assert.equal(edited.values[fields.long.id],'História');
  const exclusive=await config({...fields.short,id:null,slug:'exclusivo',owner_id:saved.id});
  assert.ok(!(await info()).fields.some(f=>f.id===exclusive));
  assert.ok((await edit(world,saved.id)).exclusive.some(f=>f.id===exclusive));
  const privateEdit=await call('public','article',article,null,200,session);
  assert.deepEqual(privateEdit,await published());
  await save('tag',{world,id:red,version:1,name:'Escarlate',slug:'escarlate',color:'#aa3322',archived:true});
  assert.ok((await published()).tags.some(t=>t.name==='vermelho'));
  assert.equal((await settings()).tags.find(t=>t.id===red).archived,true);
  await save('tag',{world,id:red,version:1,name:'Obsoleta',slug:'obsoleta',color:'#aa3322',archived:false},409);
  const db=await localDatabase();
  for(const [format,value] of Object.entries(invalid)){
    // A função interna é executada pelo dono nos testes de formato do PostgreSQL.
    await db.exec('reset role');
    try {
      const opts=fields[format].options;
      assert.equal((await db.query('select public.wiki_value_valid($1,$2,$3) as valid',
        [format,JSON.stringify(value),JSON.stringify(opts)])).rows[0].valid,false);
    } finally {await db.exec('set role service_role');}
  }
});
