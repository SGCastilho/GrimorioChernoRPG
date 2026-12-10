# Auditoria técnica prévia à 6.0.0 — Etapa A

Inspeção em 09/12/2026, base local `15b0d6b` em `main`, sem alterações rastreadas ou não rastreadas visíveis no Git. O ZIP 5.50.1 ignorado foi preservado. Não havia AGENTS.md, pasta da Wiki, vínculo local .vercel nem configuração local do Supabase. A branch de trabalho é `feature/6.0.0-wiki-foundation`.

## O que existe

- `index.html` carrega scripts clássicos, dados de `data/`, registro modular e estilos de `css/`. `js/deep-links.js` e `js/app.js` interpretam fragmentos `#/...` e `hashchange`. A Wiki terá URL própria e retorno a `/#/home`.
- `admin/index.html` usa módulos ES em `js/admin/`, rotas pela History API e rewrites de `/admin` e descendentes. Nove funções em `api/admin/` usam Web Request/Response e serviços em `api/_lib/admin/`. O painel edita artes, metadados, raças, talentos e magias. Seu histórico é de leitura.
- `auth.mjs` usa scrypt (N 16384, r 8, p 1), HMAC SHA-256, comparação em tempo constante, nonce, validade de oito horas e versão do hash de senha. Cookie HttpOnly, SameSite Strict e Path=/, com Secure e prefixo __Host- em produção. `session.mjs` fornece o CSRF derivado da sessão. `http.mjs` valida Origin em mutações e emite JSON privado sem cache. `config.mjs` restringe GitHub ao modo explícito de produção. A Wiki pode importar esses controles sem chamar o repositório Git.
- `vercel.json` usa framework nulo. O glob de inclusão de dados e os 30 s são exclusivos do Admin. Git aponta para GitHub. O conector Vercel não retornou o projeto nem o plano da equipe responsável. Não foi possível confirmar a assinatura. Segundo [Vercel Runtimes](https://vercel.com/docs/functions/runtimes) e [limites](https://vercel.com/docs/limits), o cenário conservador sem framework é 12 funções no Hobby. Reservam-se duas novas entradas, total estimado de 11. Recontar o build real na Etapa B.
- Pacote, lock, manifest e APP_VERSION em 5.70.0. `tools/validate-admin-5.70.0.mjs` exige esses valores, Acorn 8.18.0 e o glob administrativo. O título do guia Admin ainda traz 5.60.0 e o changelog inicia por um cabeçalho 5.69.1 antes de 5.70.0. Usar identificação experimental separada. Importer em 0.13.0-rc.1, com suíte própria.
- `npm run validate` encadeia validadores do compêndio, conteúdos, builds raciais, bundles, links, Foundry e Admin. Os testes Admin usam node:test. Não havia teste da raiz HTTP local.

## Linha de base antes de editar

Após instalar o lock original com `npm ci`, foi colocado Node 22.23.5 no PATH dos testes. A máquina tinha Node 26.14.0 e npm 11.21.3, embora engines peça 22.x. O lançador npm do sistema informa o motor 26 na instalação. O sandbox inicialmente impediu o download do Acorn, resolvido com acesso autorizado ao registro.

| Comando | Resultado anterior |
| --- | --- |
| npm run validate | saída 0 |
| npm run test:admin | 57 passaram, zero falhas |
| npm run validate:admin | 84 verificações, sem erros ou avisos |
| npm run test:foundry | saída 0 |

Nenhuma falha de suíte anterior. Na inspeção de `tools/dev-admin-server.mjs`, a condição para caminho vazio entregava `admin/index.html` na raiz. O retorno ao compêndio exige corrigir esse comportamento e testar separadamente / e /admin. O manipulador estático também aceitava separadores invertidos codificados no Windows. Restringir os caminhos internos ao adicionar a Wiki.

Docker CLI presente, daemon desktop-linux inacessível. Supabase CLI e psql ausentes do PATH. Usar PostgreSQL embarcado nos testes, sem inferir homologação da pilha Supabase. O relatório da implementação registra os resultados posteriores.
