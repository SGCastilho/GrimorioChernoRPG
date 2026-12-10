# Homologação da Wiki 6.0.0 — Etapa B

Em 10/12/2026, a Wiki da branch `feature/6.0.0-wiki-foundation` passou na homologação com o Supabase dedicado e o servidor local nos cenários de banco vazio e preenchido. A equipe, o projeto e a URL de Vercel Preview seguem sem confirmação para o teste hospedado.

## Banco preenchido e limpeza · 10/12/2026

A CLI confirmou `grimorio-cherno-wiki-dev` e a referência `lbyubauckdrggnleqctb`. A autorização cobriu os quatro mundos e uma conta temporária de Supabase Auth para testar o gateway.

| Verificação | Evidência observada |
| --- | --- |
| Persistência | A consulta inicial contou zero mundos. Após a transação de carga, uma segunda conexão SQL contou um mundo por estado. O smoke em modo fixtures passou pela Data API. |
| Catálogo público | Com e sem sessão administrativa, a primeira página com limit=1 retornou apenas wiki-600b-published, com slug, name e description. hasMore foi false e a segunda página veio vazia. Mundos privados, arquivados e em rascunho ficaram ocultos. |
| Admin e CSRF | Uma instância local temporária conectada ao mesmo banco exigiu sessão (401). Com login do Grimório Admin, retornou os quatro estados e cache no-store. O diagnóstico retornou 200 e connected true. Sem CSRF e com origem divergente, retornou 403 com INVALID_CSRF e INVALID_ORIGIN, respectivamente. |
| Gateway Supabase | A conta temporária foi criada com e-mail já confirmado, sem disparo de e-mail. O login por senha emitiu um JWT e o Auth confirmou o ID e o papel authenticated. Na leitura direta de id em cada uma das cinco tabelas, anon recebeu HTTP 401 e authenticated recebeu HTTP 403. As dez recusas trouxeram o código SQL 42501. |
| Limpeza | O Auth confirmou a ausência da conta após a remoção por ID. A transação de limpeza dos mundos exigiu quatro correspondências exatas de UUID, slug, estado, nome e descrição. Após o commit, uma leitura independente confirmou zero linhas em cada uma das cinco tabelas, e o smoke em modo empty passou. |
| Regressão | npm ci e as cinco suítes obrigatórias passaram em Node 22.23.5. A Wiki passou nos 26 testes e o Admin passou nos 57 testes e nas 84 verificações do validador. |

## Execução autorizada em homologação · 10/12/2026

O responsável confirmou pelo Table Editor que o schema public estava vazio e autorizou exclusivamente a migration `20261209000100_wiki_foundation.sql` em `grimorio-cherno-wiki-dev`, referência `lbyubauckdrggnleqctb`, condicionada à confirmação do destino e ao dry-run sem divergências.

| Verificação | Resultado desta execução |
| --- | --- |
| Configuração local | .env.local ignorado pelo Git. Wiki habilitada em modo supabase, URL idêntica à origem autorizada e formato da chave aceito. Hash do Admin presente, segredo de sessão com o comprimento exigido e escrita Git desativada. |
| Antes da migration | A Data API autenticada respondeu 200 na raiz. A consulta a worlds retornou 404 PGRST205 e o smoke encerrou na leitura dessa tabela. |
| Destino | Após login, a CLI 3.5.0 confirmou nome e referência exatos. A CLI identificou o banco principal do projeto dedicado com o rótulo production. Uma consulta SQL somente leitura confirmou zero tabelas ou views em public. |
| Histórico e dry-run | Inicialmente, a coluna remota do histórico estava vazia. O dry-run selecionou apenas 20261209000100_wiki_foundation.sql, com listas de seeds e roles vazias. O push usou a ref explícita e --skip-vault. Após a aplicação, a versão 20261209000100 constava nas duas colunas do histórico. |
| Tabelas | As contagens SQL de worlds, entity_types, entities, entity_revisions e entity_private_notes retornaram zero em cada tabela. |
| RLS, privilégios e integridade | Os cinco indicadores de tools/wiki-grants.sql retornaram true. RLS ativo nas cinco tabelas, zero políticas, zero grants de tabela aos três papéis e seis colunas de worlds legíveis por service_role. O catálogo confirmou quatro FKs compostas validadas, gatilho de imutabilidade ativo e zero permissões de execução das funções de trigger para os três papéis. |
| Smoke após a migration | npm run smoke:wiki -- empty passou com o Supabase real, listas vazias e recusas de acesso às colunas protegidas. Nova execução de npm run test:wiki em Node 22.23.5 passou em 26/26 testes. |
| Suítes locais | npm ci e os cinco comandos validate, test:wiki, test:admin, validate:admin e test:foundry encerraram com código 0 em Node 22.23.5. |
| Servidor e navegador | Servidor reiniciado em 127.0.0.1:3000 com .env.local. Wiki, status, sessão e lista pública responderam 200. A lista trouxe zero mundos e hasMore false. O navegador exibiu “Nenhum mundo publicado nesta página.” O GET administrativo sem sessão retornou 401. |
| API administrativa autenticada | Uma instância local temporária do mesmo servidor usou senha e segredo de sessão exclusivos em memória e o mesmo banco real. O login abriu sessão. A lista autenticada retornou 200, zero mundos e cache no-store. O diagnóstico retornou 200 com mode supabase e connected true. Origem divergente e falta de CSRF retornaram 403. |

