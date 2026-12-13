import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isPublicFile, publicDirectories } from '../../tools/public-files.mjs';
const read = p => readFile(new URL('../../'+p,import.meta.url),'utf8');
test('Sankei aparece na navegação compartilhada e na Wiki',async()=>{
  assert.match(await read('js/static-nav.js'), /href:'\/games\/sankei\/index\.html'/);
  assert.match(await read('wiki/index.html'), /href="\/games\/sankei\/index\.html" target="_blank" rel="noopener noreferrer"/);
});
test('Publicação do Sankei permite somente arquivos compilados e licenças',()=>{
  assert.ok(publicDirectories.includes('games/sankei'));
  for(const f of ['index.html','assets/index-abc.js','assets/index-abc.css','assets/foo/a.webp','assets/font.woff2','licenses/phaser.txt']) assert.ok(isPublicFile('games/sankei/'+f),f);
  for(const f of ['games-src/sankei/src/main.ts','games-src/sankei/package.json','games/sankei/.env','games/sankei/assets/a.js.map','games/sankei/assets/../private.js','games/sankei/README.md','games/sankei/assets/.env.js']) assert.equal(isPublicFile(f),false,f);
});
