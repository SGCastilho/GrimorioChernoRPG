# Balanceamento · Cherno Survivals 0.8.1

**Decisão de 17/12/2026.** Manter XP, atributos, preços, inimigos e sorteio. A visibilidade da ameaça e a leitura das escolhas são as mudanças desta entrega. O ensaio demonstra que há caminhos de vitória em Exorcista sem bônus com as cinco fichas nos dois ritmos. A dificuldade percebida ainda precisa de partidas humanas.

## Jornadas automatizadas

`npm run balance:clarity` executa ciclos de simulação a 60 passos por segundo, sem imortalidade. O agente coleta baús, busca fragmentos, evita cercos e projéteis, prioriza a habilidade inicial e receitas e seleciona Ascensão automática. O teste usa os níveis reais das bênçãos. O perfil intermediário tem um nível nos índices 0, 1, 2, 8 e 9 do catálogo. O completo usa todos os máximos. O teste sem bênçãos modela também o combate do Competitivo. A categoria e a exclusão das compras são testadas à parte no navegador.

Cada linha abaixo reúne cinco fichas em Normal e Turbo com a semente 403. Exorcista inclui também a 81. São vitórias por partidas, com 180 desfechos e nenhum limite de tempo atingido.

| Dificuldade | Sem bênçãos | Intermediário | Completo |
| --- | ---: | ---: | ---: |
| Aprendiz | 10/10 | 10/10 | 10/10 |
| Exorcista | 17/20 | 20/20 | 20/20 |
| Caçador de Yokai | 7/10 | 8/10 | 10/10 |
| Pesadelo | 0/10 | 3/10 | 8/10 |
| Lua de Sangue | 0/10 | 0/10 | 7/10 |

Em Exorcista sem bênçãos, Normal teve 8/10 vitórias e Turbo 9/10. As três derrotas foram de Mo Feng. O ensaio complementar `node --import tsx tests/clarity-runs.mjs --mo` amplia o Normal dele para oito sementes, incluindo as duas originais. Foram cinco vitórias e três derrotas entre 19 min 09 s e 19 min 32 s. As causas foram uma pancada em área, contato e um projétil. Priorizar a leitura do fim dessa jornada nos próximos testes humanos.

O percurso circular anterior falhou nas dez tentativas sem bênçãos. Com coleta e desvio, os vinte casos comparáveis da 0.8.0 reproduziram na 0.8.1 o resultado, o tempo em segundos inteiros, o nível, o dano, as eliminações, as evoluções e a Ascensão. Rota e escolhas influenciam o resultado. As amostras pequenas e as decisões programadas não estimam taxa de vitória da comunidade nem demonstram que a alteração visual torna a partida mais fácil.

Os resultados de Pesadelo e Lua de Sangue merecem acompanhamento em testes com jogadores. As filas atingiram no máximo três escolhas pendentes e a lista de inimigos, 521 entradas incluindo chefes.

---

## Histórico · Balanceamento · Cherno Survivals 0.8.0

Não há alteração intencional de vida, resistência, dano, recompensas, progressão ou dificuldade dos inimigos. O limite de efeitos afeta a apresentação. A dispersão ocupa uma cópia visual e não prolonga a colisão. A categoria Livre mantém a loja. Competitivo suprime as bênçãos da conta, inclusive a ressurreição comprada, até o fim da jornada.

A temporada `sankei-1` calcula a pontuação no servidor e usa a mesma expressão para a prévia local.

```text
piso((2 × duração_em_ms + dano_efetivo) / 1000)
+ eliminações + 25 × elites + 500 × chefes + 50000 × vitória
```

Vitória vale 1 ou 0. O arredondamento ocorre depois da soma das parcelas de tempo e dano. Os filtros permitem comparar jornadas do mesmo modo e dificuldade. Consulte [validação, desempate e revisão](RANKING_SECURITY.md) e [medições](TEST_REPORT.md).

---

## Histórico · Balanceamento · Cherno Survivals 0.7.0

