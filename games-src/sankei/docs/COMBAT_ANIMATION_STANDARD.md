# Padrão permanente de combate

## Contato e eliminação · 0.8.0

Vincule o ponto de contato da animação física a um evento de execução. Associe a confirmação de dano ao elemento, à intensidade, à direção e ao som de acerto da arte. A evolução precisa de efeito animado próprio e alternativa sonora. Verifique críticos, dano periódico, conjurações adicionais e impactos sobrepostos. O recuo visual termina na origem lógica. Registre deslocamentos físicos apenas pela mecânica de combate.

Todo inimigo exige um perfil de reação e [morte](ENEMY_DEATH_STANDARD.md), com orçamento e áudio. Inspecione no jogo e em `/gallery.html#impact` a máscara, a dispersão e a remoção. Confirme em velocidade normal, quadro a quadro e com flashes reduzidos. Consulte [feedback](COMBAT_IMPACT_SYSTEM.md) e [eventos sonoros](AUDIO_SYSTEM.md).

## Manifestações alternativas

Use Mo Feng como referência de antecipação, contato e recuperação. Compare a silhueta sem partículas e com efeitos ativos em `gallery.html`. Inspecione o braço, a ponta da katana e o deslocamento dos pés de Akane. Em Kimi, verifique a relação entre gesto, descarga, ramificação e impacto. Reproduza a velocidade normal, em câmera lenta e quadro a quadro. Confira o golpe enquanto a personagem caminha. Teste com todos os espaços ativos e em Turbo. Uma interrupção visual por outra ação não deve cancelar acertos já emitidos.

Toda nova habilidade deve ter animação de combate, efeitos visuais próprios, spritesheets ou camadas animadas apropriadas, impacto visual e identidade sonora. Cor, partículas, deslocamento de uma imagem estática ou círculo geométrico isolado são insuficientes. Preserve os desenhos aprovados.

Separe gesto do corpo, concentração, emissão ou área, impacto, dissipação e áudio. Documente etapas inaplicáveis e como a evolução muda a ação. Faça o evento de dano acompanhar a área e o instante do efeito. Simulação em tempo fixo, renderização independente. Limite sons, duração, rastros, entidades e consultas. Valide movimento, primeiro e último quadro, interrupções, direção invertida, mortes e reinícios.

## Mo Feng

Morte e ativação têm precedência. Depois vêm reação de dano, gesto em andamento, canalização e marcha ou repouso. A simulação mantém o deslocamento. O braço pode ceder a um corte durante o Sopro, cuja emissão continua. Uma magia simultânea não reinicia o gesto já ativo. A fila de cortes espaça as poses pelo menor valor entre 240 ms e o intervalo dividido pela quantidade. A colisão ocorre na fase central da pose.

| Arte | Apresentação e som |
| --- | --- |
| Corte | Antecipação da jian e crescente, faíscas de aço e vento. A evolução alterna inclinação e lança vento no terceiro golpe. |
| Mísseis | Mão livre, concentração, lançamento em 140 ms, voo orientado com rastro e estilhaços cristalinos. A evolução distribui disparos e explode. |
| Sopro | Concentração de 160 ms, emissão e extensão orientadas pelo cone, impacto de chama, dissipação e som sustentado. A evolução acrescenta a cabeça espectral. |
| Dardos | Foco pontual, voo retilíneo, mudança de orientação e som a cada rebote, descarga ampliada no último impacto evoluído. |
| Silêncio | Concentração, manifestação do dragão, cinco arcos para um único dano circular, ressonância grave, rugido e brilho durante a forma. |

## Auditoria da coleção anterior

A versão 0.5 conserva as artes e acrescenta acentos animados de quatro quadros nos acertos, limitados a um por 85 ms por partida para reduzir sobreposição. São quatro famílias compartilhadas. O tamanho muda na evolução. Ainda faltam impactos e gestos exclusivos em parte da coleção. As evoluções abaixo também mudam cadência, quantidade, geometria ou comportamento, sem garantir desenhos inéditos.

| Habilidade | Situação e revisão pendente |
| --- | --- |
| Hinako · Ofuda de Purificação | Talismã em voo e novo corte de impacto. Refinar o giro de papel e a mão durante a marcha. |
| Kitsunebi | Chamas em órbita e novo impacto de fogo. Diferenciar o ciclo das nove chamas. |
| Barreira de Inari | Selo ampliado e impacto cristalino. Desenhar abertura e quebra da barreira. |
| Dança das Sakuras | Pétalas em trajetórias radiais e acento de corte. Variar pétalas e sua dissipação. |
| Sino do Exorcismo | Anel programático e novo brilho. Prioridade para sino animado e frente sonora ilustrada. |
| Julgamento Carmesim | Raio com círculo de área e impacto adicional. Preparar sequência vertical própria. |
| Okami · Spirit Flame | Chamas e fogo no contato. Variar a ignição das nove chamas. |
| Spirit Wind | Leque e cortes sequenciais. Refinar os desenhos intermediários do vento. |
| Spirit Flash | Feixe e detonações. Criar gesto de apontar e dissolução exclusiva. |
| Spirit Blast | Aura pulsante e selos. Substituir as descargas auxiliares simples por planos animados. |
| Spirit Meteor | Aviso de área, queda e impacto duplo. Diferenciar a fragmentação do segundo golpe. |
| Spirit Blow | Ondas concêntricas. Prioridade para cristas ilustradas por onda. |
| Vaelan · Lança de Fogo | Lança, rastro e brasas. Ampliar quadros da ponta no impacto. |
| Coluna de Pedra | Elevação e escombros. Variar o colapso dos Titãs. |
| Rajada Congelante | Cone e gelo persistente. Refinar frente de congelamento e degelo. |
| Terreno Vulcânico | Terreno persistente e erupções. Variar a borda do Domínio. |
| Suturas Caligromânticas | Marcas e conexões. Dar aos fios uma sequência própria de tensão e ruptura. |
| Rasura Arcana | Pincelada orientada. Diferenciar a dissolução final da execução. |

Hinako privilegia a passada em movimento. Okami e Vaelan alternam gestos comuns de ataque e magia. Os acentos não substituem as futuras sequências individuais. Nenhuma regra de colisão dos três foi alterada para produzir esses efeitos.
