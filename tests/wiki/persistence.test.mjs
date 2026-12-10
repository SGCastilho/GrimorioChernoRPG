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
});
