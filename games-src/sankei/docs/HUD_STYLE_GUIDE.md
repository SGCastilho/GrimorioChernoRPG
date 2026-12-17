# HUD de combate

## Stability & Clarity · 0.8.1

Com até 25% da vida, aplique borda carmesim e exclamação fixa na barra. Preserve contraste no texto e mantenha o aviso sem piscar. A Ultimate pronta mostra nome, estado e atalho com realce dourado. Ao escolher uma carta, mostre o progresso da parceria e o próximo passo. Diferencie requisito banido, receita pronta para o baú e evolução concluída.

Teste com flashes desligados, toque e teclado. Na arena, preserve a leitura do centro do personagem, do avanço do círculo de perigo e dos projéteis. Compare a mesma sequência de golpes com os números ligados e desligados. Inclua 1024 × 576 como verificação adicional.

## Feedback de combate · 0.8.0

Mantenha o tremor no campo de jogo, com a interface estável. Separe a confirmação de crítico da leitura da vida e dos avisos de perigo. Confira a sobreposição de impactos e mortes com o HUD expandido em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440. Teste também o perfil Reduzido e a opção de redução de flashes.

## Formas e decisões · 0.7.0

Mude retrato, nomes, ícones e duração em conjunto. Na ficha expandida, teste números de sete dígitos e ascensões altas. Use `numberBR` na exibição de inteiros, por exemplo 1.000 e 1.234.567. As receitas devem mostrar o parceiro nos dois sentidos, inclusive quando uma passiva serve a várias habilidades. Confirme os estados ausente, adquirido, elegível, concluído e bloqueado.

A tela de ressurreição informa o custo e a proteção da retomada. Espaço confirma uma vez. No baú, 1 também confirma. Consumir a entrada na tela ativa evita disparar a Ultimate. Confira a [política dos controles](CRIMSON_AWAKENING.md#combinações-e-controles).

## Ascensão Ilimitada · 0.6.0

O slot transcendido usa realce violeta e nível efetivo. Reserve espaço para três ou mais dígitos e mantenha o indicador de evolução separado do número. A dica mostra nível convencional, ascensões e totais por categoria. Tab abre os atributos com histórico. A tela de resultados mantém a consulta da build.

Use os três ícones transparentes dos caminhos sobre os fundos do jogo. Nas cartas manuais, mostre raridade em texto, item, níveis, incremento e prévia do efeito. No Destino, agrupe avisos e respeite preferências de som, flashes e movimento. Verifique a leitura em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440.

## Organização

O topo reúne XP, tempo, dificuldade, modo, abates e jade. A coluna esquerda contém portrait, nível, vida, proteção e duas fileiras de inventário. Diamante de canto indica evolução, aro iluminado indica máximo e véu indica recarga. Na base ficam o recurso, a Ultimate, o atalho e os indicadores especiais de cada personagem.

Use **H** para alternar Automático, Compacto e Expandido. As alternativas são J, K, U e V. Automático expande em nível, atributos, habilidades, baú, assimilação e Grimório em partida. Esc abre a pausa com acesso ao Grimório. Abaixo de 761 px as escolhas têm prioridade e a coluna é ocultada durante a seleção.

O perfil guarda modo, tecla, escala de 75% a 125%, opacidade de 25% a 100%, painel, dicas e recargas. A transparência alcança o fundo. Teste 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440, inclusive texto longo e arquivo anterior.

## Leitura

- Vida atual/máxima, regeneração por segundo, armadura, resistência do domínio, escudo e movimento efetivo.
- Dano global, chance e multiplicador crítico, frequência relativa (inverso do intervalo), redução efetiva do intervalo, Multiplicidade, velocidade de projéteis, área e duração.
- Magnetismo com alcance inicial ou atração total, sorte, XP, fator de jade da base, carga da Ultimate, retornos e usos das três ações. Percepção e Disciplina para Mo Feng.
- Corrupção acompanha a dificuldade. Perfuração pertence a ataques específicos. Não existe atributo global de perfuração. O fator de jade exclui prêmios e bônus fixos. O dano nominal antecede crítico, arredondamento, proteções e condições do alvo.

As dicas comparam etapas sucessivas através de `stats`. A última incorpora o estado ativo do combate. Dicas de itens mostram nível, receita e benefício. Prévias usam cópia dos níveis. O relógio da simulação para enquanto as escolhas estão abertas. Mover o mouse sobre o inventário não pausa o jogo.
