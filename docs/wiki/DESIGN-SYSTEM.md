# Identidade e interação

A Wiki compartilha `/css/styles.css` com o compêndio. Mantenha ajustes específicos em `wiki/css/wiki.css`. A marca usa o sigilo geométrico e a palavra Grimório. O céu e o globo de `wiki/atlas.svg` são ornamentais e locais. Não representam geografia oficial.

| Função | Referência do Grimório |
| --- | --- |
| Fundo e superfícies | --bg (#12141f), --bg-elev, --surface |
| Hierarquia | --serif para títulos e mundos, --sans para leitura, --mono para rótulos |
| Destaque e seleção | --gold (#c9a55c), --gold-soft e losango preenchido |
| Texto e divisórias | --text, --text-dim e --border |
| Foco | contorno lilás visível fora do controle |

O cabeçalho mantém o retorno ao compêndio. A introdução dá contexto, seguida de mundos públicos em grade responsiva e da área reservada ao catálogo. A seleção inicial é o primeiro mundo da página. Outro clique altera título e descrição localmente. Não persista mundos privados nem pré-carregue listas administrativas. Os exemplos são fictícios e declarados como tal.

## Verificação de interface

1. Abra /wiki com teclado e confirme a ordem de navegação, foco, leitura do estado e seleção com Enter ou espaço. Use botões nativos com aria-pressed e texto inserido por textContent.
2. Observe carregamento, lista vazia, indisponibilidade com opção de tentar novamente e seleção válida. A navegação por página só aparece se necessária. Sem JavaScript, exiba orientação e mantenha o link de retorno.
3. Confira largura estreita, nomes longos, quebras de linha na descrição e contraste sobre o globo. Evite texto sobre artes externas e controles que sugiram ações indisponíveis.
4. No catálogo futuro, adote a hierarquia visual de busca, filtros e cartões das referências funcionais, mantendo marca e cores próprias. Não antecipar telas de edição ou classificação.
