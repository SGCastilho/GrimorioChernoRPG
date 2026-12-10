# 6.0.0 — Wiki Foundation — Etapa A

**Relatório de implementação · 09/12/2026**

Branch local `feature/6.0.0-wiki-foundation`, base `15b0d6b`. Validação local concluída. Infraestrutura real pendente de homologação.

## 1. Resumo executivo

A página /wiki permite escolher mundos públicos e consultar a descrição do mundo selecionado. Há estados de carregamento, vazio e indisponibilidade, opção de tentar novamente e espaço para o catálogo. A flag vem desligada. A administração reaproveita a sessão do Grimório para listar mundos e diagnosticar a conexão. Não há gravação de conteúdo, novo login, alteração nos dados de D&D, release, merge, deploy ou execução remota de SQL.

## 2. Arquitetura entregue

O navegador carrega HTML, CSS, SVG e módulos JS locais. Uma função pública e uma administrativa operam sobre configuração, autorização, validação, serviço, adaptadores e serialização independentes. O adaptador de desenvolvimento usa dados fictícios em memória. O de produção foi preparado para a Data API do Supabase exclusivamente no servidor. A persistência Git-backed do Admin continua separada. [Fluxos e contratos completos](ARCHITECTURE.md).

## 3. Estrutura de diretórios

| Caminho | Responsabilidade |
| --- | --- |
| wiki/, wiki/css/, wiki/js/ | Página, identidade, estados e cliente HTTP |
| api/wiki/ | Duas funções Vercel |
| api/_lib/wiki/ | Lógica interna e persistência |
| supabase/migrations/ | Evolução versionada do esquema |
| tests/wiki/ | Testes de serviço, HTTP e PostgreSQL |
| docs/wiki/ | Continuidade técnica e operacional |

## 4. Inventário de arquivos

**32 novos arquivos** agrupados por pasta.

- Raiz — `AGENTS.md`.
- `wiki/` — `index.html`, `atlas.svg`, `css/wiki.css`, `js/api.js`, `js/app.js`.
- `api/wiki/` — `public.mjs`, `admin.mjs`.
- `api/_lib/wiki/` — `authorization.mjs`, `config.mjs`, `database.mjs`, `errors.mjs`, `mock-repository.mjs`, `repository.mjs`, `serialize.mjs`, `service.mjs`, `supabase-repository.mjs`, `validation.mjs`.
- `supabase/migrations/` — `20261209000100_wiki_foundation.sql`.
- `tests/wiki/` — `database.test.mjs`, `http.test.mjs`, `service.test.mjs`.
- `docs/wiki/` — `MASTER-PLAN.md`, `ARCHITECTURE.md`, `DATABASE-SCHEMA.md`, `ROADMAP.md`, `DESIGN-SYSTEM.md`, `SECURITY.md`, `SETUP.md`, `DECISIONS.md`, `AUDIT-6.0.0.md` e este `IMPLEMENTATION-REPORT-6.0.0.md`.

**7 arquivos modificados** — `.env.example` (quatro variáveis), `.gitignore` (estado local do Supabase), `CHANGELOG.md` (identificação experimental), `package.json` e `package-lock.json` (dependências e script), `tools/dev-admin-server.mjs` (rotas, raiz e proteção estática) e `vercel.json` (rewrite e cabeçalhos). Sem alterações nos testes antigos, no manifesto ou nos arquivos de dados e Foundry.

## 5. Dependências

- `@supabase/supabase-js` 2.120.0 em produção. SDK oficial para chamadas server-side, com requisito Node ≥ 22 verificado no pacote instalado.
- `@electric-sql/pglite` 0.6.3 em desenvolvimento. Executa PostgreSQL em memória, permitindo aplicar a migration e verificar grants, RLS e integridade sem Docker.
- Acorn 8.18.0 preservado. O ambiente tinha Node 26.14.0. Foi usado Node 22.23.5 temporário no PATH dos testes, sem alterar a instalação do sistema. O lançador npm 11.21.3 do sistema apontou divergência de engines na instalação.

## 6. Migration

