#!/usr/bin/env node
// Lê somente a Data API do projeto de homologação indicado pelo responsável.
import { wikiConfig } from '../api/_lib/wiki/config.mjs';
import { homologationOrigin } from '../api/_lib/wiki/homologation.mjs';
import { connect } from '../api/_lib/wiki/database.mjs';
import { wikiService } from '../api/_lib/wiki/service.mjs';

const states = ['archived', 'draft', 'private', 'published'];
const marker = 'wiki-600b-';
let step = 'configuração e destino';

async function smoke() {
  const stage = process.argv[2] ?? 'empty';
  if (!['empty', 'fixtures', 'functional'].includes(stage)) throw new Error('etapa');
  const config = wikiConfig();
  if (config?.mode !== 'supabase' || config.url !== homologationOrigin) throw new Error('destino');
  const service = wikiService(config);
  step = 'leitura da tabela worlds';
  if (!(await service.check()).connected) throw new Error('conexão');
  const window = { offset: 0, page: 1, limit: 50 };
  step = 'mundos da etapa e projeção pública';
  const admin = await service.adminWorlds(window);
  const catalog = await service.publicWorlds(window);
  if (stage === 'functional') {
    step = 'RPCs de leitura da Functional Wiki';
    const client = connect(config);
    const check = await client.rpc('wiki_admin_read',{op:'worlds',take_rows:1});
    if(check.error || !Array.isArray(check.data?.items)) throw new Error('admin');
    const filters = await client.rpc('wiki_catalog_page', {
      audience:'editor',world_key:'00000000-0000-4000-8000-000000000000',
      q:'',type_key:'',state:'',sort_order:'asc',skip_rows:0,take_rows:1
    });
    if (filters.error || filters.data?.total !== 0) throw new Error('catálogo filtrado');
    if(!catalog.worlds.length){
      const missing=await client.rpc('wiki_public_read',{op:'world',w:'wiki-smoke-ausente'});
      if(missing.error?.code!=='P0002')throw new Error('mundo indisponível');
    }
    for(const world of catalog.worlds){
      const result=await client.rpc('wiki_public_read',{op:'catalog',w:world.slug,take_rows:1});
      if(result.error || !Number.isInteger(result.data?.total)) throw new Error('catalog');
    }
    const denied=await client.from('wiki_visible_articles').select('id').limit(1);
    if(denied.error?.code!=='42501')throw new Error('grants');
    console.log('OK · RPCs de leitura e bloqueio da view.');
    return;
  }
  const expected = stage === 'empty' ? [] : states;
  if (admin.hasMore || admin.worlds.length !== expected.length ||
      !expected.every(state => admin.worlds.some(w => w.slug === marker + state && w.status === state))) {
    throw new Error('mundos administrativos');
  }
  if (catalog.hasMore || catalog.worlds.length !== Number(stage === 'fixtures') ||
      catalog.worlds.some(w => w.slug !== marker + 'published' ||
        Object.keys(w).sort().join(',') !== 'description,name,slug')) throw new Error('projeção pública');

  const client = connect(config);
  step = 'limites de leitura da chave do servidor';
  for (const [table, column] of [['worlds', 'created_at'], ['entity_private_notes','id']]) {
    const { error } = await client.from(table).select(column).limit(1);
    if (error?.code !== '42501') throw new Error('privilégios de leitura');
  }
  console.log('OK · Data API, projeções pública e administrativa e limites de leitura do servidor.');
}

try {
  await smoke();
} catch {
  console.error('Smoke da Wiki interrompido na verificação de ' + step + '. Consulte o guia de homologação.');
  process.exitCode = 1;
}
