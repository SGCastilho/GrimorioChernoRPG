# Homologação da Functional Wiki · 6.1.0 experimental

## Destino e simulação · 10/12/2026

A CLI Supabase 3.5.0 confirmou o nome `grimorio-cherno-wiki-dev` e a referência `lbyubauckdrggnleqctb`. O histórico mostrou 20261209000100 nas duas colunas e 20261210000100 somente na coluna local. A CLI chama o banco principal do projeto dedicado de production.

O dry-run com a referência explícita e --skip-vault selecionou apenas [20261210000100_functional_wiki.sql](../../supabase/migrations/20261210000100_functional_wiki.sql). As listas de seeds e roles vieram vazias. O SHA-256 dos bytes locais simulados foi `8E6D1BA788647A0280022CABDCB2745CB1BE679B4523FCDA04555D3D74926973`. A aplicação remota aguarda autorização específica.

## Privilégios e riscos

- RLS e grants diretos das tabelas da fundação continuam restritos. A view wiki_visible_articles junta mundos e entidades publicados a revisões aprovadas. Pesquisa, tipos, totais e paginação usam essa mesma população. O acesso direto à view foi revogado de PUBLIC, anon, authenticated e service_role.
- Cinco RPCs SECURITY DEFINER têm search_path vazio, objetos qualificados e EXECUTE concedido a service_role entre os papéis da aplicação. **wiki_public_read** consulta mundo, catálogo e artigo. **wiki_admin_read** consulta dados de trabalho e notas. **wiki_world_save**, **wiki_draft_save** e **wiki_visibility** executam as transações editoriais. O servidor limita as operações por endpoint.
- wiki_seed_types roda com os privilégios do invocador e é interna. A migration e a transação de criação de mundo a utilizam. Nenhum dos três papéis da aplicação recebe EXECUTE direto.
- Durante o DDL haverá bloqueios de tabela, criação de índices e preenchimento de tipos nos mundos existentes. Conflitos no schema podem abortar a transação. A chave do backend passa a poder invocar as três operações de escrita. Confira isolamento, backup e histórico antes de autorizar.
- A homologação em Vercel Preview está pendente. O build hospedado, a sessão HTTPS e os testes pela URL do deployment exigem equipe, projeto, branch e autorização próprios.

## Evidência local

| Verificação | Resultado |
| --- | --- |
| Baseline da fundação | npm ci e as cinco suítes obrigatórias passaram em Node 22.23.5, com 26 testes de Wiki |
| Após a implementação | npm ci, npm run validate, test:admin (57 testes), validate:admin (84 verificações), test:foundry e test:wiki (30 testes) passaram |
| PostgreSQL embarcado | Migrations executadas, RLS e grants verificados, imutabilidade, rascunho e metadados isolados, FKs entre mundos, conflitos, duplicação, busca, filtros e paginação cobertos |
| Persistência local | Um processo gravou um mundo em disco. Outro abriu o mesmo banco e confirmou o estado privado e os onze tipos |
| Chromium | Login, criação de mundo e divindade, edição e prévia, publicação e despublicação, troca de revisão, URL após recarga e proteção de notas. Larguras de 360, 390 e 1366 pixels. A marcação HTML de teste foi exibida como texto |
| Distribuição | Build estático gerou 201 arquivos. O servidor na porta 6100 respondeu 200 no Admin, oficina, Wiki, lista de mundos e catálogo do mundo fictício bosque |

O teste de navegador detectou que a prévia enviava o texto sem sua versão de esquema. O formato foi corrigido e o fluxo completo passou, inclusive na repetição após npm ci com o lockfile final. A validação do transporte PostgREST real com a migration 6.1 e o reinício com o banco remoto aguardam aplicação autorizada. O acesso remoto desta entrega ficou limitado à identificação, ao histórico e à simulação.

## Roteiro após autorização

1. Confira novamente identidade e histórico. Repita o dry-run e compare o arquivo com o revisado. Interrompa se houver divergência.
2. Com autorização explícita, aplique exclusivamente a migration listada, no destino confirmado e com Vault excluído. Confira o histórico.
3. Execute em modo somente leitura as consultas [wiki-grants.sql](../../tools/wiki-grants.sql) e [wiki-editorial-grants.sql](../../tools/wiki-editorial-grants.sql). Todos os indicadores devem ser verdadeiros.
4. Com o backend em modo supabase para esse destino, execute `npm run smoke:wiki -- functional`. A sondagem verifica as RPCs de leitura e a recusa de leitura direta da view. Repita os testes diretos com anon e JWT autenticado, incluindo recusa de execução das funções administrativas.
5. Em janela autorizada para dados fictícios, execute o [fluxo da oficina](IMPLEMENTATION-REPORT-6.1.0.md#uso-da-oficina). Registre os UUIDs, valide duas sessões concorrentes e consulte as páginas públicas em janela separada. Reinicie o backend e confira a mesma revisão, tipo e estado. Combine a limpeza antes da carga. O procedimento da 6.0 cobre apenas os quatro mundos sem entidades daquela etapa.
6. Em falha, suspenda a habilitação da Wiki e preserve histórico e evidências. Avalie correção incremental ou restauração do projeto isolado com o responsável.
