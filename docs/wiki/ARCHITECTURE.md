# Arquitetura e contratos HTTP

## Oficina e catálogo · 6.2.0 experimental

As duas entradas HTTP da Wiki atendem a classificação avançada. O orçamento de Functions permanece em onze no projeto. `GET /api/wiki/admin?op=settings&world=UUID` entrega os tipos, suas definições globais e as tags do mundo. `op=edit` acrescenta os valores da revisão de trabalho, os IDs associados e as definições exclusivas daquela entidade.

Os comandos POST `type`, `duplicate`, `templates`, `field` e `tag` chegam à RPC restrita `wiki_config_save`. O servidor permite somente as chaves de cada comando. As gravações verificam a versão da tag ou do template e serializam mudanças no mesmo mundo. O comando `draft` aceita o objeto opcional `metadata` com `version`, `values` indexado por UUID do campo, `secondary` e `tags`. Clientes anteriores podem omitir o objeto. O banco reaproveita valores e vínculos compatíveis da revisão de origem.

Nos catálogos, `tags` é uma lista de UUIDs separados por vírgulas. A consulta exige **todas** as tags selecionadas e aceita o tipo principal **ou** secundário. A seleção, a busca e o estado antecedem a contagem, a ordenação e a paginação no PostgreSQL. As facetas públicas são extraídas de revisões visíveis. A página do artigo recebe atributos públicos com nomes e valores projetados, inclusive o título público atual de uma entidade referenciada.