[20261209000100_wiki_foundation.sql](../../supabase/migrations/20261209000100_wiki_foundation.sql) cria worlds, entity_types, entities, entity_revisions e entity_private_notes. UUIDs e FKs compostas impedem misturar mundos ou publicar uma revisão alheia. Um ponteiro só aceita revisão aprovada da própria entidade. O snapshot aprovado é imutável. Inserir rascunho não move o ponteiro. A migration não contém demonstrações. [Modelo e tabelas adiadas](DATABASE-SCHEMA.md).

## 7. Contratos entregues

| Operação | Resultado |
| --- | --- |
| GET /api/wiki/public?op=status | available indica configuração válida e habilitada, sem testar banco |
| GET /api/wiki/public?op=worlds | Mundos publicados com slug, name e description |
| GET /api/wiki/admin | Sessão existente, todos os estados com id, status e updatedAt adicionais |
| POST /api/wiki/admin | Sessão, Origin e X-CSRF-Token. Leitura de conectividade com mode e connected. O mock sempre informa false. |

Listas com page a partir de 1, limit padrão 20 e máximo 50 e hasMore sem totais globais. Respostas usam ok e erros públicos com code e message. O contrato detalhado inclui parâmetros, códigos HTTP e exemplos em [Arquitetura](ARCHITECTURE.md).

## 8. Segurança

RLS em todas as tabelas, sem políticas permissivas. Grants revogados de PUBLIC, anon, authenticated e service_role, com leitura de seis colunas de worlds autorizada apenas a service_role entre os papéis da aplicação. Consultas públicas filtram antes da paginação e passam por projeção explícita. As rotas não aceitam escolha de tabela ou de privilégio. A chave fica no servidor. O SDK não recebe a sessão do navegador. Origens restritas, CSRF, CSP, no-store privado e erros sanitizados completam a proteção. O modo mock é bloqueado em Preview e Production. Não há fallback. [Análise e controles futuros](SECURITY.md).

## 9. Evidências de validação

Comandos de referência executados antes e depois. A validação agregada também chama outras suítes. As linhas não devem ser somadas como testes distintos.

| Verificação | Antes | Depois |
| --- | --- | --- |
| npm run validate | saída 0 | saída 0, inclusive deep links, conteúdo e bundles |
| npm run test:admin | 57/57 | 57/57 |
| npm run validate:admin | 84 verificações | 84 verificações, 0 erros e 0 avisos |
| npm run test:foundry | saída 0 | 10/10 validadores do Importer |
| npm run test:wiki | inexistente | 21/21 em Node 22.23.5 e novamente 21/21 em Node 26.14.0, sem saltos |

### Testes da Wiki

- **PostgreSQL, 5/5.** Nega leitura e escrita diretas, mantém RLS após grant acidental, limita service_role, rejeita associações cruzadas e exclusões indevidas e exige uma revisão aprovada da própria entidade. Aplicação em memória com papéis locais de teste.
- **HTTP local, 9/9.** Exercita a raiz, links, painel, falta de configuração, recursos e CSP, paginação pública, métodos, validação, login real do Admin local, expiração, origem, CSRF e orçamento de funções. O servidor de teste usa porta efêmera e segredo aleatório de sessão.
- **Serviços, 7/7.** Verifica a flag, modos, ambiente, privacidade da projeção e da paginação, falhas sem fallback, formato das consultas e diagnóstico. O adaptador foi exercitado com um objeto de teste sem tráfego externo.

### Fluxo no navegador

O servidor local com mock entregou três mundos públicos. A seleção de Bosque do Poente mudou o título e a descrição do catálogo. O navegador mostrou o estado selecionado em tela larga e a 360 px, sem erros observados no console da Wiki. O retorno abriu /#/home e mostrou 28 classes, 400 subclasses e 1.208 magias. O acesso inicial ao processo dentro do sandbox expirou. A verificação funcionou com uma instância local em loopback fora do sandbox. A validação de rotas Vercel foi local e estrutural.

## 10. Falhas preexistentes

As quatro suítes de referência passaram antes da implementação. A raiz local entregava o Admin indevidamente e a proteção de arquivos internos não cobria separadores invertidos codificados no Windows. Ambos os casos foram corrigidos e cobertos por testes. O título antigo do guia Admin e a ordem histórica de cabeçalhos do changelog foram preservados. [Auditoria da base](AUDIT-6.0.0.md).

