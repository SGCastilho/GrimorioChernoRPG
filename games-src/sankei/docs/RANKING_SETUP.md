# Salão dos Sobreviventes · configuração

O ranking da 0.8.1 é opcional. A instalação padrão fica local. A aplicação usa uma função PostgreSQL chamada pela Data API. Não há serviço Node adicional nem Edge Function a publicar. **As migrations pertencem a um projeto Supabase exclusivo do jogo.** Não as aplique no banco da Wiki.

## 1. Preparar o ambiente

1. No [painel Supabase](https://supabase.com/dashboard), crie um projeto de desenvolvimento na sua organização. Escolha a região, guarde a senha do banco em um gerenciador e confira o plano antes de criar. Aguarde o provisionamento. Use outro projeto quando for publicar.
2. Em Authentication, nas opções de entrada, habilite [Anonymous Sign-Ins](https://supabase.com/docs/guides/auth/auth-anonymous). Configure limites de autenticação. Antes de abrir ao público, considere proteção contra criação abusiva de usuários. Um CAPTCHA obrigatório requer integrar o token ao fluxo de autenticação primeiro.
3. Mantenha a Data API ativa com o esquema `public` exposto e `hall` privado. Na área de conexão do projeto obtenha a URL e uma [publishable key](https://supabase.com/docs/guides/api/api-keys) com prefixo `sb_publishable_`.

## 2. Instalar o backend

No SQL Editor do projeto escolhido, como proprietário, aplique **uma vez**, em ordem, os arquivos completos.

1. [20261217000100_hall.sql](../supabase/migrations/20261217000100_hall.sql) instala tabelas, índices, RLS, funções de validação e moderação e a RPC `public.survivors`.
2. [20261217000200_catalog.sql](../supabase/migrations/20261217000200_catalog.sql) instala o catálogo de regras `sankei-1`.
3. [20261217000300_clarity.sql](../supabase/migrations/20261217000300_clarity.sql) muda a versão aceita de 0.8.0 para 0.8.1 sem alterar regras, sessões históricas, posições ou recibos.

Se a base dedicada já estiver na 0.8.0, aplique apenas a terceira migration após autorização. Coordene a troca do cliente com o fim das partidas e dos envios pendentes. A RPC rejeita novos inícios da 0.8.0 e o primeiro envio de sessões daquela versão após a troca. Um resultado já aceito pode recuperar o mesmo recibo. O teste local reproduz essa transição.

A segunda migration usa o catálogo fixo do lançamento. Para alterar as regras posteriormente, versione a temporada e crie outra migration. O teste local compara o catálogo com as definições de jogo.

Confira a instalação no SQL Editor.

```sql
select rules,version,active from hall.seasons;
select count(*) from hall.catalog;
select has_function_privilege('anon','public.survivors(text,jsonb)','execute') as visitante,
       has_function_privilege('authenticated','public.survivors(text,jsonb)','execute') as autenticado;
```

Espere uma temporada 0.8.1, cinco fichas, visitante falso e autenticado verdadeiro. O SQL instala também as [funções de banco](https://supabase.com/docs/guides/database/functions). A única RPC exposta ao jogo é `survivors`. As tabelas permanecem sem acesso direto para os papéis do cliente.

## 3. Configurar o jogo

Em `games-src/sankei`, copie `.env.example` para `.env.local` e preencha `VITE_HALL_URL` e `VITE_HALL_PUBLISHABLE_KEY`. Não coloque senha, token de administrador ou chave de serviço em variável VITE. Toda variável dessa família pode integrar o código público.

Com Node 22.x, execute `npm ci` e `npm run dev` nessa pasta. Reinicie o Vite ao trocar o ambiente. Para preparar o site na máquina, execute `npm run build:static` na raiz. Se outro ambiente for usado no futuro, configure nele as mesmas duas variáveis públicas antes de compilar. O identificador de armazenamento da autenticação é separado do perfil de jogo. Sem configuração, o menu informa a indisponibilidade.

## 4. Testar

- `npm run test:hall` aplica o SQL em PostgreSQL local PGlite com papéis e identidade de teste. `npm run test:legends` usa Chrome, Vite, o cliente Supabase, um transporte local de teste e a função real em PGlite. Defina `SANKEI_BROWSER_PATH` se o Chromium do Playwright não estiver instalado. Esses testes não comprovam o provisionamento da nuvem.
- No ambiente de desenvolvimento autorizado, abra duas sessões de navegador independentes. Consulte o Salão, jogue sem `?laboratorio=1`, escolha a categoria antes de iniciar e termine uma partida. Em Registrar no Ranking, informe o apelido e confirme. Compare a posição e a build na outra sessão. Verifique a sessão preservada ao recarregar e altere o apelido em Configurações.
- Teste também uma jornada sem rede no início e uma queda de rede no envio. A primeira é local. Na segunda, retome pela tela de resultado antes de sair ou recarregar. O ID original impede dois resultados.

## 5. Administração e diagnóstico

Use o SQL Editor autenticado do proprietário e os exemplos de [moderação](RANKING_SECURITY.md). O jogo não inclui painel administrativo. O banco registra o usuário SQL da ação. Ao compartilhar uma função SQL administrativa entre operadores, use os logs de acesso da plataforma para distinguir contas.

- **Sem conexão**. Confirme URL, chave pública, projeto ativo, rede e entrada anônima habilitada. Uma instalação com outras origens terá identidades independentes.
- **RPC ausente**. Confira ordem das migrations e exposição de `public`. Se necessário, recarregue o cache PostgREST com `notify pgrst, 'reload schema'` no banco autorizado.
- **Recusa de jornada**. Consulte as anomalias em `hall.audit`, a versão, a temporada, o apelido e o início da sessão. Uma sessão expira após um dia.
- **Tabela vazia**. Confira os filtros, a categoria, o período UTC e os estados de revisão. A sessão autenticada identifica o recorde próprio. Limpar os dados do navegador pode perder essa identidade mesmo que o perfil de jogo tenha sido exportado.
