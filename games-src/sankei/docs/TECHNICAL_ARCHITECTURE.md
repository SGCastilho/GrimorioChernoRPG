# Arquitetura de Cherno Survivals 0.8.1

- `src/impact/clarity.ts` concentra a pressão visual e os totais por alvo. Cada `Run` possui suas filas e usa o relógio do feedback. Não há sorteio extra nem persistência. A apresentação do Phaser preserva uma camada para as bordas de perigo e outra para o preenchimento abaixo do personagem.
- A migração incremental `20261217000300_clarity.sql` atualiza a versão aceita em `sankei-1`. Verifique a janela de transição em [RANKING_SETUP.md](RANKING_SETUP.md). O formato local do perfil permanece na versão 8.

- `src/core/run.ts` emite as confirmações de combate. `src/impact/` mantém as reações transitórias. `src/scenes/field.ts` projeta deslocamentos e animações, agrupa avisos sobrepostos e conserva o estado físico dos inimigos. Veja [impactos](COMBAT_IMPACT_SYSTEM.md).
- `src/audio/catalog.js` alimenta o scanner, os eventos e o Studio. O [mixer](AUDIO_SYSTEM.md) limita vozes concorrentes e a retenção de amostras. `vite.config.ts` separa a consulta local da lista de distribuição.
- `src/hall/client.js` monta um resumo por identificador de habilidade, autentica e chama `public.survivors`. `src/hall/panel.js` cuida das consultas, do apelido e do recibo. O cliente carrega a biblioteca de autenticação sob demanda. A credencial anônima fica em armazenamento separado por host. O perfil continua no esquema 8, com valores padrão para novas preferências.
- `supabase/migrations/` instala o esquema privado e o catálogo da temporada. `tools/hall-catalog.mjs` permite comparar regras com o jogo. Os testes usam PostgreSQL local com identidades simuladas. Nenhuma dependência do banco da Wiki. Veja [instalação](RANKING_SETUP.md) e [limites de confiança](RANKING_SECURITY.md).

---

## Histórico · Arquitetura de Cherno Survivals 0.7.0

- `src/data/storm.ts` relaciona índices compartilhados às manifestações. `src/combat/storm.js` calcula a ficha, o tempo restante e os eventos. `src/effects/storm.js` desenha os efeitos. A camada visual não decide dano.
- `src/core/run.ts` conserva a jornada e a fila. Os atalhos da tela ativa em `src/main.ts` têm prioridade sobre os comandos de combate. Enquanto a janela de retorno aguarda confirmação, não avance timers por relógio de parede.
- `src/storage/save.ts` mantém o identificador e migra localmente para o esquema 8. O dano total soma as habilidades compartilhadas uma vez. Use os recortes por forma apenas para detalhar esse total.
- `src/gallery.js` usa o motor de combate no servidor de desenvolvimento. A galeria, os originais e os testes ficam fora do site estático. Veja [contratos e conversões](CRIMSON_AWAKENING.md).

---

## Histórico · Arquitetura do Sankei 0.6.0

- `src/systems/ascension.js` centraliza o catálogo, elegibilidade, pesos, limites, efeitos e agregação. `Run` resolve as escolhas na fila existente de XP. O modo de progressão e a tela ativa são independentes.
- O nível convencional indexa as tabelas. `profile` aplica modificadores locais ao resultado da forma corrente. `Ascension.adjust` recalcula os globais sobre uma ficha nova. A contagem de chaves armazenadas depende dos itens e das categorias, independentemente do número de níveis.
- `src/ui/telemetry.js` simula uma aquisição para produzir o comparativo. `src/ui/ascension.js` prepara escolhas, controles de pausa e histórico. A notificação automática é transitória e não altera a navegação.
- O perfil local 7 amplia conquistas, preferências e recordes, conservando os índices anteriores. O marcador de ascensão acompanha a pontuação vencedora de cada categoria. Nenhuma mudança em serviços remotos.
- Consulte o [contrato da Ascensão](ASCENSION_SYSTEM.md) e os [ensaios da versão](TEST_REPORT.md).

---

## Histórico · Arquitetura do Sankei 0.5.0

- O elenco mantém índices 0–2 e acrescenta `mo_feng` no 3. Em seu vetor, 0–3 são artes, 4–5 ficam vazios, 6–13 são passivas gerais, 14–16 são oferendas e 17–20 são itens exclusivos. A elegibilidade vem de `ids` e `recipes`. Não compacte os índices em saves.
- `src/data/wanderer.ts` define progressão. `src/combat/wanderer.js` mantém fila, controle do canal, reorientação, alvos atingidos por dardo, 192 projéteis e 90 efeitos no máximo. Duração de voo limitada a 5 s e descarte por distância. O canal usa instantes acumulados em segundos. `Run` conserva a simulação em passos fixos, a grade e o cálculo de dano.
- `heroPose` seleciona a pose. `src/effects/wanderer.js` orienta sprites e rastros. O campo reutiliza objetos Phaser. Em hordas de Mo Feng e Vaelan acima de 170 inimigos, reduz sombras, centelhas e números. O limite de partículas não muda as colisões. Os sons passam pelo mixer existente.
- `src/ui/telemetry.js` consulta o combate e compara níveis em cópias. `live.js` força a atualização na troca de tela ou modo e limita as demais a intervalos de 75 ms. O inventário é reconstruído quando mudam níveis, evolução ou configuração da recarga.
- Perfil local 6, leitura de 1 a 6, 43 conquistas e vetores moFound, moDamage e moEvos independentes. A migração mantém pendências válidas do perfil 5. O modo entra na chave de recorde. Nenhum serviço remoto participa do jogo.

