# Guia de configuração da Wiki

A Etapa A não exige conta externa. Use o mock para a interface e PGlite para os testes. Nenhum comando do ciclo local deve apontar para um banco hospedado.

## Desenvolvimento local

1. Na raiz, confira `node -v` (22.x) e execute `npm ci` com dependências de desenvolvimento. O npm instala o SDK e o PostgreSQL embarcado dos testes.
2. Para conferir a condição inicial, execute `npm run admin:dev` sem configurar a Wiki. Abra [a página](http://127.0.0.1:3000/wiki). A indisponibilidade é esperada. O [compêndio](http://127.0.0.1:3000/) e o [Admin](http://127.0.0.1:3000/admin) são independentes.
3. Para ver dados fictícios, acrescente apenas estas linhas ao `.env.local` na raiz, sem substituir variáveis existentes. Se as variáveis já estiverem definidas no terminal, o Node prioriza o ambiente do processo.

```dotenv
GRIMORIO_WIKI_ENABLED=true
GRIMORIO_WIKI_MODE=mock
```

4. Reinicie com `npm run admin:dev`. Use o mesmo host e porta durante o login e os testes. O servidor escuta apenas em 127.0.0.1 e aceita PORT. A página deve mostrar três mundos fictícios. Troque a seleção e volte ao compêndio.
5. Para testar a administração manualmente, preserve a configuração local do [Grimório Admin](../GRIMORIO-ADMIN.md). Se ainda não existir, use `npm run admin:hash-password` em terminal interativo, coloque o hash em GRIMORIO_ADMIN_PASSWORD_HASH e um segredo aleatório exclusivo de no mínimo 32 caracteres em GRIMORIO_SESSION_SECRET. Mantenha GRIMORIO_ADMIN_WRITE_MODE=mock. Não use valores literais de exemplo. A suíte automatizada cria sua própria sessão efêmera.
6. Execute `npm run test:wiki`. Para verificar compatibilidade, execute também `npm run validate`, `npm run test:admin`, `npm run validate:admin` e `npm run test:foundry`. A suíte Wiki é independente de validate.

## Conferência dos endpoints

Abra [o status](http://127.0.0.1:3000/api/wiki/public?op=status) e [a lista pública](http://127.0.0.1:3000/api/wiki/public?op=worlds). O status só verifica habilitação e validade da configuração. Em uma sessão autenticada em /admin, a [lista administrativa](http://127.0.0.1:3000/api/wiki/admin) inclui também mundos ocultos. Sem sessão, o retorno esperado é 401 se o Admin estiver configurado.

Para o diagnóstico, após login use este trecho revisado no console de desenvolvimento da própria página /admin. Ele usa o cookie HttpOnly automaticamente e só exibe o resultado da sondagem. Não cole tokens ou segredos.

```js
const session = await fetch('/api/admin/session', { cache: 'no-store' }).then(r => r.json())
if (!session.authenticated) throw new Error('Entre no Grimório Admin')
const result = await fetch('/api/wiki/admin', {
  method: 'POST',
  headers: { 'X-CSRF-Token': session.csrfToken },
  cache: 'no-store'
})
console.log(result.status, await result.json())
```

No mock, connected é false. Em Supabase, espere 200 e connected true mesmo se a tabela estiver vazia. Em 403, confira a origem da página e renove a sessão. Em 503, verifique a flag, o modo, as variáveis exclusivamente no servidor, a migration, a Data API e as permissões. Não habilite mock para contornar falhas reais.

## Supabase local opcional

Use um runtime de contêineres ativo e [Supabase CLI](https://supabase.com/docs/reference/cli/supabase-migration-up). Os comandos abaixo usam a CLI v3. Confira `supabase --version` e o help da instalação. Não vincule o projeto local a um remoto para este teste.

1. Em uma cópia de desenvolvimento, confira se a pasta supabase contém a migration. Execute `supabase init` apenas se ainda não houver configuração do CLI. Não sobrescreva uma configuração existente. Revise arquivos gerados antes de incluí-los no Git.
2. Execute `supabase start` e confira o alvo local. Em uma pilha nova, verifique se a migration já foi aplicada. Para pendências use `supabase db push --dry-run` e `supabase migration up` **sem --remote** na CLI v3. Confira com `supabase migration list`. Não use reset em uma pilha com dados a preservar.
3. Consulte `supabase status` em ambiente privado. Em .env.local, troque o modo para supabase, configure SUPABASE_URL com a URL da API local (não a URL SQL ou do Studio) e SUPABASE_SECRET_KEY com a Secret Key local gerada pela pilha. Não envie essa saída a terceiros. Se a CLI só oferecer chaves legadas, atualize-a ou permaneça no modo de teste explícito.
4. Reinicie o servidor. Confirme diagnóstico real e lista vazia em instalação nova. Em banco local descartável, use dados fictícios para testar os quatro estados. Com os papéis anon e authenticated verifique que não se lê nem altera nenhuma tabela. Confira que o papel de serviço só lê as colunas previstas. Remova o acesso a segredos dos registros de teste.
5. Execute `supabase stop` ao terminar. Consulte [desenvolvimento local e migrations](https://supabase.com/docs/guides/local-development/overview).

## Criação futura do projeto de homologação

**Somente após o responsável autorizar a Etapa B.** Não use produção como ambiente de teste.

1. No Dashboard do Supabase selecione a organização responsável, crie um projeto exclusivo de homologação da Wiki e confira custos, região próxima às funções e requisitos de residência dos dados. Gere uma senha forte de banco, guarde-a no gerenciador de segredos e limite os membros com privilégios administrativos. Ative MFA para operadores.
2. Aguarde o provisionamento. Confirme nome, referência, região, retenção de backups e possibilidade de restauração. Confira se o schema public está disponível na Data API e se não há tabelas homônimas. Não conceda grants gerais para fazer a API responder.
3. No painel de conexão, obtenha a URL HTTPS do projeto. Em Settings → API Keys, crie ou selecione uma chave secreta própria desse ambiente, identificada pelo uso. Guarde-a diretamente no cofre de segredos. A aplicação aceita `sb_secret_`, não usa a publishable key nem o JWT legado service_role. A URL padrão termina em .supabase.co, sem caminho, credenciais ou parâmetros. Loopback só é aceito em desenvolvimento e teste. Veja [chaves oficiais](https://supabase.com/docs/guides/getting-started/api-keys).
4. Aplique a migration revisada pelo procedimento abaixo. Não crie buckets públicos, não habilite login de jogadores e não importe dados do compêndio.
5. Configure apenas o ambiente de homologação da Vercel. Mantenha a flag desligada até verificar permissões. Em uma prévia aprovada, habilite o modo supabase com credenciais exclusivas e valide o fluxo. Atualizações de configuração na Vercel precisam de um novo deployment no ambiente correspondente. Nenhuma publicação foi executada nesta etapa.

## Variáveis na Vercel

| Variável | Valor e escopo |
| --- | --- |
| GRIMORIO_WIKI_ENABLED | false por padrão, inclusive em Production. true apenas no ambiente autorizado. |
| GRIMORIO_WIKI_MODE | supabase em ambiente hospedado quando habilitado. mock é rejeitado em Preview e Production. |
| SUPABASE_URL | Origem HTTPS do projeto correspondente, apenas no servidor. |
| SUPABASE_SECRET_KEY | Secret Key do ambiente, marcada como sensível e restrita ao servidor. Não usar prefixo público. |

Preserve GRIMORIO_ADMIN_PASSWORD_HASH, GRIMORIO_SESSION_SECRET e as variáveis do fluxo Git existente. Não compartilhe uma chave entre Preview e Production. Restrinja Preview a código confiável. A Wiki não requer GITHUB_TOKEN, senha SQL ou chave de navegador.

## Aplicação segura, em janela aprovada

- Revise a [migration](../../supabase/migrations/20261209000100_wiki_foundation.sql) e o [modelo](DATABASE-SCHEMA.md) com outra pessoa. Execute a suíte local, valide uma instalação descartável com a versão de PostgreSQL do destino e tenha backup recuperável e plano de restauração. Deixe a Wiki desligada.
- Confira manualmente o identificador do ambiente de homologação. Na CLI v3 autenticada, consulte `supabase migration list --remote=REF_DE_HOMOLOGACAO` e `supabase db push --remote=REF_DE_HOMOLOGACAO --dry-run`. Substitua o marcador apenas pela referência revisada. Confira Target, histórico e a lista exata de mudanças. Não use senha na linha de comando, opções de seed, aprovação automática ou reparo de histórico.
- Somente com aprovação para esse destino, o operador executa `supabase db push --remote=REF_DE_HOMOLOGACAO` e confirma interativamente após conferir o alvo. Se a CLI tiver sintaxe diferente ou houver divergências, pare e revise o [manual de db push](https://supabase.com/docs/reference/cli/supabase-db-push). Não execute a mesma migration por dois meios.
- Confira o histórico, os cinco conjuntos de privilégios, RLS, a negação direta a anon e authenticated e as FKs cruzadas em dados descartáveis. Faça a sondagem administrativa, as leituras pública e privada e os testes de ausência de vazamento. Valide 401, 403, 503 e no-store. Registre somente resultados sanitizados.
- Em falha, mantenha a Wiki desligada, confirme o estado transacional e preserve evidências. Não apague tabelas nem force o histórico. Use uma migration corretiva revisada ou restauração do backup em ambiente isolado. Produção requer decisão e plano próprios.

## Prévia funcional 6.1.0 (local)

Mantenha a configuração mock local descrita acima e inicie `npm run admin:dev`. Abra `/admin`, autentique-se e acesse `/wiki/manage.html` (também acessível por Gerenciar Wiki na página `/wiki`). Crie um mundo novo, marque-o como publicado e crie uma entidade. Onze tipos iniciais são cadastrados automaticamente para mundos novos. Salve o rascunho; clique em Publicar versão salva para exibir a página pública. Para editar uma publicação, salve novo rascunho e publique explicitamente quando aprovado. Slug e tipo principal ficam fixos nesta prévia. O mock mantém alterações em memória; reiniciar o processo restaura os dados fictícios iniciais. Não cadastre conteúdo definitivo nesse modo. Não há migração automática de mock para Supabase.

A Etapa B deverá validar também a segunda migration `20261209000200_wiki_functional.sql`, que adiciona três RPCs `SECURITY DEFINER` com execução restrita a `service_role`. Não aplique a segunda antes da primeira. Não adicione grants amplos de tabelas nem execute SQL remoto sem identificar o projeto de homologação e autorização. As versões de CLI variam: use a sintaxe confirmada pelo `--help` da versão instalada. Não execute migrations pelos dois meios (CLI e SQL Editor) no mesmo destino sem reconciliar histórico. Faça smoke tests em Preview, com variáveis exclusivamente de homologação e dados fictícios. A flag de Production continua desligada. Não habilite a Wiki em produção até testar CRUD, permissões, concorrência, cache, cookies HTTPS e recuperação de dados no Supabase hospedado.
