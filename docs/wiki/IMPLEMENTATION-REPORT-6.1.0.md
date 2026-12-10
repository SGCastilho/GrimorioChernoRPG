# 6.1.0 experimental · Functional Wiki

A branch feature/6.1.0-functional-wiki parte do commit local 7178ae8, preservado em feature/6.0.0-wiki-foundation. O compêndio permanece em 5.70.0 e o bundle Foundry conserva sua versão. O aceite hospedado segue o [roteiro de homologação](HOMOLOGATION-6.1.0.md).

## Uso da oficina

1. Abra [o Admin local](http://127.0.0.1:6100/admin), entre com a senha administrativa existente e clique em **Gerenciar Wiki**.
2. Em **Novo mundo**, digite nome e descrição, confira o slug sugerido e salve como rascunho. O seletor de mundo ativo lembra a escolha neste navegador. **Editar mundo** permite mudar o estado e restaurar mundos arquivados.
3. Escolha **Nova entidade**, selecione um dos onze tipos e preencha título, slug, resumo e artigo. Use o campo separado para notas do mestre. **Salvar rascunho** grava a versão de trabalho. **Pré-visualizar** confere a sessão e exibe o texto em edição.
4. Publique o mundo e a entidade. A oficina pede confirmação de visibilidade. O salvamento sobre uma entidade publicada conserva sua revisão pública anterior até nova publicação.
5. No [catálogo](http://127.0.0.1:6100/wiki), escolha o mundo, pesquise por título ou resumo, filtre pelo tipo e alterne entre cards e lista. O link individual por UUID continua válido após alterações de slug.
6. Despublicar, tornar privada ou arquivar retira a entidade das consultas públicas e conserva o conteúdo na oficina. A visibilidade do mundo controla o acesso a todos os seus artigos.
7. Conflitos retornam HTTP 409 e mantêm o formulário na tela. Copie seu texto antes de recarregar e reconciliar a edição.

## Armazenamento e editor

O PostgreSQL continua com as cinco tabelas da fundação. A migration incremental adiciona versões aos mundos e entidades, referências ao rascunho e à sua classificação, índices e restrições compostas por mundo. Ela disponibiliza os tipos iniciais em mundos existentes e identifica a revisão de trabalho de entidades anteriores. A criação editorial de um mundo e de seus tipos ocorre na mesma transação. O índice de tipo por mundo e slug permite inicialização idempotente.

Cada salvamento insere uma revisão de trabalho e atualiza ponteiro, notas privadas e versão atomicamente. Publicar cria uma revisão aprovada, promove slug e tipo e troca o ponteiro público na mesma transação. O gatilho de imutabilidade protege a revisão aprovada. Despublicar remove o ponteiro público e preserva a referência de trabalho. A comparação de versão sob bloqueio de linha rejeita alterações concorrentes.

O formato de artigo é `{"version":1,"text":"Primeiro parágrafo\nSegundo parágrafo"}` em JSONB. O corpo aceita até 40 mil caracteres. A renderização usa nós de texto com quebras preservadas. Para a 6.3, um conversor poderá transformar cada parágrafo em um nó de documento Tiptap com nova versão de esquema. Conteúdo legado desconhecido aparece em formato textual na oficina para revisão. A projeção pública do corpo aceita somente o texto da versão conhecida.

## Contratos HTTP

As duas funções existentes atendem toda a Wiki. Permanecem os contratos da 6.0 para status, listagem de mundos e diagnóstico. A contagem local continua em 11 funções. As novas operações respondem com `{ok:true,data:...}`, erros sanitizados e cache privado no-store.

| Método e operação | Parâmetros ou corpo | Retorno |
| --- | --- | --- |
| GET public, op=world | world (slug publicado) | Slug, nome e descrição |
| GET public, op=catalog | world, q e type opcionais, page e limit | Items em ordem alfabética com UUID como desempate, total e types visíveis no mundo |
| GET public, op=article | id, ou world e slug | Artigo aprovado, tipo e mundo. Oculto ou ausente retorna o mesmo 404 |
| GET admin, op=worlds | page, limit | Items com estados, datas e versões, total |
| GET admin, op=types ou entities | world (UUID), paginação em entities | Tipos ou lista administrativa |
| GET admin, op=edit | world e id | Conteúdo editável, notas do mestre, datas e versão |
| POST admin, op=world | id, version, name, slug, description, status | UUID do mundo |
| POST admin, op=draft | world, id, version, type, title, slug, summary, content, notes | UUID e versão salva |
| POST admin, op=visibility | world, id, version, status | UUID da entidade |

Os caminhos base são /api/wiki/public e /api/wiki/admin. Consultas administrativas exigem sessão do Grimório. Comandos exigem também Origin da aplicação e X-CSRF-Token da sessão. Criações enviam id null e version 0. O servidor rejeita campos extras, UUIDs e slugs inválidos, corpo acima de 104 KiB, documentos fora do esquema e associações entre mundos. A página aceita até 50 itens. A URL estável usa `/wiki?articleId=<UUID>`. A alternativa por slugs usa `/wiki?world=<mundo>&slug=<entidade>`. Ambas usam o rewrite existente de /wiki.

## Execução local

Com Node 22 e dependências de desenvolvimento, rode `npm ci`. Configure o login conforme [o guia](SETUP.md). Para reproduzir o servidor desta entrega no PowerShell, use um processo por diretório:

```powershell
$env:PORT='6100'
$env:GRIMORIO_WIKI_ENABLED='true'
$env:GRIMORIO_WIKI_MODE='mock'
$env:WIKI_LOCAL_DATA_DIR=Join-Path $env:LOCALAPPDATA 'GrimorioChernoRPG\wiki-610-local'
npm run admin:dev
```

Sem WIKI_LOCAL_DATA_DIR o banco local reside em memória. O modo mock usa as migrations e RPCs em PGlite e reutiliza os seis mundos demonstrativos da fundação. Supabase usa o SDK e as RPCs reais. Erros de conexão geram indisponibilidade. O modo supabase requer a migration aplicada no destino autorizado.

## Inventário

| Área | Arquivos |
| --- | --- |
| Banco e auditoria novos | supabase/migrations/20261210000100_functional_wiki.sql, tools/wiki-editorial-grants.sql |
| Serviços novos | api/_lib/wiki/editorial.mjs, api/_lib/wiki/local-provider.mjs, tools/wiki-local-db.mjs |
| Serviços modificados | api/wiki/public.mjs, api/wiki/admin.mjs, api/_lib/wiki/repository.mjs, tools/dev-admin-server.mjs, tools/smoke-wiki.mjs |
| Interface nova | wiki/gestao.html, wiki/css/editorial.css, wiki/js/common.js, wiki/js/catalog.js, wiki/js/studio.js |
| Interface e distribuição modificadas | wiki/index.html, wiki/js/app.js, js/admin/app.js, tools/public-files.mjs |
| Testes e configuração | tests/wiki/functional.test.mjs, tests/wiki/persistence.test.mjs, tests/browser/wiki-editorial.mjs, package.json, package-lock.json, .env.example |
| Documentação | AGENTS.md, CHANGELOG.md, este relatório, HOMOLOGATION-6.1.0.md e os guias de plano, arquitetura, decisões, segurança, configuração e banco em docs/wiki |

Para repetir o teste de navegador, aponte WIKI_BROWSER_PATH para o executável de Chrome/Chromium e rode `npm run test:wiki:browser`. O Playwright Core é dependência de desenvolvimento. Consulte os resultados, os privilégios e os limites da verificação na [homologação](HOMOLOGATION-6.1.0.md).
