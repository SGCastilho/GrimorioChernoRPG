// Build isolado do Sankei. Não acessa o banco, .env.local ou as APIs do Grimório.
import { spawnSync } from 'node:child_process';
import { cp, lstat, mkdir, readdir, rm, rename } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { isPublicFile } from './public-files.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'games-src', 'sankei');
const output = path.join(root, 'games', 'sankei');
const siteOutput = path.join(root, 'dist-site', 'games', 'sankei');
async function exists(p) { try { return await lstat(p); } catch(e) { if(e.code==='ENOENT') return null; throw e; } }
async function safeDirectory(p) { const stat=await exists(p); if(stat && !stat.isDirectory()) throw Error('Pasta inválida ou link simbólico: '+p); }
function npm(args) {
  // Não encaminhe segredos do Grimório para o projeto independente.
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(GRIMORIO_|SUPABASE_|GITHUB_|GH_TOKEN$|VERCEL_(?:TOKEN|OIDC_TOKEN)$)/i.test(k))));
  const result=spawnSync('npm',args,{cwd:source,stdio:'inherit',shell:process.platform==='win32',env});
  if(result.error) throw result.error;
  if(result.status!==0) throw Error('Sankei: npm '+args.join(' ')+' falhou ('+result.status+').');
}
async function verify(dir, relative='') {
  for(const entry of await readdir(path.join(dir,relative),{withFileTypes:true})) {
    const name=relative?relative+'/'+entry.name:entry.name;
    if(entry.isDirectory()) await verify(dir,name);
    else if(!entry.isFile()||!isPublicFile('games/sankei/'+name)) throw Error('Arquivo não autorizado no build do jogo: '+name);
  }
}
export async function buildSankei() {
  for(const p of [path.join(root,'games'),output,path.join(root,'dist-site'),path.join(root,'dist-site','games'),siteOutput]) await safeDirectory(p);
  await safeDirectory(source);
  npm(['ci','--include=dev','--no-audit','--no-fund']);
  npm(['run','build']);
  const dist=path.join(source,'dist');
  await safeDirectory(dist);
  if(!(await exists(path.join(dist,'index.html')))?.isFile()) throw Error('Build do Sankei não gerou index.html.');
  await verify(dist);
  await mkdir(path.dirname(output),{recursive:true});
  const staged=output+'.staging';
  await safeDirectory(staged);
  await rm(staged,{recursive:true,force:true});
  await cp(dist,staged,{recursive:true,errorOnExist:true,force:false});
  // Somente diretórios gerados do jogo. O restante do site e os dados ficam intactos.
  await rm(output,{recursive:true,force:true});
  // No Windows, arquivos recém-copiados podem ficar em uso por alguns instantes.
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(staged, output);
      break;
    } catch (error) {
      if (process.platform !== 'win32' || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code)
        || attempt >= 6 || await exists(output)) throw error;
      await delay(100 * 2 ** attempt);
    }
  }
  await rm(siteOutput,{recursive:true,force:true});
  console.log('Sankei disponível em /games/sankei/index.html');
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await buildSankei();
