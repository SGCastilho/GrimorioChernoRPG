# Identidade e interação

## Entidades avançadas · 6.2.0 experimental

Na Oficina, **Tipos e atributos** abre as definições do mundo ativo. **Nova entidade** apresenta os tipos ativos na ordem cadastrada, cada qual com seu ícone, cor e quantidade de campos ativos. O administrador define a ordem por um campo numérico utilizável pelo teclado. A duplicação permite experimentar outro template com novos identificadores.

O artigo permanece no centro. O painel contextual agrupa **Classificação principal**, **Também é**, **Atributos** e **Tags** em seções nativas recolhíveis. Campos privados têm indicação textual. Campos obrigatórios têm asterisco. Seleções usam opções cadastradas, referências têm busca por título e tags podem ser criadas no próprio editor. Datas narrativas dos templates usam texto livre.

O leitor encontra a ficha ao lado do artigo em telas largas e logo após o texto em telas estreitas. Cada cartão mostra até duas tags e a contagem adicional. Ambos os catálogos mantêm cards e lista, filtros combináveis e limpeza em uma ação.

Na 6.1.1, as páginas da Wiki usam a mesma sidebar adaptativa e o mesmo estado de fixação do compêndio. O banner astronômico fica no catálogo. A Oficina usa título compacto, canvas editorial e painel contextual à direita. Em telas estreitas, os controles de mundo e publicação vêm antes do conteúdo. Cards e lista compartilham ícones e cores de tipo. O estado de publicação sempre aparece por escrito. A barra de ações do editor acompanha a rolagem e os avisos de sessão, conflito e conexão aparecem na área de feedback.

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
