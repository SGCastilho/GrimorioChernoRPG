# Advanced Entities · 6.2.0 experimental

A Oficina permite configurar tipos, atributos e tags por mundo. A implementação local está na branch `feature/6.2.0-advanced-entities`, criada a partir de `d5f124c`, a 6.1.1 aprovada. O compêndio continua na versão 5.70.0. Os bundles Foundry seguem seu ciclo próprio.

## Testar na Oficina

1. Entre no [Admin local](http://127.0.0.1:6100/admin), abra **Gerenciar Wiki** e selecione o mundo.
2. Em **Tipos e atributos → Criar tipo**, informe nome, plural e slug. Escolha ícone, cor e ordem. Salve e use **Criar atributo**. Nos tipos iniciais, **Instalar atributos sugeridos** importa as sugestões daquele tipo. A instalação repetida preserva edições.
3. Volte a **Entidades → Nova entidade** e escolha o tipo. Preencha o artigo no centro e os campos em **Atributos**. Use **Também é** para escolher tipos secundários. Em **Tags**, procure uma existente ou crie uma durante a edição.
4. Salve o rascunho. Uma entidade salva pode receber **Atributo exclusivo**. Sua definição e seus valores pertencem somente àquela entidade.
5. Clique em **Publicar**. Em um mundo publicado, a página individual mostra a ficha pública. Para testar a separação editorial, altere um valor e salve somente o rascunho. A página pública conserva a edição publicada.
6. No catálogo, combine tipo, busca e tags. O artigo precisa reunir todas as tags selecionadas. Um tipo secundário também encontra o artigo, uma única vez. O filtro de estado está disponível na Oficina.

## Formatos

| Formato | Valor e controle |
| --- | --- |
| Texto curto e longo | Texto simples, até 500 ou 8.000 caracteres. Os templates de data narrativa usam texto e aceitam calendários fictícios. |
| Inteiro e decimal | Número inteiro dentro da faixa segura do JavaScript ou número decimal finito. |
| Data | Data civil válida em `AAAA-MM-DD`. |
| Booleano | Sim, não ou sem valor. O valor falso satisfaz a obrigatoriedade. |
| Seleção única e múltipla | Uma opção cadastrada ou uma lista sem duplicações. |
| Referência | Uma entidade existente no mesmo mundo, selecionada por pesquisa. A API pública projeta o título do alvo quando ele estiver visível. |

Cada definição possui UUID, slug, ajuda, valor inicial opcional, ordem, obrigatoriedade, privacidade e estado. Rascunhos aceitam campos obrigatórios incompletos. O cliente, o servidor e o PostgreSQL verificam o formato. A publicação valida a revisão e os campos obrigatórios em uma transação.

## Revisões e limites

Tipos, rótulos, valores e associações são capturados por revisão. A leitura pública ainda verifica a privacidade atual dos campos e a publicação dos alvos de referência. O arquivamento conserva os registros. Alterações incompatíveis com valores históricos exigem criar outro campo e migrar os valores explicitamente. A ordem de exibição é um número editável por teclado. A classificação secundária não introduz campos obrigatórios. [Modelo de dados](DATABASE-SCHEMA.md) · [Decisões editoriais](DECISIONS.md)

A migration incremental acrescenta seis relações com RLS e FKs compostas. O backend utiliza as duas Functions da Wiki já existentes e a sessão administrativa com CSRF. A configuração, as consultas e as gravações passam por RPCs de escopo definido. [Contratos](ARCHITECTURE.md) · [Privilégios](SECURITY.md)

## Evidência de entrega

O ensaio no Chrome criou o tipo **Guardião Espiritual**, um campo público e outro privado, uma classificação secundária e uma tag. O artigo foi encontrado pelo tipo secundário e pela tag. A ficha mostrou somente o campo público. Uma edição posterior ficou restrita ao rascunho. As capturas da ficha em 390, 1024 e 1366 pixels mostram a disposição vertical em celular e a ficha lateral nas telas maiores.

Os testes utilizaram mundos fictícios em bancos isolados. Na instalação local, a conferência dos registros do responsável preservou os seis mundos, 66 tipos, três entidades e seis revisões existentes. A lista de comandos, os backups, o dry-run e as pendências remotas estão no [relatório de homologação](HOMOLOGATION-6.2.0.md).