A aplicação da migration consta no histórico do projeto. O ensaio posterior com quatro mundos e JWT de usuário está registrado acima.

## Evidência da preparação anterior

| Verificação | Resultado |
| --- | --- |
| npm ci | Lock instalado com scripts de instalação desativados. Sem dependências novas na aplicação. |
| npm run validate | Saída 0 |
| npm run test:admin | 57/57 |
| npm run validate:admin | 84 verificações, zero erros e avisos |
| npm run test:foundry | 10/10 |
| npm run test:wiki | 26/26 em Node 22.23.5 |
| npm run build:static | 196 arquivos em dist-site. Zero arquivos fora da lista de publicação e zero correspondências aos padrões de credenciais Supabase inspecionados. |
| PostgreSQL embarcado | Migration aplicada. Verificados RLS, grants, isolamento, imutabilidade, carga e limpeza das quatro fixtures. A consulta de auditoria detectou um grant de coluna indevido introduzido no teste. |
| SDK | supabase-js 2.120.0, Node ≥22. Em transporte HTTP de teste em loopback, a chave chegou no cabeçalho apikey, as três consultas usaram GET em /rest/v1/worlds e um erro 503 fechou a leitura. |
| CLI | Supabase CLI 3.5.0 em instalação temporária. Help de init, start, projects list, migration list/up, db push, db lint e db query conferido. Init executado em pasta temporária. |
| Gateway informado | GET HTTPS /rest/v1/ sem credencial retornou 401. Evidência de alcance do gateway. Nome do projeto, schema e leitura autenticada aguardam confirmação. |
| Smoke hospedado | `npm run smoke:wiki -- empty` encerrou com código 1 na configuração, com o campo local da Secret Key vazio. |
| Vercel | 9 entradas Admin e 2 entradas Wiki no código. A conta conectada retornou zero projetos. Equipe, projeto, plano e número de funções efetivamente empacotadas aguardam confirmação no Preview. |
| Supabase completo local | Docker CLI disponível, daemon desktop-linux indisponível. Testes da pilha completa e de PostgREST real pendentes. |

Na preparação inicial, o npm da máquina usava Node 26 em seu lançador. Node 22.23.5 foi colocado no PATH dos scripts de validação. A execução posterior e suas pendências estão registradas acima.

## Destinos e alterações a autorizar

| Operação | Destino previsto | Alteração e risco |
| --- | --- | --- |
| Migration | Projeto informado como grimorio-cherno-wiki-dev, ref `lbyubauckdrggnleqctb` | Uma transação cria cinco tabelas em public, índices, FKs, duas funções de trigger, gatilhos, RLS e grants de colunas. Conflitos de nomes podem abortar a transação. Aplicar no destino errado afetaria outro ambiente. |
| Carga e limpeza | Mesmo projeto, antes e depois do teste com dados | Quatro mundos fictícios, um publicado. A fixture exige worlds vazia. A limpeza confere quatro UUIDs, slugs, estados e marcadores. Uma divergência aborta toda a limpeza. |
| Variáveis e deployment | Equipe e projeto Vercel vinculados a SGCastilho/GrimorioChernoRPG, ambiente Preview da branch desta etapa | O build executa o código revisado com acesso aos segredos da branch. O mundo fictício publicado ficará visível aos visitantes autorizados no Preview. Credenciais amplamente escopadas permitiriam seu uso em outros builds. |