Na 6.1 os handlers também atendem consultas editoriais, catálogo e comandos autenticados. O adaptador local executa as mesmas RPCs em PGlite, instalado pelo servidor de desenvolvimento. O servidor hospedado usa PostgREST. Consulte a [tabela de operações, payloads e respostas](IMPLEMENTATION-REPORT-6.1.0.md#contratos-http). Os contratos da fundação abaixo continuam disponíveis.

## Fluxo

`/wiki` entrega HTML estático. `wiki/js/app.js` controla seleção e estados. `api.js` usa fetch de mesma origem, sem cookie, para obter a primeira página e navegar. O status é uma sondagem opcional. A tela solicita diretamente a lista, evitando uma viagem extra. A página não consome o registro de D&D.

Duas funções Node com exports por método preservam a separação entre leitores e administração. Os módulos em `api/_lib/wiki/` não são funções individuais. `config` valida o ambiente na requisição. `authorization` usa o Admin. `validation` restringe parâmetros. `service` coordena o repositório, `serialize` projeta campos permitidos e `errors` padroniza falhas em conjunto com `json` e `safe` do Admin.

`repository` seleciona uma implementação explícita com `listPublicWorlds`, `listAdminWorlds` e `check`. O adaptador Supabase usa o cliente oficial em `database` e a Data API. Não guarda estado de usuário. Não segue redirecionamentos e limita cada fetch a cinco segundos sem repetição automática. O mock usa registros fictícios em memória. Nenhum adaptador grava no Git.

## Rotas

Todas as respostas dos handlers são JSON UTF-8, com `Cache-Control: no-store, private`. Consultas aceitam apenas os parâmetros indicados, sem repetições. Não há escrita de conteúdo.

| Método e caminho | Permissão | Sucesso 200 |
| --- | --- | --- |
| `GET /api/wiki/public?op=status` | Pública | `{"ok":true,"available":false}` quando desligada. true indica configuração válida, sem abrir conexão. |
| `GET /api/wiki/public?op=worlds` | Pública | Lista paginada apenas de publicados. Cada item contém slug, name e description. |
| `GET /api/wiki/admin` | Sessão Admin | Lista paginada dos quatro estados. Acrescenta id, status e updatedAt a cada item. |
| `POST /api/wiki/admin` | Sessão, Origin igual à origem da requisição e X-CSRF-Token | Diagnóstico sem corpo e sem parâmetros. Lê até um id mesmo em tabela vazia. Em Supabase retorna `{"ok":true,"mode":"supabase","connected":true}` apenas após sucesso. Em mock retorna `{"ok":true,"mode":"mock","connected":false}`. |

As duas listas aceitam `page` (1 a 10000, padrão 1) e `limit` (1 a 50, padrão 20), inteiros decimais sem zeros iniciais. Ordenação por slug ascendente. O repositório filtra **antes** de aplicar o intervalo e busca uma linha extra. O serviço calcula hasMore e descarta a linha adicional. Nenhum total global é serializado. Uma página sem linhas retorna 200.

```json
{"ok":true,"worlds":[],"page":1,"limit":20,"hasMore":false}
```

Erros controlados seguem `{"ok":false,"error":{"code":"WIKI_UNAVAILABLE","message":"A Wiki está indisponível no momento."}}`. Parâmetro inválido resulta em 400 INVALID_QUERY, sessão inválida ou expirada em 401 UNAUTHENTICATED, origem ou CSRF incorretos em 403 INVALID_ORIGIN ou INVALID_CSRF. Admin sem configuração retorna 503 ADMIN_NOT_CONFIGURED. Configuração inválida, lista desativada ou falha de banco retornam 503 WIKI_UNAVAILABLE sem causa interna. Falha imprevista no handler usa 500 INTERNAL_ERROR. Métodos sem export são recusados pelo servidor (405 local). Não dependa do corpo de erros da plataforma.

## Evolução

O link da Wiki para `/games/sankei/index.html` abre um jogo estático independente. Cada execução de `npm run build:static` recompila o Sankei com as imagens de `games-src/sankei/public/assets/` antes de montar `dist-site`. Consulte o [guia do Sankei](../../LEIA-ME-SANKEI.md) para atualizar e testar a arte.

Desde o Sankei 0.3.0, a entrada do jogo compila `games-src/sankei/src/main.ts`. A galeria e as matrizes de arte ficam no projeto local. O save permanece no navegador, independente das APIs e dos dados da Wiki. Na 0.4.0, o esquema local 5 preserva os perfis anteriores e separa os recordes Normal e Turbo na mesma origem. A 0.5.0 do Sankei acrescenta Mo Feng e preferências de HUD no esquema local 6, sem mudança na API ou no banco da Wiki. Na 0.6.0, o perfil local 7 do Sankei guarda estatísticas de ascensão e preferências na mesma origem. As melhorias ficam apenas na memória da partida. A partir da 0.7.0, o jogo aparece como Cherno Survivals no menu e na Wiki. O caminho permanece o mesmo e o perfil 8 acrescenta os dados de Kimi e Akane no navegador. A 0.8.0 mantém esse perfil e acrescenta preferências audiovisuais. O [ranking opcional](../../games-src/sankei/docs/RANKING_SETUP.md) usa um projeto Supabase independente e uma RPC específica do jogo. As migrations do jogo não são aplicáveis à Wiki. Nenhuma função pública adicional foi criada no Grimório.

No Preview da Etapa B, as funções seguem em api/ e os arquivos estáticos vêm de dist-site, montado por `npm run build:static`. A lista de arquivos públicos é compartilhada com o servidor local. As Functions administrativas continuam incluindo o manifesto e os dados para leitura no servidor. O diagnóstico de banco e os testes de aceite estão descritos no [registro de homologação](HOMOLOGATION-6.0.0.md).

Uma mutação futura deve validar sessão, origem e CSRF antes de acessar o repositório, limitar o corpo com readJson do Admin, validar campos por operação e conferir permissão sobre o mundo. Mudanças correlacionadas exigem transação e verificação de concorrência. Um novo acesso ao banco exige migration de privilégios e teste negativo. Não ofereça uma API genérica que aceite tabela, coluna, filtro SQL ou caminho do cliente.

O Admin usa History API e o compêndio usa fragmentos. A única nova reescrita é de /wiki para /wiki/index.html. Recursos locais usam caminhos absolutos por módulo. Não há roteador global novo. Veja [configuração](SETUP.md) e [segurança](SECURITY.md).
