# The Crimson Awakening · duas formas de combate

## Identidade

**Cherno Survivals** é o título do jogo. **Sankei — Blood Moon** é a primeira ambientação. A URL `/games/sankei/index.html`, o pacote, a pasta e a chave `sankei-blood-moon` preservam a integração existente. A capa é um arquivo sem letras. A assinatura em Cinzel, o emblema e o subtítulo são componentes HTML independentes. A presença distante da raposa na capa preserva o segredo da seleção.

Kimi, O Relâmpago Azul, ocupa a quinta vaga. Aoi Hikari é a referência de identidade. A segunda consciência, Akane, A Tempestade Carmesim, só assume o controle durante a Ultimate. Os elementos do clã Arashi, do santuário, de Ren e de Daichi são adaptações de jogo. A pulseira representa uma lembrança. As ilustrações e as regras de combate não estabelecem acontecimentos da campanha.

## Estado compartilhado e manifestações

`Run.hero` guarda a identidade de cadastro. `Run.aspect` expõe a ficha de apresentação ativa, sem criar uma segunda jornada. Cada registro de manifestação usa o mesmo índice e a mesma receita. Os vetores `l` e `evolved`, o mapa de ascensões, o inventário, os usos das ações e a reserva de ressurreições pertencem à jornada. `manifest` em `src/data/storm.ts` define o comportamento por índice, nível, evolução e forma. `profile` aplica bônus locais e a ficha global entra uma vez no cálculo da conjuração. A HUD usa os mesmos valores.

O botão da seleção troca somente a prévia. A partida sempre começa com Kimi e Relâmpago Azul. Para acrescentar outra forma, mantenha a identidade de cadastro, defina as duas fichas de arte e a tabela de conversão, forneça os recursos gráficos e implemente a política de eventos em trânsito. Não derive receitas da posição de imagens ou do texto traduzido.

| Kimi | Akane | Passiva | Evolução | Efeito evoluído |
| --- | --- | --- | --- | --- |
| Relâmpago Azul | Corte Carmesim | Gema do Ápice | Raijin-Ken · Lâminas da Tempestade | Leque perfurante com dano secundário ou combo com corte final de alcance e potência ampliados |
| Corrente Galvânica | Investida Carmesim | Rosário Sagrado | Tempestade Encadeada | Saltos com dano em área ou projeções com cortes locais |
| Pilar do Trovão | Ruptura da Tempestade | Memórias de Arashi | Julgamento de Raijin | Pilares em série ou erupções com lâminas |
| Órbita de Condução | Dança das Lâminas | Leque de Sakura | Círculo da Tempestade | Orbes ligados por eletricidade ou giro acelerado |
| Guardião da Tempestade | Guarda da Vingança | Legado de Ren | Legado de Arashi | Descargas periódicas ou retaliação dupla |
| Tempestade do Ápice | Flagelo Carmesim | Pulseira de Daichi | Soberania do Trovão | Mais quedas por segundo ou finalização circular |

### Transição

A barra cheia aceita Espaço uma única vez. A concentração começa em azul, recebe a silhueta carmesim e conclui a troca após 0,72 s de simulação. A chegada dura 0,39 s e permite movimentação. O recorte das ilustrações acompanha a opção de flashes. Na entrada, cura 15% da vida máxima até o limite, aplica proteção de 0,75 s e libera um único impacto de base 250. A descarga de retorno tem base 100. Ao fim de 15 s, a forma azul retorna sem nova cura. A carga permanece bloqueada durante a ativação e a forma vermelha.

Antes de cada troca, divide-se o tempo restante pelo intervalo anterior. Essa fração multiplica o novo intervalo após recalcular a ficha. O retorno conserva os níveis, os equipamentos, os gastos, a vida e as evoluções.

- **Disparos e saltos** já emitidos terminam com os dados de origem. Cada corrente visita uma vez cada alvo. A projeção deixa o jogador no mesmo ponto.
- **Pilar e ruptura** mantêm quedas já marcadas. A preparação de novos golpes vinculados ao corpo é encerrada.
- **Órbita e tempestade** trocam o perfil em uso e preservam o tempo restante. O contato dos orbes respeita um intervalo por inimigo. A tempestade busca concentrações de inimigos em uma amostra espacial.
- **Barreira e guarda** usam um único registro com duração e saldo. A conversão não renova proteção. O contra-ataque exige dano elegível e intervalo de 0,8 s. Os acertos ofensivos não passam pela rotina de dano recebido.
- A transição encerra gestos da forma anterior. Os efeitos destacados acabam naturalmente. As filas de animação e de dano são independentes. Remover um efeito visual não remove um acerto.

### Atributos e talentos

Vida base 95, movimento 185, armadura 1, dano 100%, recarga base 95%, área, duração e XP de 100%. A velocidade inicial de projétil de 115% já inclui Herdeira da Tempestade.

