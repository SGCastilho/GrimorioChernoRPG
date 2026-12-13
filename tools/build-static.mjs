import { copyFile, lstat, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublicFile, publicDirectories, publicRootFiles } from './public-files.mjs';
import { buildSankei } from './build-sankei.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist-site');

async function* files(dir, relative = '') {
  for (const item of await readdir(path.join(dir, relative), { withFileTypes: true })) {
    const name = relative ? relative + '/' + item.name : item.name;
    if (item.isSymbolicLink()) throw new Error('Link simbólico na árvore de build.');
    if (item.isDirectory()) yield* files(dir, name);
    else if (item.isFile()) yield name;
  }
}

await buildSankei({ ifMissing: true });

const allowed = new Set(publicRootFiles);
for (const dir of publicDirectories) {
  if (!(await lstat(path.join(root, dir))).isDirectory()) throw new Error('Pasta pública inválida.');
  for await (const name of files(root, dir)) if (isPublicFile(name)) allowed.add(name);
}
await mkdir(output, { recursive: true });
if (!(await lstat(output)).isDirectory()) throw new Error('Destino de build inválido.');
for await (const name of files(output)) {
  if (!allowed.has(name)) throw new Error('Arquivo inesperado em dist-site. Revise a saída antes de reconstruir.');
}
for (const name of allowed) {
  if (!(await lstat(path.join(root, name))).isFile()) throw new Error('Origem de build inválida.');
  const destination = path.join(output, name);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(root, name), destination);
}
console.log(`Build estático concluído com ${allowed.size} arquivos em dist-site.`);