---

## Histórico · Arquitetura do Sankei 0.4.0

`Run.time` avança com o passo fixo de combate. `Run.progress` fornece o tempo equivalente para o diretor de ondas, o crescimento, os portadores de essência e a recompensa. A interface interrompe o passo durante decisões ou pausa. O modo faz parte da jornada e independe da ferramenta de velocidade do laboratório.

`data/meta.ts` fixa a ordem, os níveis e os preços das bênçãos. `Run` copia a compra inicial e controla escudo, retornos e cargas fora do recálculo de atributos. `poolFor` compartilha elegibilidade entre escolhas e baús. O conjunto de exclusões existe apenas na jornada.

`settle` é idempotente. Uma saída confirmada registra descobertas e IDs de novas conquistas a pagar. Uma conclusão soma esses prêmios, limpa a lista e atualiza o histórico antes de persistir o perfil inteiro. O laboratório não participa. `recordKey` conserva as chaves anteriores e acrescenta `/turbo` no modo curto.


## Fonte executável

O HTML usa `src/main.ts`, `style.css` e `src/ui/script.css`. O arquivo histórico `game.js` contém uma cópia compilada anterior. A integração com Vite voltou a usar os módulos editáveis para que alterações em combate e renderização cheguem ao jogo. A seleção e o HUD da edição artística foram incorporados em `ui/collection.js` e `ui/live.js`. O jogo combina esses módulos JavaScript com as classes TypeScript e a cena Phaser existentes. O build usa base relativa. As matrizes de arte, a galeria e o painel de laboratório ficam fora da distribuição.

## Como acrescentar um personagem

1. Cadastre o personagem no fim de `entities/character.ts`. Preserve os índices usados por saves, as seis posições de ataque e as passivas compartilhadas. Defina a habilidade inicial, a lista de habilidades, as receitas, a descrição por nível, os talentos e a Ultimate. A presença de `secret` controla a disponibilidade.
2. Registre o perfil em `ui/collection.js`, o retrato, as animações, os ícones, o carregamento na cena e as variações de estado. Use a [galeria](ART_DIRECTION.md) para conferir escala e transparência.
3. Mantenha estado temporário em `Run`. Vaelan cria um `Arcana` por jornada. Seus ataques usam a grade espacial e o cálculo de dano já existente. O índice 6 em `damage` contabiliza a Ultimate. `data/vaelan.js` associa o elemento ao índice da origem. Cada inimigo registra seu último elemento e prazos de vulnerabilidade, Frio, imunidade e selamento.
4. Use `Run.next` para arbitrar decisões. O estado de jogo pausa o relógio ao abrir um painel. A coleta para imediatamente ao abrir um baú. Vitória e derrota têm precedência sobre solicitações pendentes. A escolha de conhecimento confere estado, marco e índice antes de modificar atributos.
5. Se houver novos dados permanentes, atualize `storage/save.ts` e `systems/progress.ts` e teste importação, exportação, registro e perda da partida. Apure conquistas no encerramento. Nunca altere os índices de conquistas já concedidas.

## Terrenos e conjurações

`combat/terrain.js` aceita dono, tipo, posição, raio, duração, intervalo, limite e um perfil de efeito. A posição permanece fixa sem `anchor`. Uma referência a uma entidade faz a região segui-la. `renew` atualiza uma região do mesmo dono e tipo sem antecipar o próximo pulso. Nos grupos limitados, a região mais antiga sai primeiro. `onEnter` e `onExit` são eventos de criação e remoção da região. A presença de entidades no interior é avaliada por pulso. `buffsAt` consulta o bônus de uma posição.

O consumidor fornece a função de pulso. `Arcana.pulse` consulta a grade apenas no intervalo devido. Há limites de 1 domínio, 4 selos, 3 tempestades, 30 rastros, 96 projéteis, 96 impactos pendentes e 90 marcas visuais. Selos e rastros sobrepostos respeitam intervalos por alvo. `Arcana.clear` descarta efeitos ao encerrar a partida. O relógio da partida controla as durações sem agendar temporizadores por inimigo.

`Arcana.cast` faz um único sorteio para a magia primária. A fila executa efeitos já classificados como normais ou adicionais. Um ataque adicional usa metade do dano e conserva sua origem nas estatísticas. A manifestação pertence à região primária. Queimaduras primárias e adicionais têm temporizadores independentes. `effects/arcana.js` cuida da apresentação com texturas reutilizadas, recorte da área visível e limites de partículas. `audio/music.ts` sintetiza os sons no Web Audio.

## Persistência e diagnóstico

A chave `sankei-blood-moon` pertence à origem. O leitor valida versões de 1 a 5, completa vetores antigos e mantém os recordes por personagem, cenário e dificuldade. Em falha de leitura local, tenta guardar o conteúdo em `.backup`. Importação exige validação e confirmação. O esquema 5 acrescenta 14 posições de bênçãos, seis conquistas e a lista de prêmios pendentes. O esquema 4 acrescentou descobertas, evoluções, dano, conhecimentos históricos, ressonâncias, repetições e poções. Não há retomada de uma partida em andamento. Um novo `Run` inicia sem essências ou conhecimentos.

O laboratório só é habilitado no Vite de desenvolvimento com `?laboratorio=1`. F2 mostra atributos de diagnóstico, FPS, dano por segundo e contagem de entidades, além de ações para testar poderes, portadores, conhecimentos, colisões, controles, terrenos, Ultimate e poção. `settle` ignora partidas de laboratório e aplica cada resultado legítimo uma única vez.