| Talento | Kimi | Akane |
| --- | --- | --- |
| Herdeira da Tempestade | +15% de velocidade de projétil e alcance | +15% de frequência e área de corte |
| Aquela que Dorme | +5% de carga por décimo de vida ausente, até 45% | +3% de dano por décimo ausente, até 27% |
| Duas Consciências | Descarga azul e +20% de frequência por 3 s | Descarga carmesim e +20% de frequência por 3 s |

A Ultimate acrescenta 40% de dano, 35% de frequência, 20% de movimento e 25 pontos de resistência. A frequência soma 35, 15 e 20 pontos durante os três primeiros segundos. A resistência conjunta tem teto de 65% antes da armadura. A redução por armadura mantém o mínimo de um ponto antes da absorção. A Multiplicidade concede uma unidade integral por aquisição, inclusive projeções, pilares, orbes, retaliações e golpes periódicos. A absorção e a resistência não são multiplicadas.

### Ascensão e conversão

Todas as artes oferecem Potência. As demais regras consideram o efeito na forma ativa. As categorias permanecem por índice. O teto de três manifestações adicionais por Ascensão é independente das bênçãos.

| Índice | Categorias adicionais | Conversão |
| --- | --- | --- |
| 0 | Área, alcance, velocidade, frequência e multiplicidade | Raio do projétil ou alcance do corte. Velocidade acelera o voo ou reduz a preparação local do corte |
| 1 | Encadeamento, alcance, frequência e multiplicidade | +1 alvo ou investida, até quatro acréscimos |
| 2 | Área, frequência e multiplicidade | Raio do impacto, cadência e novas quedas ou rupturas |
| 3 | Área, duração e multiplicidade | Distância orbital ou raio do giro e novas unidades |
| 4 | Área, duração, frequência e multiplicidade | Descarga ou contra-ataque adicional sem escudo extra |
| 5 | Área, duração, frequência e multiplicidade | Quedas ou cortes por pulso |

| Equipamento | Por nível convencional, até 5 | Por ascensão |
| --- | --- | --- |
| Gema do Ápice | +6% de dano das duas formas | +3 pontos de dano |
| Legado de Ren | +1 de armadura e +3% de duração | +1 de armadura até 4 vezes ou +5 pontos de duração até 8 vezes |
| Memórias de Arashi | +5% de XP e +4% de carga | +3 pontos de XP até 18 vezes ou +2 pontos de carga até 10 vezes |
| Pulseira de Daichi | +4% de vida e +2 pontos de resistência | +2 de vida até 12 vezes |

### Estatísticas

O acerto mede o dano após proteção, crítico e vida restante do alvo. A mesma amostra alimenta o índice compartilhado e uma das duas faixas de sete entradas, incluindo o especial. O total usa apenas a soma compartilhada. A autoria dos projéteis é da forma de origem. Abates durante Akane usam a forma no instante da eliminação. O perfil 8 lê versões 1 a 7, mantém a reserva de prêmios e acrescenta descobertas, dano, evoluções, número de ativações, segundos e abates. As oito conquistas ocupam os índices 49 a 56. Não existe persistência de jornadas em andamento.

## Combinações e controles

`synergy` em `src/ui/collection.js` percorre as receitas do personagem. O mini-ícone mostra o outro item. O desenho fraco representa par ausente, o ponto indica aquisição, a estrela identifica evolução disponível no baú, o visto indica conclusão e a cruz indica bloqueio. Uma passiva pode gerar mais de um par. A lista de habilidades mantém a proteção do personagem secreto.

O baú concede sua recompensa na abertura. Clique, 1, Enter ou Espaço encerram a apresentação e chamam a fila. Não há segundo pagamento ao pular a animação. Em `revive`, o passo da simulação é bloqueado sem limite de tempo. O personagem permanece com zero de vida e a contagem de retornos permanece intacta até a confirmação. Espaço ou **Ressurgir** consomem uma carga, restauram metade da vida máxima, limpam a lentidão e concedem 3 s de proteção. O estado anterior e as escolhas pendentes são retomados. Repetição automática de teclas e Escape não atravessam essas telas.

`numberBR` mantém o agrupamento brasileiro inclusive a partir de 1.000. Somente a apresentação recebe texto. Os números de dano, as comparações de recordes e os dados de salvamento continuam numéricos.

## Laboratório

Com `?laboratorio=1` abra F2. Os controles incluem a troca de personagem, duração de Akane, retorno, carga, arte individual, evolução, aquisição dos quatro itens, dano alto, ressurreição, baú, indicadores de DPS e painel de Ascensão. A [galeria local](../gallery.html) no Vite compara o elenco e reproduz manifestações com velocidade ajustável, quadro, repetição, colisões de referência e eventos de impacto. A simulação usa o código real de combate. A galeria pode revelar a personagem secreta e fica fora da distribuição.