Veja [valores por forma e conversões](CRIMSON_AWAKENING.md#atributos-e-talentos). A janela de 15 s exige uma escolha do jogador. A cura única é de 15% da vida máxima. A resistência combinada fica em até 65%. Os modificadores de frequência aceleram a recarga. O impulso de Duas Consciências dura 3 s. Permanecem as cinco dificuldades, o Turbo e a economia de jade.

## Calibração durante o desenvolvimento

Em `games-src/sankei` execute `node --import tsx tests/journeys.mjs --storm --ascend --survival` e repita com `--bare`. Uma semente (403), movimento circular, dano recebido ativo, Ascensão automática e Ultimate assim que disponível. V indica vitória, D indica derrota. Os números são segundos de jornada, incluindo o combate final.

| Dificuldade | Loja completa · Normal | Loja completa · Turbo | Sem bênçãos · Normal | Sem bênçãos · Turbo |
| --- | ---: | ---: | ---: | ---: |
| Aprendiz | V 1.208 | V 608 | V 1.209 | V 638 |
| Exorcista | V 1.214 | V 612 | D 207 | D 148 |
| Caçador de Yokai | V 1.230 | V 610 | D 100 | D 91 |
| Pesadelo | D 1.041 | V 637 | D 74 | D 39 |
| Lua de Sangue | D 733 | D 474 | D 46 | D 19 |

A rotina venceu 7 de 10 com a loja completa e 2 de 10 sem bênçãos. Em Exorcista Normal com todas as bênçãos foram 35 ativações, 524 s com Akane, 9.077 abates durante essa forma e 16 ascensões. O desempenho em Lua de Sangue merece teste com jogadores que escolham quando ativar a transformação. Estes resultados descrevem uma estratégia automatizada durante o ajuste, sem estimar a probabilidade de vitória do público.

---

### Dano efetivo na partida de Exorcista Normal com a loja completa

| Habilidade compartilhada | Kimi | Akane |
| --- | ---: | ---: |
| Relâmpago / Corte | 162.128 | 89.355 |
| Corrente / Investida | 208.040 | 17.364 |
| Pilar / Ruptura | 1.050.347 | 1.494.104 |
| Órbita / Dança | 61.723 | 52.413 |
| Guardião / Guarda | 17.448 | 1.746 |
| Tempestade / Flagelo | 3.582.351 | 3.439.589 |
| Transição | 0 | 11.533 |

O tempo em Akane correspondeu a cerca de 43% da jornada. A razão entre tempo fora de Akane e número de ativações foi de 19,7 s. Essa estimativa inclui a transição e o fim da partida. Os totais dependem do momento de aquisição, das evoluções e das ascensões. A sexta habilidade concentrou o dano nas duas formas. A tabela não mede o dano absorvido pela defesa.

## Histórico · Balanceamento · 0.6.0

A curva de XP, os inimigos, as dificuldades e a duração dos modos permanecem iguais. Para evitar que a quantidade de entidades cresça indefinidamente, a potência da arte continua disponível a +5% por aquisição e a multiplicidade local concede até três manifestações adicionais. Os pesos relativos por par são 10, 4 e 1. Consulte a [tabela de incrementos, limites e exceções](ASCENSION_SYSTEM.md).

## Calibração inicial

Oito simulações com `npm run compare:ascension`, uma por personagem e modo, em Exorcista, com bênçãos no máximo, semente 403 e progressão automática. A indicação de tempo corresponde à simulação, em segundos. As oito terminaram em vitória.

| Personagem | Modo | Desbloqueio em s | Nível do jogador | Fim em s | Ascensões | Maior nível de arte |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Hinako | Normal | 916 | 62 | 1209 | 16 | 11 |
| Hinako | Turbo | 487 | 64 | 604 | 11 | 12 |
| Okami | Normal | 838 | 58 | 1212 | 21 | 13 |
| Okami | Turbo | 465 | 64 | 608 | 15 | 12 |
| Vaelan | Normal | 956 | 65 | 1225 | 14 | 12 |
| Vaelan | Turbo | 469 | 65 | 611 | 15 | 12 |
| Mo Feng | Normal | 727 | 57 | 1249 | 26 | 14 |
| Mo Feng | Turbo | 321 | 51 | 674 | 30 | 15 |

A amostra precede os últimos ajustes de interface e raio das pétalas. As conquistas pedem desbloqueio, níveis de arte 10, 12 e 15, 25 ascensões automáticas e 30 totais em uma jornada. A proposta inicial de níveis 25, 50 e 100 e de 100 ascensões ultrapassava em muito os valores observados. Os dois marcos de quantidade foram alcançados apenas por Mo Feng nessa amostra. Validar novamente com outras sementes, escolhas manuais e perfis intermediários. Cada prêmio segue valendo 20 de jade.

---

## Histórico · Balanceamento · 0.5.0

Mo Feng começa com 110 de vida, 105% de dano, velocidade 185, intervalo de 95%, área e duração de 100%, projéteis a 125%, armadura 1, regeneração e sorte zero, XP de 100%. Preservam-se os valores globais de inimigos, os preços, a economia, as repetições de Vaelan e a curva de experiência.

| Arte | Nível 1 | Nível 8 | Evolução sem Multiplicidade |
| --- | --- | --- | --- |
| Corte | 28 a cada 0,95 s, 100° | 2 × 74 a cada 0,77 s, 144° | 3 × 94 e lâmina de vento |
| Mísseis | 3 × 12 a cada 2 s | 6 × 31 a cada 1,55 s | 8 × 38, explosão de 46% |
| Sopro | 9 a cada 0,15 s por 1,5 s, recarga 6 s | 29 por pulso por 2,25 s, recarga 5 s | 35 por pulso por 3 s, alcance 427 |
| Dardos | 22 a cada 2,8 s, 3 ricochetes | 2 × 56 a cada 2,15 s, 6 ricochetes | 4 × 70, 9 ricochetes e descarga de 78% |

Valores nominais antes dos modificadores. Cada ponto de Multiplicidade soma um corte, míssil ou dardo de potência integral. O Sopro é um único fluxo, sem pulsos adicionais. O próximo canal respeita a duração mais 0,34 s. Disciplina beneficia a conjuração inteira uma vez. A Bainha e a Ultimate somam frequência antes da divisão do intervalo, limitado a 28% do original.

Com a loja completa, a rota comum obteve três evoluções no Normal e duas no Turbo. Ao priorizar os quatro itens exclusivos, as quatro evoluções já estavam ativas na segunda onda de chefe nos dois modos. Esta amostra indica que reservar espaços para as receitas importa. Acompanhar o desempenho em partidas humanas antes de reajustar os números. Ver [resultados](TEST_REPORT.md).

---

## Histórico · Balanceamento · 0.4.0

Os cinco conjuntos de atributos e os padrões de ataque dos inimigos permanecem iguais. A progressão permanente oferece 104 compras por 8.025 de jade. O reembolso devolve o custo de cada nível.

| Grupo de preço | Bênçãos e bônus por nível | Jade por nível |
|---|---|---|
| Básicas | Regeneração +0,1 de vida/s, Barreira Espiritual +5 de escudo, Atualizar, Pular e Banir +1 uso cada | 15, 30, 45, 60, 75 |
| Intermediárias anteriores | Vitalidade +8, Força espiritual +5%, Proteção +1, Passos leves +4%, Sabedoria +5%, Fortuna +2 pontos de chance crítica, Atração +12, Disciplina −3% | 30, 55, 80, 105, 130 |
| Intermediárias novas | Expansão Espiritual +5% de área, Persistência +5% de duração, Precisão +5 pontos de dano crítico, Impulso Arcano +5% de velocidade de projéteis, Canalização +5% de carga, Prosperidade +10% de jade, Sorte Divina +5% de sorte | 30, 55, 80, 105, 130 |
| Especiais | Ressurreição +1 retorno e Multiplicidade +1 projétil por ativação compatível | 150, 300 |

O escudo absorve o dano após armadura e resistências. Cada retorno restaura 50% da vida máxima, remove a teia, repele inimigos e concede 3 s de proteção. Regeneração chega a 1,5 de vida/s com a passiva. A carga de Canalização multiplica a do Vínculo uma vez e respeita o limite de 100.

Multiplicidade afeta talismãs, chamas orbitais, pétalas, chamas diretas, meteoros e lanças. Cada unidade extra conserva a potência e as propriedades da habilidade. Com dois níveis, as evoluções chegam a 11 orbitais ou a seis lanças. A repetição dessas seis lanças vale outros seis impactos a 50%.

## Tempo e jade

| Marco | Normal | Turbo |
|---|---|---|
| Chefes | 5, 10 e 20 min | 2min30, 5 e 10 min |
| Calendário | 1× | 2× |
| XP e carga por inimigo comum | 1× | 2× |
| Jade recorrente | 100% | 50% |
| Prêmio de uma conquista | 20 | 20 |

A velocidade de movimento, as recargas, o tempo de aviso, os recordes e as conquistas de sobrevivência seguem o combate ativo. Elites e chefes antecipados conservam seus valores de XP e carga. A cadência normal de surgimento da horda usa o tempo de combate dentro da fase atual.

A base inclui coletas, tempo equivalente dividido por 12, abates ponderados pelo fluxo, 4 por elite e 25 por chefe. No Turbo, os abates comuns contam em dobro nessa parcela. Na derrota, o percentual da base sobe linearmente de zero a 75% no primeiro minuto de progresso e a 100% no segundo. A base inteira recebe o fator da dificuldade. Somam-se 150 pela vitória. Aplicam-se Prosperidade e o fator do modo, arredondando para baixo antes de somar os prêmios únicos. Abandonar e reiniciar rendem zero jade.

## Vaelan sem bênçãos

120 de vida, 2 de armadura, velocidade 155, alcance de coleta 105, crítico 5%, dano +15%, área +20%, duração +15% e experiência +10%. Sem bônus inicial de sorte, regeneração ou velocidade de projétil. A cada cinco níveis entram +3 pontos percentuais de dano e +2 de área até dez vezes. Os bônus gerais de dano e área são somados. A recarga efetiva tem piso de 28% da original.

## Magias

Dano nominal por impacto ou pulso antes de atributos, crítico e defesa. A recarga da tabela vale até o nível 5. No nível 6 cai 20%. Obtenha o nível 8, a passiva indicada e um baú para evoluir.

| Magia | Dano 1 → 8 | Recarga | Passiva | Evolução |
|---|---:|---:|---|---|
| Lança de Fogo | 35 → 97 | 1,8 s | Magatama Espiritual | Lanças do Inferno |
| Coluna de Pedra | 65 → 160 | 4,5 s | Leque de Sakura | Ascensão dos Titãs |
| Rajada Congelante | 28 → 86 | 3,5 s | Sino de Prata | Zero Absoluto |
| Terreno Vulcânico | 12 → 29 | 12 s | Manto da Miko | Domínio da Caldeira |
| Suturas Caligromânticas | 20 → 51 | 8 s | Rosário Sagrado | Mandamento do Selamento |
| Rasura Arcana | 80 → 188 | 7 s | Amuleto de Inari | Rasura da Existência |

- **Fogo** atinge 2 a 7 alvos por lança e queima por 3 s, com 6 a 18 de dano por segundo. A evolução dispara quatro lanças, perfura até 13 alvos por lança e deixa rastros de 16% do impacto a cada 0,5 s.
- **Terra** repele 42 ou 74 unidades. A evolução cria cinco impactos separados por 0,18 s.
- **Gelo** aplica 25% a 40% de lentidão por 2,5 s, limitada a 58% após conhecimentos. A cada 3 cargas em 5 s congela por 1,15 s. Elites recebem 65% da lentidão e congelam por 0,4 s após 6 cargas. Chefes recebem 35% da lentidão e resistem ao congelamento. A tempestade evoluída pulsa por 54% a cada 0,65 s durante 2,45 s.
- **Lava** dura 6 a 8 s e pulsa a cada segundo. Dano, redução de dano recebido e frequência começam em +15%, 10% e +10%. Evoluídos chegam a +30%, 15% e +20%, com uma erupção de 160% por pulso quando houver alvo.
- **Suturas** duram 4 a 5 s e pulsam a cada segundo. Vulnerabilidade de 10% a 15% por 1,15 s. Imobilização de 0,55 a 0,8 s com intervalo por alvo. Elites recebem 35% da duração e chefes resistem. Três selos evoluídos ligam-se por fios que retardam 22%, ou 8% em chefes.
- **Rasura** alcança 485 a 635 unidades. A evolução escreve três traços. Abaixo de 25% de vida causa +65% contra comuns e +25% contra elites. Chefes recebem o dano normal.

## Conhecimentos e Ultimate

Portadores especiais de tipo ≥ 2 concedem 1 essência com intervalo global de 30 s de progressão. Elites concedem 3, chefes intermediários 6 e o final 10. Veja [marcos e seis bônus](GAME_DESIGN.md). Ressonância (+15% por 3 s), vulnerabilidade de selo e o bônus específico da escola somam-se entre si. Cada inimigo ressonante conta uma vez nas estatísticas.

A barra enche em 100. A carga de eliminações e Fervor recebe até +25% pelo Vínculo. A Ultimate inicia com 0,75 s de proteção e 0,6 s de escrita. Uma ruptura de 300 de dano base em raio 315 aplica repulsão 125 antes das resistências. A forma dura 15 s, concede +30 pontos de dano percentual e +35 de área, e multiplica a recarga por 0,8. Cada feitiço primário tem 35% de chance de repetir a sequência completa a 50% do dano.

## Poção universal

A chance por elite é `0,03 × (1 + sorte) × min(1,2, cura) / max(1, elites / 1,2)`. Sem sorte, na ordem das cinco dificuldades, vale 3,6%, 3%, 1,9125%, 1,1143% e 0,6429%. O ajuste reduz a incidência em ondas com mais elites. A cura é sempre 50% da vida máxima e a proteção usa o maior valor entre o tempo restante e 2 s.

Os valores por nível estão em [vaelan.js](../src/data/vaelan.js). As simulações e suas limitações estão no [relatório](TEST_REPORT.md).
