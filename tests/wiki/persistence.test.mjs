import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import {mkdtemp,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

test('PostgreSQL local preserva mundo e tipos ao reabrir em outro processo', async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'grimorio-wiki-persistence-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  function execute(sql) {
    const program=`
      import {localDatabase} from './tools/wiki-local-db.mjs';
      const db=await localDatabase();
      try {console.log(JSON.stringify((await db.query(${JSON.stringify(sql)})).rows));}
      finally {await db.close();}
    `;
    const result=spawnSync(process.execPath,['--input-type=module','-'],{
      cwd:new URL('../../',import.meta.url),input:program,encoding:'utf8',
      env:{...process.env,WIKI_LOCAL_DATA_DIR:dir}
    });
    assert.equal(result.status,0,result.stderr);return JSON.parse(result.stdout);
  }
  const [{id}]=execute("select public.wiki_world_save(null,0,'Teste fictício persistente','teste-persistente','','private') as id");
  const [{items}]=execute("select public.wiki_admin_read('worlds')->'items' as items");
  assert.equal(items.find(w=>w.id===id).status,'private');
  assert.equal(execute("select jsonb_array_length(public.wiki_admin_read('types','"+id+"')) as n")[0].n,11);
  const tag={id:null,version:0,name:'Persistência',slug:'persistencia',color:'#aa7733',archived:false};
  const [saved]=execute("select public.wiki_config_save('"+id+"','tag','"+JSON.stringify(tag)+"') as tag");
  assert.equal(execute("select public.wiki_admin_read('settings','"+id+"')->'tags' as tags")[0].tags[0].id,saved.tag);
  const [types]=execute("select public.wiki_admin_read('types','"+id+"') as list");
  const [primary,secondary]=types.list;
  const field={
    type:primary.id,version:primary.version,id:null,owner_id:null,name:'Marca',
    slug:'marca',help:'',format:'short',options:[],initial:null,required:true,
    private:false,archived:false,position:0
  };
  const [created]=execute(`select public.wiki_config_save('${id}','field','${JSON.stringify(field)}') as field`);
  const metadata={
    version:primary.version+1,values:{[created.field]:'Marca fictícia'},tags:[saved.tag],secondary:[secondary.id]
  };
  const [article]=execute(`select public.wiki_draft_save('${id}',null,0,'${primary.id}','Artigo de ensaio','artigo','','{"version":1,"text":"Texto"}','','${JSON.stringify(metadata)}') as saved`);
  execute(`select public.wiki_visibility('${id}','${article.saved.id}',${article.saved.version},'published')`);
  execute(`select public.wiki_world_save('${id}',1,'Teste fictício persistente','teste-persistente','','published')`);
  const [restored]=execute(`select public.wiki_public_read('article',article_id=>'${article.saved.id}') as article`);
  assert.equal(restored.article.tags[0].id,saved.tag);
  assert.deepEqual(restored.article.attributes,[{name:'Marca',value:'Marca fictícia'}]);
  assert.equal(restored.article.secondary[0].slug,secondary.slug);
  assert.equal(restored.article.content.text,'Texto');
});
