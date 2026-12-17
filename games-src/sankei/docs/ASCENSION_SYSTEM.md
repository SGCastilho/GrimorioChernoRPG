# Ascensão Ilimitada · Beyond the Limits

## Kimi e Akane · 0.7.0

A chave de ascensão acompanha o índice da habilidade ou equipamento. Trocar a aparência da carta não cria uma segunda pilha. O voo mais veloz de um raio vira preparação mais curta do corte. Saltos viram investidas. A Multiplicidade da guarda aumenta os ataques sem duplicar a absorção. A evolução reaplica as melhorias ao perfil evoluído sem consumir níveis. Consulte a [matriz por índice](CRIMSON_AWAKENING.md#ascensão-e-conversão).

## Quando a escolha aparece

O jogador sobe de nível e a jornada verifica se existe ao menos uma melhoria convencional em `poolFor(l, hero, banned)`. O cálculo usa os identificadores do personagem, os níveis 8 e 5, as exclusões e o limite de seis equipamentos. Mo Feng pode completar a build com quatro artes. Não são necessárias evoluções. Com uma ou duas melhorias ainda válidas, o Despertar Espiritual continua oferecendo as cartas restantes e as oferendas usuais.

A escolha usa a própria tela de nível. As teclas 1, 2 e 3 correspondem aos três caminhos, na ordem da tabela. A escolha do caminho não gasta o nível que abriu a janela. A primeira recompensa é concedida pelo caminho selecionado.

| Caminho | Comportamento por nível |
| --- | --- |
| Caminho da Eternidade | Cura até 35 de vida, recebe 15 de jade ou ganha 40 de carga multiplicados pela taxa da Ultimate. O Fervor respeita a transformação em andamento. |
| Ascensão Ilimitada | Pausa e oferece até três melhorias distintas. Tenta diversificar os itens antes de repetir uma arte com outro bônus. |
| Ascensão do Destino | Sorteia uma melhoria por nível e segue em combate. Agrupa a notificação quando há vários níveis e mostra a última melhoria aplicada. |

Após a escolha, abra **Esc → Progressão de Endgame**. A troca só vale para níveis futuros. A partida mantém os modificadores e os banimentos. Se não houver nenhum bônus válido, o nível apresenta as três oferendas. Uma nova partida começa no estado convencional.

## Estado e transações

`Run` contém uma instância de `Ascension`. O campo `mode` assume um único valor entre `normal`, `available`, `standard`, `manual` e `auto`. A janela especial aparece uma vez, na passagem de normal para available. As fases de combate, baú e Assimilação Arcana continuam sob controle da jornada. Os callbacks dos painéis retomam a fila de XP. O Destino só processa os níveis quando a escolha anterior foi atendida.

O vetor `l` continua sendo a fonte dos níveis convencionais e `evolved` controla a forma. O mapa `mods` agrega contagens por índice de item e chave de bônus. O nível exibido é o nível convencional mais a soma das contagens. Um baú troca a forma preservando os modificadores. Toda leitura de tabela convencional usa o nível original. Somente o nível de apresentação pode superar o tamanho das tabelas.

A fila permite gastar uma vez cada nível. Atualizar substitui o máximo de cartões possível por alternativas distintas. Pular consome um uso, cura 10% da vida máxima e adiciona 25% do requisito atual de XP, sem conceder uma melhoria pelo mesmo nível. Banir confirma e troca a carta, excluindo somente o par item e categoria em ambas as modalidades de ascensão. Sem substituto a carga não é consumida. Os banimentos anteriores continuam em conjunto separado.

## Sorteio e crescimento

Cada par elegível recebe peso 10 para comum, 4 para incomum ou 1 para raro. Sua chance em um sorteio é seu peso dividido pela soma dos pesos elegíveis naquele sorteio. O primeiro cartão manual e a opção automática seguem a mesma distribuição. As outras cartas removem os pares já usados e priorizam itens diferentes. A raridade não é uma porcentagem fixa.

A potência de uma arte com cinco aquisições vale 1,25 vez a potência da tabela daquela forma. As aquisições na mesma categoria se somam. A frequência local divide o intervalo por `1 + 0,03 × aquisições`. Os bônus de equipamentos entram uma vez, após o recálculo da ficha. O canal do Sopro mantém o intervalo de 0,15 s entre pulsos e uma folga de 0,34 s entre canais. Nenhuma melhoria de frequência duplica pulsos.

| Categoria da arte | Por aquisição | Máximo de aquisições | Peso |
| --- | ---: | ---: | ---: |
| Potência | +5% | Sem teto de jogo | 10 |
| Expansão | +3% em raio ou ângulo | 15 | 10 |
| Frequência | +3% | 20 | 10 |
| Persistência | +5% | 10 | 10 |
| Velocidade | +5% | 6 | 10 |
| Alcance | +4% | 10 | 10 |
| Multiplicidade | +1 manifestação integral | 3 | 1 |
| Perfuração | +1 alvo | 5 | 4 |
| Ricochete | +1 salto | 5 | 4 |
| Repulsão | +5% | 6 | 4 |

## Compatibilidade das 22 artes

Potência está em todas as linhas. A tabela mostra as demais opções. As evoluções herdam os bônus. Os nomes completos das evoluções estão no Grimório.

| Personagem | Arte | Outras categorias |
| --- | --- | --- |
| Hinako | Ofuda de Purificação | Frequência, velocidade, multiplicidade, perfuração |
| Hinako | Kitsunebi | Expansão, velocidade orbital, multiplicidade |
| Hinako | Barreira de Inari | Expansão, frequência, persistência do campo evoluído |
| Hinako | Dança das Sakuras | Expansão da pétala, frequência, velocidade, multiplicidade, perfuração |
| Hinako | Sino do Exorcismo | Expansão, frequência |
| Hinako | Julgamento Carmesim | Expansão, frequência, persistência do campo evoluído |
| Okami | Spirit Flame | Frequência, velocidade, multiplicidade, perfuração, expansão |
| Okami | Spirit Wind | Expansão, frequência, repulsão |
| Okami | Spirit Flash | Expansão, alcance, frequência |
| Okami | Spirit Blast | Expansão, persistência enquanto o tempo ativo puder aumentar |
| Okami | Spirit Meteor | Expansão, frequência, velocidade de queda, multiplicidade |
| Okami | Spirit Blow | Expansão, frequência, repulsão |
| Vaelan | Lança de Fogo | Frequência, velocidade, multiplicidade, perfuração, persistência, expansão |
| Vaelan | Coluna de Pedra | Expansão, frequência, repulsão |
| Vaelan | Rajada Congelante | Expansão, frequência |
| Vaelan | Terreno Vulcânico | Expansão, frequência, persistência enquanto houver intervalo livre |
| Vaelan | Suturas Caligromânticas | Expansão, frequência, persistência |
| Vaelan | Rasura Arcana | Expansão, frequência, alcance |
| Mo Feng | Corte do Errante | Ângulo, alcance, frequência, cortes adicionais |
| Mo Feng | Mísseis Arcanos | Velocidade, quantidade, frequência |
| Mo Feng | Sopro Dracônico | Ângulo, duração, alcance, frequência quando o intervalo permitir |
| Mo Feng | Dardos do Vazio | Velocidade, quantidade, frequência, ricochetes |

Okami conserva o estágio cromático do nível convencional. O ataque de Vaelan gera um único sorteio de repetição por conjuração e aplica a contagem ampliada às duas sequências. Há uma única zona de lava renovável. As cinco assimilações, os limites de congelamento e a regra de dano da repetição permanecem intactos. O Corte e a Ultimate de Mo Feng convivem com a Multiplicidade do Santuário.

## Equipamentos

Cada coluna de bônus é uma opção separada. A quantidade entre parênteses indica o limite técnico daquela opção. A chance crítica, a recarga e a frequência respeitam também o estado efetivo do personagem.

| Equipamento | Incrementos de ascensão |
| --- | --- |
| Magatama Espiritual | +4 pontos percentuais de dano global, sem teto |
| Rosário Sagrado | +3% de frequência global (10) |
| Leque de Sakura | +3 pontos de área (12) |
| Sino de Prata | +5 pontos de duração (8) |
| Manto da Miko | +1 de armadura (6) |
| Sandálias do Vento | +3% de movimento (8) |
| Pérola Espiritual | +5 pontos de XP (20) |
| Amuleto de Inari | +2 pontos de chance crítica (25) |
| Bainha do Exílio | +2% de frequência global (12) |
| Contas do Peregrino | +3 pontos de velocidade de projéteis (6) ou +2% de magnetismo (20) |
| Escama Ancestral | +2 pontos de dano global, sem teto, ou +5 pontos de duração (8) |
| Memórias de Fengzhao | +2 pontos de XP (20) ou +2 pontos de carga (10) |

## Limites, interface e persistência

- O intervalo global preserva o piso de 28% da base. A frequência adicional local respeita 90 ms, e o Corte testa o espaço de 1/30 s por golpe ao admitir frequência ou quantidade. Os limites de ricochete, velocidade, duração e alcance são locais. Nenhum caminho concede retornos extras ou muda a duração da invulnerabilidade.
- As entidades continuam sob os limites dos respectivos sistemas. Okami limita a fila de ataques a 96. Vaelan permite até 96 lanças ativas e 96 ações pendentes. Mo Feng mantém até 192 projéteis e 90 efeitos. A armadura mantém o dano mínimo. O nível de item não tem teto definido.
- HUD e combate usam a mesma ficha de arte. A consulta por Tab mostra histórico agregado, contagens e build. Os avisos automáticos podem ser desligados em Configurações. A interface respeita a configuração de flashes e a preferência de movimento reduzido.
- O perfil 7 importa as versões 1 a 6. Preserva compras, desbloqueios, conquistas antigas e prêmios pendentes. Acumula total, melhor jornada e maior nível de item em partidas concluídas. Por categoria, registra jornadas com ascensão, máximo e se a melhor pontuação usou ascensão. O marcador ∞ acompanha a pontuação correspondente. Não há salvamento de partida em andamento. A escolha, a fila e os bônus desaparecem ao reiniciar.
- Os três ícones saem de `references/ascension.png`. Use `npm run art:ascension` para recriar os PNGs transparentes de 256 × 256.

## Extensão e testes

Acrescente categorias em `src/systems/ascension.js`, vinculando a arte ao ID do elenco ou o equipamento ao índice correto. Implemente o efeito real e a medição da prévia em `src/ui/telemetry.js`. Rode `npm test`, `npm run test:ascension`, `npm run compare:ascension` e os ensaios de regressão. O painel F2 em `?laboratorio=1` permite completar a build, abrir caminhos, alternar, conceder lotes, banir, forçar bônus, evoluir e consultar limites. O laboratório não grava progresso. Veja o [relatório](TEST_REPORT.md).