## 11. Regressões e correções

Nenhuma regressão detectada nas suítes existentes. A primeira execução isolada do novo teste SQL esperava 23503 para a exclusão de um mundo referenciado. O PostgreSQL embarcado rejeitou corretamente a operação com 23001 (RESTRICT). A asserção nova foi corrigida para verificar esse código específico. O SQL permaneceu restritivo. O Git local interpreta os finais CRLF originais de vercel.json e do servidor como espaços finais na verificação padrão. A checagem com cr-at-eol manteve os finais originais e passou.

## 12. Limitações e pendências

O Docker CLI estava presente, sem daemon acessível. Supabase CLI e psql não estavam no PATH. Não foram executados Supabase local completo, PostgREST real, testes hospedados, build Vercel remoto ou homologação em uma sessão ao vivo do Foundry. O projeto e o plano real não apareceram na conta Vercel conectada. A contagem local estimada é 11 funções, dentro do cenário de 12 do [Hobby sem framework](https://vercel.com/docs/functions/runtimes). Confirmar no projeto antes de ampliar. Catálogo de entidades, CRUD, editor, membros, mídias, busca, conexões e operação editorial continuam fora da Etapa A.

## 13. Decisões

O número experimental identifica a branch, a documentação e o changelog. Mantiveram-se em 5.70.0 o pacote, lock, manifesto e APP_VERSION, exigidos pelos validadores. O Importer permanece em 0.13.0-rc.1. Foram escolhidos dois handlers, cinco tabelas, projeto Supabase dedicado e autenticação global inicial pelo Admin. A página é acessível por URL direta enquanto a função experimental permanece desligada por padrão. [Registro das decisões](DECISIONS.md).

## 14. Execução local

Com Node 22.x, execute `npm ci`. Acrescente `GRIMORIO_WIKI_ENABLED=true` e `GRIMORIO_WIKI_MODE=mock` em linhas separadas de .env.local. Execute `npm run admin:dev`, abra [a Wiki local](http://127.0.0.1:3000/wiki) e rode `npm run test:wiki`. O mock público não requer login ou chaves externas. Para conferir a administração, veja [o guia e o diagnóstico autenticado](SETUP.md).

## 15. Configuração futura do Supabase

Após aceite, crie um projeto dedicado de homologação com região revisada, acesso restrito e backup. Confirme a Data API e o schema public sem conflitos, obtenha a URL HTTPS e uma Secret Key exclusiva do servidor. Guarde credenciais no cofre do ambiente. [Passo a passo do projeto, da CLI e das chaves](SETUP.md#criação-futura-do-projeto-de-homologação).

## 16. Variáveis Vercel

GRIMORIO_WIKI_ENABLED permanece false por padrão. No ambiente autorizado, defina GRIMORIO_WIKI_MODE=supabase, SUPABASE_URL e SUPABASE_SECRET_KEY sensível, preservando as credenciais existentes do Admin. Não disponibilize segredos em previews de código não confiável. [Escopo e compatibilidade](SETUP.md#variáveis-na-vercel).

## 17. Procedimento seguro de migration

Revise a migration, ensaie localmente, confirme backup, referência e histórico do destino, simule com dry-run e pare diante de divergências. Só o operador autorizado deve aplicar em homologação. Depois, conferir grants, RLS, integridade, diagnóstico e filtragem pública. Em falha mantenha a flag desligada e planeje correção versionada ou restauração isolada. [Procedimento detalhado](SETUP.md#aplicação-segura-em-janela-aprovada).

## 18. Pré-requisitos da Etapa B

- Aceite explícito do responsável sobre a Etapa A e definição do ambiente de homologação.
- Acesso ao projeto Vercel correto, confirmação de plano, orçamento e escopo de Preview.
- Runtime de contêineres, CLI compatível e banco descartável para ensaiar o fluxo completo.
- Projeto Supabase isolado, gestão segura de segredos, backup testado, autorização específica e janela de migration antes de tocar o ambiente remoto.
- Plano de testes de sessão, CSRF, grants, RLS, Data API, CSP, cache, acessibilidade, visibilidade e regressão, com responsável pela reversão.

A aprovação da Etapa A não autoriza publicação em produção nem início automático da 6.1.0.
