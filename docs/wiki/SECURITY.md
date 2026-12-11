# Segurança e privacidade

## Divulgação dos atributos · 6.2.0 experimental

Uma publicação guarda a visibilidade do campo. Para divulgá-lo, o servidor exige visibilidade pública tanto no snapshot quanto na definição atual. Tornar um campo privado suprime o valor na leitura seguinte. Um campo originalmente publicado como privado precisa de nova publicação para aparecer. O título de referência só é obtido pela projeção de entidades publicadas em mundos publicados. Despublicar o alvo remove da ficha o campo de referência inteiro. A projeção pública omite o UUID do alvo.

Os filtros públicos de tags e classificações partem dos ponteiros aprovados. A presença de um cookie administrativo mantém a mesma projeção. Ícones têm uma lista de caracteres permitidos, cores exigem seis dígitos hexadecimais e o frontend cria nós de texto. A validação da aplicação e as restrições SQL cobrem valores, escopo e cardinalidade.

As seis relações novas têm RLS, acesso direto revogado e nenhuma política permissiva. As sete RPCs de entrada usam `SECURITY DEFINER`, objetos qualificados, `search_path` vazio e execução restrita a `service_role`. As rotinas auxiliares e as implementações anteriores renomeadas têm execução revogada dos papéis da aplicação. O gateway administrativo verifica sessão, origem e CSRF. [Auditoria da 6.2](../../tools/wiki-advanced-grants.sql)

Na 6.1 experimental, o banco concede EXECUTE em cinco funções ao backend. A projeção aprovada exclui notas e referências ao rascunho. Versões, transações e FKs compostas protegem as alterações, e a oficina exige a sessão e o CSRF do Admin. Revise a [superfície de segurança da 6.1](HOMOLOGATION-6.1.0.md#privilégios-e-riscos) junto aos controles da fundação.

## Fronteiras atuais

1. A flag começa desligada. A página estática só fornece estrutura e recursos. Nenhum dado privado está embutido nela. O cliente usa credenciais omitidas, texto literal e apenas o endpoint público.
2. Um cookie válido não amplia consultas públicas. A consulta inclui `status = published` antes da ordenação e do intervalo. A resposta só contém slug, nome e descrição, além dos metadados de paginação. Uma linha inesperada ou um valor não textual interrompe a operação. Campos de mundo publicado são públicos por definição. Nunca grave segredos na descrição.
3. O administrador atual tem escopo global. A função administrativa valida a sessão existente antes de consultar configuração e banco. GET recusa origem divergente se informada. Métodos de comando exigem Origin e X-CSRF-Token vinculado à sessão. O POST atual só diagnostica conectividade. O login, as regras de expiração, a assinatura e os cookies continuam sob controle do Admin.
4. A Data API não concede acesso direto aos papéis anon e authenticated. Todas as tabelas têm RLS sem políticas permissivas. A chave secreta do Supabase pode ignorar RLS. A migration revoga grants automáticos e permite a service_role ler somente seis colunas de worlds. A chave ainda pode ter privilégios em outros objetos do projeto. Isole o projeto, restrinja acesso operacional e mantenha a verificação de autorização no servidor.
5. O servidor não devolve host, chave, metadados de banco ou texto do SDK. O diagnóstico distingue simulação de conexão confirmada. Respostas JSON têm no-store e private. A CSP local e a configuração Vercel restringem scripts e conexões à origem, impedem enquadramento e desabilitam objetos e formulários na Wiki.

## Extensões obrigatórias antes de novas leituras

- Resolver permissão e mundo antes de cada consulta. Itens inexistentes e inacessíveis devem ter resposta pública indistinguível. Não entregar uma lista completa ao navegador para filtragem. Aplicar a mesma projeção a pesquisa, facetas, paginação, contagens, links, autocompletar e mensagens.
- Exigir publicação do mundo e da entidade, revisão apontada e aprovada, tipo visível e campos autorizados. Nunca incluir notas, versões de trabalho ou referências internas não resolvidas. Validar referências estruturadas e bloquear HTML arbitrário. Autores precisam revisar também segredos escritos em texto livre.
- Para relações, conferir permissão de ambos os extremos, tipo, vínculo, descrição e reciprocidade. Não expor nem mesmo um identificador, rótulo ou contador de um alvo secreto.
- Armazenar originais e derivados em buckets privados com políticas restritivas. Autorizar cada leitura e emitir URLs assinadas de curta duração somente após validar visibilidade. Não gravar URLs assinadas no conteúdo ou em cache compartilhado.
- Exigir transação para aprovação, mudança de visibilidade e revisão de vínculos. Adicionar proteção contra conflitos, limitação de frequência e trilha de auditoria antes de liberar escrita ou tráfego público sustentado.

## Operação

A função de Preview e a sondagem de homologação vinculam a conexão à origem do projeto informado pelo responsável. O valor da Secret Key entra somente pelo ambiente. A assinatura das sessões de Preview inclui um prefixo de ambiente, além de usar nome de cookie próprio e segredo de sessão exclusivo.

Na Etapa B, o Preview usa cookie de host com nome e assinatura próprios, Secure, HttpOnly, SameSite=Strict e Path=/. O operador define segredos independentes por ambiente e restringe a branch que os recebe. O build copia os recursos distribuíveis para dist-site. A raiz do repositório contém material interno e deve ficar fora da saída estática. Verifique os testes de exposição e sessão no [roteiro de homologação](HOMOLOGATION-6.0.0.md).

Mantenha os segredos separados por ambiente. Não publique .env, saída de supabase status, dumps, cookies ou cabeçalhos de autenticação. Se houver suspeita de vazamento, desative a Wiki no ambiente afetado, revogue ou rotacione a chave comprometida, revise acessos e restaure o serviço somente após nova validação. Desligar a flag por si só não revoga chaves. Use [a referência de chaves](https://supabase.com/docs/guides/getting-started/api-keys) e [o guia de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