Antes da operação, registre equipe, projeto, destino, commit revisado, migration e conjunto exato de mudanças. Apresente os riscos ao responsável e obtenha autorização específica para escrita e deployment. Push à branch pode acionar deploy automático. O checkout local inclui mudanças ainda sem commit. O procedimento de publicação deve incluir a revisão desse conjunto. Production fica com a Wiki desligada.

## 1. Configurar as credenciais

1. Na conta Supabase, revogue o token pessoal compartilhado em Account → Access Tokens. No projeto, revogue a Secret Key compartilhada em Project Settings → API Keys. Caso já estejam em uso por outro consumidor, coordene a substituição e confira os registros de acesso. Gere a chave substituta na própria página de API Keys. Mantenha os valores em campos de segredo do ambiente. [Tokens da conta](https://supabase.com/dashboard/account/tokens) e [chaves do projeto](https://supabase.com/docs/guides/getting-started/api-keys).
2. Confirme no Dashboard o nome `grimorio-cherno-wiki-dev` e o Project ID `lbyubauckdrggnleqctb` em Project Settings → General. Em Connect ou Data API, confira a URL, a configuração da Data API e a exposição do schema public. Confira a organização e as opções de backup/restauração do projeto de homologação.
3. Em desenvolvimento, edite o arquivo `.env.local` **na raiz do repositório**, ignorado pelo Git. A preparação deixou o destino preenchido e o campo da chave vazio. Complete-o diretamente no editor com a chave substituta do projeto.

```dotenv
GRIMORIO_WIKI_ENABLED=true
GRIMORIO_WIKI_MODE=supabase
SUPABASE_URL=https://lbyubauckdrggnleqctb.supabase.co
SUPABASE_SECRET_KEY=
```

O backend aceita a Secret Key de projeto com prefixo `sb_secret_`. O token pessoal da CLI tem outro escopo, de gerenciamento. O SDK usa a Secret Key apenas no servidor e limita cada consulta a cinco segundos. Mensagens de erro de transporte são sanitizadas.

4. Para login local, use uma senha própria de desenvolvimento e o hash produzido por `npm run admin:hash-password`. Insira o hash em `GRIMORIO_ADMIN_PASSWORD_HASH`, um segredo aleatório de ao menos 32 caracteres em `GRIMORIO_SESSION_SECRET` e `mock` em `GRIMORIO_ADMIN_WRITE_MODE`. Reinicie `npm run admin:dev` após editar o arquivo.

Durante a Etapa B, a função de Preview e o smoke conferem a origem exata do projeto indicado. Uma configuração que aponte para outro projeto é recusada antes do envio da chave. O processo hospedado também exige identificação de ambiente. A eventual troca de projeto de homologação deve atualizar a referência revisada em [homologation.mjs](../../api/_lib/wiki/homologation.mjs).

## 2. Conferir a CLI, o projeto e a migration

Na raiz do repo e com Node 22.x, use a versão conferida. O npm exec baixa a CLI no cache local. Uma instalação da mesma versão já disponível também serve.

```powershell
npm exec --yes --package=supabase@3.5.0 -- supabase --version
npm exec --yes --package=supabase@3.5.0 -- supabase db push --help
```

Nos comandos seguintes, `supabase` representa o binário 3.5.0 ou `npm exec --yes --package=supabase@3.5.0 -- supabase`. O primeiro `--yes` pertence ao instalador npm. Deixe a confirmação do comando de banco interativa. Remova da sessão do operador qualquer configuração preexistente de confirmação automática (SUPABASE_YES).

- Se o checkout de desenvolvimento ainda não tiver `supabase/config.jsonc`, config.json ou config.toml, execute `supabase init` na raiz. Esse comando inicializa a configuração local. Preserve a pasta de migrations. Com Docker ativo, use `supabase start`, `supabase migration list`, `supabase db push --dry-run --skip-vault`, `supabase migration up` para pendências locais e `supabase db lint --schema public --fail-on error`. Na CLI 3.5.0 esses comandos usam a pilha local por padrão.
- Para a conta hospedada, autentique-se interativamente com `supabase login` na máquina do operador. Execute `supabase projects list` e compare nome, ref e organização com o Dashboard. A sessão consultada durante esta preparação não permitiu essa confirmação. A URL sozinha identifica uma referência e não comprova a propriedade ou o nome do projeto.
- Inspecione o histórico remoto e faça a simulação. A CLI 3.5.0 aceita a ref explícita em --remote, sem depender do último projeto vinculado. O help de db push confirma que --skip-vault restringe a operação prevista às migrations. [CLI oficial](https://supabase.com/docs/reference/cli/supabase-db-push).

```powershell
supabase migration list --remote=lbyubauckdrggnleqctb
supabase db push --remote=lbyubauckdrggnleqctb --dry-run --skip-vault
```

A única migration esperada no projeto novo é `20261209000100_wiki_foundation.sql`. A simulação mostra a seleção de arquivos. O ensaio em PostgreSQL verifica sua execução. Confirme histórico e conteúdo, grants e eventuais conflitos com objetos preexistentes. Em caso de divergência, investigue antes da escrita. [Migration](../../supabase/migrations/20261209000100_wiki_foundation.sql) e [modelo](DATABASE-SCHEMA.md).

**Após autorização da migration**, o operador executa e confirma a referência no prompt:

```powershell
supabase db push --remote=lbyubauckdrggnleqctb --skip-vault
supabase migration list --remote=lbyubauckdrggnleqctb
supabase db query --remote=lbyubauckdrggnleqctb --read-only --file tools/wiki-grants.sql
```

O último comando deve retornar true em cada coluna. Confere existência e RLS das cinco tabelas, ausência de políticas permissivas, negação de grants de tabela e o conjunto exato de privilégios de coluna para anon, authenticated e service_role. A service_role recebe SELECT de id, slug, name, description, status e updated_at de worlds. Mesmo com BYPASSRLS, a leitura de notas ou de created_at continua bloqueada pelo grant. [Consulta versionada](../../tools/wiki-grants.sql).

## 3. Validar o banco e a API

1. Em instalação nova, confira no editor SQL a contagem zero em cada uma das cinco tabelas. Execute `npm run smoke:wiki -- empty` na máquina configurada. A sondagem verifica leitura da tabela, listas administrativa e pública vazias e negação de leitura fora da projeção. Ela exige a origem exata de homologação e só faz consultas GET pela Data API.
2. Com a publishable key do projeto, consulte diretamente `GET /rest/v1/worlds?select=id&limit=1` e `GET /rest/v1/entity_private_notes?select=id&limit=1` usando o cabeçalho apikey. Repita com o access token de um usuário autenticado **de teste do próprio projeto** no cabeçalho Authorization Bearer. Use um cliente local com variáveis privadas. Espere recusa de leitura (erro de privilégio SQL 42501). Um 401 de chave ausente, JWT inválido ou expirado mede apenas a autenticação do gateway. Confirme grants via SQL. Se ainda não houver usuário de teste, registre pendente a passagem de um JWT válido pelo gateway.
3. **Após autorização da carga**, use o editor SQL do projeto identificado ou a CLI com confirmação interativa. Execute `supabase db query --remote=lbyubauckdrggnleqctb --file tools/wiki-fixtures-create.sql`. A transação exige worlds vazia e insere quatro registros marcados. Execute `npm run smoke:wiki -- fixtures`. O resultado esperado tem quatro mundos administrativos e um público, com os campos públicos exatos. [Carga](../../tools/wiki-fixtures-create.sql) e [smoke](../../tools/smoke-wiki.mjs).
4. Faça os testes de Preview da próxima seção enquanto a carga existir. Se o operador autorizou a limpeza, execute `supabase db query --remote=lbyubauckdrggnleqctb --file tools/wiki-fixtures-cleanup.sql` e repita `npm run smoke:wiki -- empty`. Em conflito ou falha de integridade, preserve os dados e revise a divergência. [Limpeza transacional](../../tools/wiki-fixtures-cleanup.sql).

## 4. Configurar a Vercel e homologar o Preview

Confirme a equipe, o projeto, o vínculo ao repositório e a branch no Dashboard. Em **Project → Settings → Environment Variables**, selecione **Preview** e restrinja os valores à branch **feature/6.0.0-wiki-foundation**. Use segredos exclusivos, com acesso limitado ao código revisado. [Escopos de ambiente da Vercel](https://vercel.com/docs/environment-variables).

| Campo | Valor no Preview da branch | Tipo |
| --- | --- | --- |
| GRIMORIO_WIKI_ENABLED | true, quando a migration e os grants estiverem conferidos | Configuração |
| GRIMORIO_WIKI_MODE | supabase | Configuração |
| SUPABASE_URL | https://lbyubauckdrggnleqctb.supabase.co | Configuração |
| SUPABASE_SECRET_KEY | Secret Key substituta do projeto de homologação | Segredo |
| GRIMORIO_ADMIN_PASSWORD_HASH | Hash scrypt gerado para uma senha exclusiva de Preview | Segredo |
| GRIMORIO_SESSION_SECRET | Segredo aleatório próprio de Preview de ao menos 32 caracteres | Segredo |
| GRIMORIO_ADMIN_WRITE_MODE | mock | Configuração |

Development usa o .env.local. Em Production, mantenha a flag false ou ausente. Os segredos de GitHub e de Production ficam fora do Preview. Confira que a Vercel disponibiliza suas variáveis de sistema, incluindo VERCEL_ENV. O Admin só seleciona o repositório Git de escrita quando VERCEL_ENV é production e o modo explícito é github. Na homologação, uma tentativa de configurar a Wiki como ativa no destino Production resulta em indisponibilidade.

Após a autorização para a equipe, projeto e commit identificados, crie o Preview da branch. Confira em Build Output o diretório dist-site, o comando npm run build:static, Node 22 e as funções geradas. O orçamento de referência é de 12 funções no Hobby sem framework. Registre o número efetivo no deployment e compare com as 11 entradas locais. Reconfira a leitura do manifesto e dos dados nas funções Admin. [Limites da Vercel](https://vercel.com/docs/functions/runtimes).

### Teste de aceite na URL HTTPS exclusiva do Preview

| Ação | Resultado esperado |
| --- | --- |
| Abrir /, /#/home, /admin e /wiki | Compêndio, painel e identidade visual aprovada carregam. Login com a senha exclusiva do Preview. |
| Inspecionar login e sessão | Cookie __Host-grimorio_admin_preview, Secure, HttpOnly, SameSite=Strict, Path=/ e sem Domain. Sessão retorna authenticated true e mode mock. Resultado de logout expira o mesmo cookie. |
| GET /api/wiki/admin em janela sem sessão | 401 com cache no-store, private. |
| POST /api/wiki/admin na página /admin autenticada | Sem X-CSRF-Token, 403 INVALID_CSRF. Com token de /api/admin/session da mesma sessão, 200, mode supabase, connected true. O exemplo em SETUP mostra a chamada. Origem divergente deve retornar 403 INVALID_ORIGIN. |
| Consultar as duas listas com as fixtures | GET administrativo inclui os quatro estados. GET público com e sem cookie retorna o mesmo único mundo publicado. Com limit=1, hasMore false. Página 2 vazia. Confira JSON e ausência de slugs ocultos, notas, revisões e totais privados. |
| Conferir cabeçalhos e conteúdo interno | Respostas das APIs usam no-store, private. A Wiki tem CSP de mesma origem. GET /.git/config, /.env.local, /docs/wiki/SECURITY.md, /supabase/migrations/20261209000100_wiki_foundation.sql, /vercel.json, /package.json, /api/_lib/admin/auth.mjs e /tools/wiki-grants.sql deve resultar em 404 ou recusa da plataforma. Verifique com acesso ao Preview para distinguir da proteção de deployment. |
| Exercitar falha de conexão | Teste automatizado em loopback já reproduz erro 503 do transporte. Para a prova hospedada, use apenas uma prévia descartável especificamente autorizada com configuração de teste isolada. Espere 503 WIKI_UNAVAILABLE genérico, sem lista mock. A configuração da prévia principal e do projeto real deve ser preservada. |

Guarde data, ref, migration aplicada, identificador do deployment, commit e resultados por teste. Omita senhas, chaves, cookies, CSRF e conteúdo privado. Em falha, suspenda a liberação do Preview, preserve o histórico e revise o problema antes de aplicar correções. O aceite final exige os testes reais e a aprovação do responsável. A execução da 6.1.0 tem autorização própria.
