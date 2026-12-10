# Unified Interface & UX · 6.1.1 experimental

A entrega local está na branch `feature/6.1.1-unified-interface`, criada a partir do commit `4cf8570` da Functional Wiki. O compêndio e o bundle Foundry seguem seus ciclos independentes.

## Navegação e fluxo editorial

- A Wiki aparece logo após Painel no menu do compêndio. O link segue para /wiki pelo navegador. As rotas #/ do compêndio e as URLs individuais da Wiki continuam disponíveis.
- Compêndio e Wiki usam os mesmos ícones, estilos, modo fixado e comportamento adaptativo da sidebar. A Wiki oferece retorno ao Painel e acesso ao Grimório Admin. O link da Oficina aparece na Wiki após validar a sessão existente.
- O grupo Classes usa um só renderizador, lê todas as classes da fonte existente e oferece acesso ao catálogo geral. O botão mostra quantidade e estado via aria-expanded. A preferência fica no localStorage. Links diretos abrem o grupo ao identificar uma classe ativa.
- O catálogo público usa o banner astronômico na página inicial, seleção compacta de mundos e ordenação A–Z ou Z–A. A página individual permanece compacta e usa a mesma navegação.
- Na Oficina, a área de trabalho fica ao centro. Mundo ativo, controles do mundo, tipo, slug, estado e datas ficam no painel direito. No mobile o painel vem antes da área principal. Os onze tipos iniciais mantêm seus ícones e cores.
- O catálogo administrativo oferece pesquisa pelo título, filtros por tipo e estado, ordenação por título ou atualização, contagem, paginação e duas visualizações. Cada item abre o editor. As ações de edição permanecem acessíveis ao rolar. As notas privadas têm seção própria e alterações não salvas continuam protegidas.
- Os dois separadores literais entre tags em index.html foram substituídos por quebras reais. O validador procura esse padrão nos quatro HTMLs principais, preservando escapes internos de scripts. A revisão dos demais HTMLs e templates não encontrou outra ocorrência entre tags.

## API, banco e segurança

Os endpoints existentes continuam em uso. A consulta pública `op=catalog` aceita `sort=asc|desc`. A consulta administrativa `op=entities` aceita `q`, `type` (slug), `status` e `sort=asc|desc|updated`. As chamadas antigas sem esses parâmetros continuam com seus contratos. O PostgreSQL aplica os filtros antes da paginação e calcula o total sobre o mesmo conjunto.

O código continua com 11 entradas serverless. A contagem hospedada será conferida no Preview.

A migration [20261210000200_wiki_catalog_filters.sql](../../supabase/migrations/20261210000200_wiki_catalog_filters.sql) cria a RPC de leitura `wiki_catalog_page` com search_path vazio e EXECUTE limitado a service_role. O modo público consulta apenas a projeção publicada. O modo editorial usa a revisão de trabalho e exige autenticação do Grimório antes da chamada. Os resultados são projetados explicitamente. A RPC não acessa notas privadas. RLS, grants de tabelas e as duas migrations anteriores foram preservados. A auditoria `tools/wiki-editorial-grants.sql` inclui a nova função.

No servidor local, a migration foi aplicada em `%LOCALAPPDATA%\GrimorioChernoRPG\wiki-610-local`, o mesmo diretório usado na 6.1.0. Comparei SHA-256 dos registros por tabela antes e depois do DDL. As cinco comparações coincidiram. O banco manteve seis mundos, 66 tipos, uma entidade, duas revisões e zero notas. O servidor reiniciado respondeu 200 no Admin, na Oficina, na Wiki e na consulta de catálogo ordenada.

### Homologação remota

A CLI Supabase 3.5 confirmou `grimorio-cherno-wiki-dev` / `lbyubauckdrggnleqctb`. O histórico remoto contém a migration 6.0.0. O dry-run com referência explícita e Vault excluído selecionou, em ordem, `20261210000100_functional_wiki.sql` e `20261210000200_wiki_catalog_filters.sql`, com seeds e roles vazias. A aplicação das duas migrations depende de autorização específica. A primeira acrescenta as transações editoriais e seus privilégios. A segunda cria só a função de consulta. O ensaio PostgREST da 6.1 e o Vercel Preview permanecem pendentes. [Roteiro da 6.1](HOMOLOGATION-6.1.0.md)

SHA-256 da migration de catálogo simulada `E872979A5764D5E34B0E83268E47B0342E9275FF813ADB8644AF50CEB6075442`.

## Testes e capturas

A baseline passou em Node 22.23.5, incluindo 30 testes da Wiki e o ensaio em Chrome. A regressão da 6.1.1 cobre permissões, filtros globais, isolamento entre mundos, edição e publicação, deep links, ausência de separadores literais, preferência de classes, sidebar móvel e fixada, os onze tipos, preview e notas. As capturas usam mundos e artigos fictícios. Os testes podem reproduzi-las com a variável WIKI_SCREENSHOTS apontada para um diretório e `npm run test:wiki:browser`.

| Comando | Resultado final |
| --- | --- |
| npm ci | Lockfile instalado |
| npm run validate | Passou |
| npm run test:admin | 57 testes passaram |
| npm run validate:admin | 84 verificações passaram |
| npm run test:foundry | Passou |
| npm run test:wiki | 30 testes passaram |
| npm run test:wiki:browser | Fluxo completo passou em Chrome |
| npm run build:static | 203 arquivos públicos |

| Largura | Interfaces registradas |
| --- | --- |
| Mobile, 360 a 390 px | Navegação, editor e artigo |
| Notebook, 1024 px | Seleção de tipos e catálogo público |
| Desktop, 1366 px | Compêndio fixado e catálogo administrativo |

## Arquivos

| Área | Arquivos |
| --- | --- |
| Navegação compartilhada | index.html, js/static-nav.js, js/app.js, js/ui-enhancements.js, js/adaptive-sidebar.js, css/adaptive-sidebar.css, wiki/js/navigation.js |
| Wiki e Oficina | wiki/index.html, wiki/gestao.html, wiki/css/editorial.css, wiki/js/app.js, wiki/js/catalog.js, wiki/js/common.js, wiki/js/studio.js, wiki/js/studio-catalog.js |
| PostgreSQL e API | api/_lib/wiki/editorial.mjs, supabase/migrations/20261210000200_wiki_catalog_filters.sql, tools/wiki-local-db.mjs, tools/wiki-editorial-grants.sql, tools/smoke-wiki.mjs |
| Testes | tools/validate-project.js, tests/wiki/functional.test.mjs, tests/browser/wiki-editorial.mjs |

Para testar, abra o [Grimório Admin](http://127.0.0.1:6100/admin) e escolha **Gerenciar Wiki**, ou abra o [catálogo público](http://127.0.0.1:6100/wiki) pelo compêndio na mesma porta.
