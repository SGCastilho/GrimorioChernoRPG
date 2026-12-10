# Functional Wiki 6.1.0 — prévia local

## Escopo e decisões

Implementação antecipada sobre o ZIP da Etapa A, sem Git remoto, deploy ou conexão Supabase hospedada. O compêndio permanece 5.70.0, incluindo integrações Foundry. Sem dependências novas. Mantivemos duas funções da Wiki (`public` e `admin`); 11 entradas totais. O link no compêndio aparece somente quando status retorna available. Gestão em `/wiki/manage.html`, com sessão e CSRF do Admin. Textos simples, renderizados por textContent (não HTML). Tipos padrão para mundos novos e criação de tipos personalizados; slug e tipo principal imutáveis após cadastro; mundo editado diretamente (sem revisão de mundo nesta prévia). Não há exclusão definitiva, editor rico, mídias, atributos dinâmicos, notas secretas editáveis nem restauração de revisões. Mock volátil, não destinado ao armazenamento definitivo.

## Contratos novos

- GET `/api/wiki/public?op=catalog&world=<slug>&q=<texto>&type=<slug>&page=1&limit=12`: entidades publicadas, tipos que têm entidades públicas, indicador de próxima página. `q`, `type`, `page` e `limit` opcionais.
- GET `/api/wiki/public?op=entity&world=<slug>&entity=<slug>`: artigo publicado, ou 404 indistinguível para inexistente/privado.
- GET `/api/wiki/admin?op=catalog&world=<uuid>`: mesmas opções de busca e paginação, incluindo estados privados e a última revisão. Sessão obrigatória.
- GET `/api/wiki/admin?op=entity&world=<uuid>&entity=<uuid>`: última revisão e identificadores necessários à edição. Sessão obrigatória.
- POST `/api/wiki/admin?op=command`: JSON estrito, origem e CSRF obrigatórios. Ações `world.create`, `world.update`, `type.create`, `entity.create`, `entity.save`, `entity.state`. Para edição de mundo exige `expectedUpdatedAt`; para salvar entidade exige `expectedRevisionId`; alteração de estado exige ambos. Erros 400, 401, 403, 404, 409, 503 sanitizados. Diagnóstico e consultas anteriores preservados.

## Banco e segurança

Migration incremental `20261209000200_wiki_functional.sql`: `wiki_catalog`, `wiki_entity` e `wiki_command` executáveis somente por `service_role`; SQL qualificado e search_path vazio. Mantém RLS, grants de tabela restritos, FKs compostas e imutabilidade de versões aprovadas. As funções públicas filtram mundo, estado e revisão aprovada antes de pesquisar/paginar; a camada HTTP projeta campos por allowlist adicional. Rascunhos de entidades publicadas não alteram título, resumo ou corpo público até publicação explícita. Atualizações usam lock e comparação da revisão para impedir sobrescrita concorrente; a criação e publicação são operações transacionais. Os identificadores estáveis impedem vazamento por alteração de slug/tipo em rascunho.

## Homologação pendente (Etapa B)

- Revisar e aplicar as migrations em projeto Supabase exclusivo de testes, com histórico e backup confirmados, mediante autorização.
- Verificar Data API/PostgREST, roles, RPCs, chaves, cookies HTTPS, Preview e limites reais de funções da Vercel.
- Verificar que arquivos internos não sejam publicados, segurança de cache, origem e respostas públicas. Validar interface desktop/mobile no navegador real.
- Não inserir cânone ou segredos em mock ou Preview até aprovação. Não alterar Production nem fazer merge automático.

## Arquivos

Novos: migration funcional, `api/_lib/wiki/functional-validation.mjs`, `mock-functional.mjs`, `wiki/manage.html`, `wiki/js/manage.js`, `js/wiki-entry.js`, `tests/wiki/functional.test.mjs`, este relatório. Alterados: APIs Wiki, serviço/repositórios, `wiki/index.html`, `wiki/js/app.js`, `wiki/js/api.js`, `wiki/css/wiki.css`, `index.html`, `css/styles.css`, `AGENTS.md`, `CHANGELOG.md`, guia e roadmap. Sem modificações em regras, dados, pacotes ou versões Foundry.

## Evidências de testes

- Baseline: `npm run test:wiki` 21/21.
- Após implementação: `npm run test:wiki` 25/25 (inclui testes SQL executados em PGlite, HTTP autenticado, snapshots, concorrência, isolamento e projeção pública).
- `npm run validate` saiu com código 0; inclui `test:admin` 57/57, `validate:admin` 84 verificações sem erro/aviso e `test:foundry`.
- Sintaxe dos módulos frontend verificada com Node 22.
- Chromium bloqueou a navegação local por política do ambiente (`ERR_BLOCKED_BY_ADMINISTRATOR`); não houve validação visual desktop/mobile nesta entrega. Não foi contornada a restrição.
- Dependências já presentes no ZIP de origem foram utilizadas; `npm ci` não foi executado nesta revisão. Nenhum teste hospedado, deploy, commit ou merge realizado.

## Distribuição

O pacote completo exclui `.git`, `node_modules`, `.vercel`, configurações locais/credenciais e o ZIP histórico 5.50.1 (que não é código necessário). O pacote de atualização contém apenas arquivos adicionados/alterados em relação ao ZIP enviado. Preserve seu repositório e `.env.local`; aplique sobre a cópia da Etapa A, preferencialmente na branch existente, revise o diff e execute os testes antes de qualquer commit.
