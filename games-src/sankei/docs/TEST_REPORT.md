# Relatório de testes · Cherno Survivals 0.8.0

17/12/2026 · Windows, Node 22.24.0, npm 10.9.11 e Chrome local sem janela. As jornadas de teste usam perfis isolados. Sem publicação e sem conexão a banco remoto.

## Verificações executadas

| Escopo | Comandos e resultados |
| --- | --- |
| Raiz | `npm ci --no-audit --no-fund`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry` e `npm run test:wiki` passaram. |
| Jogo | `npm test` passou em 8 arquivos, 257 testes, incluindo 20 na suíte nova. Cobertura de reação, bloqueio, abate único, 520 mortes, perfis antigos, sons e pontuação. |
| SQL | `npm run test:hall` passou. Migrations instaladas em PGlite, com papéis locais e identidade simulada. Verificados acesso, apelido, sessões, repetição do envio, integridade da build, extremos, filtros, paginação, desempates e moderação. |
| Áudio | `npm run audio:validate` concluiu com 456 eventos e zero alertas. Nenhum arquivo próprio distribuído. O catálogo indica 279 eventos com síntese e 177 sem arquivo. |
| Regressões | `npm run test:e2e`, `npm run test:mo`, `npm run test:ascension` e `npm run test:storm` passaram. A localização do painel de Ascensão foi especificada para distingui-lo do segundo painel de depuração. |
| Integração | `npm run test:legends` passou. Cliente Supabase com autenticação e transporte simulados, SQL real em PGlite, filtros, inspeção de build, envio, falha de rede, Studio e combate. Repetida a parte de combate após o ajuste de sobreposição dos avisos. |
| Produção local | `npm run build` do jogo e `npm run build:static` da raiz concluíram. A última montagem gerou 676 arquivos. `node --test tests/browser/sankei.mjs` passou no site estático. Verificada a ausência do Studio e da galeria no pacote. A pasta de áudio contém apenas o manifesto nesta instalação. |

## Evidências e reprodução

Para reproduzir, em `games-src/sankei`, defina `SANKEI_SCREENSHOTS` com o diretório para capturas e `SANKEI_BROWSER_PATH` com o executável de Chrome quando necessário. Execute `npm run test:legends` com as dependências instaladas. Sem diretório explícito usa `test-results/`. `ONLY_COMBAT=1` restringe a execução ao combate e `ONLY_HALL=1` à integração do Studio e do Salão. Deixe ambas as variáveis ausentes para executar tudo. O teste usa o endereço local e substitui as variáveis de conexão apenas no processo.

Menu, Salão, configurações e Studio foram capturados em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440. Também foram registrados filtros, lista vazia, indisponibilidade, apelido, build, fim de partida, recibo, diagnóstico e galeria. O Studio usou sete WAV senoidais temporários em seis eventos, com duas variantes da espada de Akane. A suíte remove seus arquivos ao terminar. Falhas, repetições e dados inválidos são exercitados pelos testes isolados.

Os quatro WebM gravados do canvas com a saída do mixer foram reproduzidos no Chrome, com inspeção de quadros e sinal de áudio. `impactos.webm` registrou dano, recuo, elementos, crítico, dispersão e rupturas de elite, minichefe e chefe. `horda-3.webm`, `horda-2.webm` e `horda-4.webm` registraram Mo Feng, Vaelan e Kimi com a transformação de Akane. Na reprodução foram observados respectivamente 309, 135, 168 e 152 quadros apresentados, com pico de sinal de 0,17, 0,43, 0,27 e 0,32. A gravação do canvas não inclui os painéis HTML.

## Desempenho observado

Chrome sem janela, 1366 × 768, servidor Vite local, Lua de Sangue, Turbo, HUD expandido, Multiplicidade 2, 500 ascensões e Ultimate. Inimigos com vida elevada em cenário controlado. Amostra de 3,5 segundos por horda com gravação ligada. O percentil 95 indica o tempo abaixo do qual ficaram 95% dos intervalos entre quadros.

| Personagem | Inimigos | FPS médios | Quadro médio / p95 em ms | Acertos/s | Efeitos / vozes de pico | Terrenos de pico | Buffers ao fim | Heap JS em MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mo Feng | 100 | 149,4 | 6,69 / 11,4 | 4.548 | 60 / 37 | 0 | 2 | 32,1 |
| Vaelan | 300 | 154,7 | 6,46 / 9,2 | 3.920 | 60 / 26 | 38 | 0 | 47,9 |
| Kimi e Akane | 520 | 113,5 | 8,81 / 15,1 | 29.471 | 60 / 35 | 0 | 3 | 42,5 |

O contador de partículas adicionais permaneceu zerado durante o ataque sustentado. Nas eliminações simultâneas, em janelas de cerca de 410 ms, foram medidos os máximos abaixo. O recorte da câmera e a amostragem após o disparo afetam a quantidade visível.

| Eliminações | Pico de efeitos ativos | Pico de partículas | FPS médios |
| ---: | ---: | ---: | ---: |
| 100 | 160 | 100 | 186,8 |
| 300 | 289 | 120 | 149,5 |
| 520 | 121 | 61 | 151,0 |

O intervalo de navegação até a primeira partida de laboratório foi de 11,59 s. Inclui carregamento do ambiente de desenvolvimento, cliques automatizados e ativação da depuração. O heap representa memória JavaScript no fim de cada amostra. Não mede o uso total de memória nem a GPU.

## Limites

As medições são curtas e dependem desta máquina. Em especial, os efeitos de área podem encobrir silhuetas quando há muitos terrenos. Testes prolongados em hardware com GPU integrada, audição com as gravações finais, moderação operacional e homologação do serviço hospedado continuam pendentes. Os testes locais não comprovam disponibilidade, latência, entrega de tokens ou resistência a trapaças do serviço real. Consulte o [guia de configuração](RANKING_SETUP.md) e a [política de validação](RANKING_SECURITY.md).

---

## Histórico · Relatório de testes · Cherno Survivals 0.7.0

16/12/2026 · Windows, Node 22.24.0, npm 10.9.11 e Chrome local sem janela. Dados de teste separados dos perfis dos jogadores. Nenhuma publicação.

## Verificações locais

| Execução | Resultado |
| --- | --- |
| `npm test` no jogo | 237 testes aprovados em 7 arquivos. Entre eles há 38 casos em `tests/storm.test.js` |
| `npm run test:e2e` e `npm run test:mo` | Aprovados no navegador local |
| `npm run test:ascension` | Aprovado após separar a carta banida daquela usada posteriormente para verificar a HUD. O teste verifica que o banimento ocorreu |
| `npm run test:storm` | Aprovado com captura de vídeo, quatro tamanhos de tela, as duas formas, os 24 ataques e a galeria |
| Simulações | 20 jornadas de calibração nas cinco dificuldades, nos dois modos, com e sem bênçãos. [Resultados e limites](BALANCING.md) |
| Raiz do projeto | `npm ci`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry` e `npm run test:wiki` concluídos |
| Integração da Wiki | Dois casos aprovados em `tests/wiki/sankei-integration.test.mjs` |
| `npm run build:static` | Aprovado. TypeScript e Vite 7.3.1, 1.612 módulos e 670 arquivos no site local. JS principal de 1.401,48 kB e 409,70 kB gzip |
| `node --test tests/browser/sankei.mjs` | Aprovado. Arte, fontes e cenário carregaram em `/games/sankei/index.html`. O Node emitiu um aviso de tipo de módulo de `wiki/js/field-formats.js` |

Os casos novos incluem leitura de perfil 7 no esquema 8, conservação de prêmios, receitas de todo o elenco, formatação, origem do dano, transformação, recargas proporcionais, defesa, Multiplicidade, ascensões e transparência dos quadros. Para o teste de órbita, o alvo de referência foi posicionado sobre a trajetória atingível.

## Navegador e movimento

Execute `npm run test:storm` com `SANKEI_BROWSER_PATH` apontando para o Chrome local, se necessário, e `SANKEI_SCREENSHOTS` para uma pasta de evidências. Confira o menu, as duas prévias, as cartas e a janela de ressurreição em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440. Há capturas adicionais da HUD, das combinações, do baú, do Grimório, da troca de forma, da Ascensão, do resultado e de cada manifestação.

O teste manteve a decisão de ressurgir aberta por 10 s reais e comparou relógio, posições e vida dos inimigos, recargas, forma ativa, zonas, projéteis, experiência e reserva de ressurreições. A simulação permaneceu congelada. As entradas de confirmação do baú não ativaram a Ultimate.

A gravação de cerca de 41 s usa o canvas a até 24 quadros por segundo, sem áudio nem painéis HTML. Foi reproduzida no Chrome, com inspeção de quadros de movimento. A demonstração separa ataques individuais em deslocamento e ações de transformação do teste de horda. A revisão incluiu ajustes de enquadramento, redução da interferência de efeitos à frente da personagem e alinhamento da ficha.

## Desempenho e alcance

Em Turbo, Lua de Sangue, HUD expandida e forma evoluída de Akane, a última amostra local registrou 479 quadros em cerca de 4 s, média de 119,68 FPS e 8,36 ms por quadro. O registro de fim da amostra indicou 520 inimigos, 501 ascensões, 57 efeitos e 53 eventos na fila. São medidas do Chrome sem janela nessa máquina. O vídeo tem cadência própria.

A capa foi gerada a 1.672 × 941 e redimensionada para 1.920 × 1.080. Não há matriz nativa em 4K. As 24 manifestações têm sequências animadas. Elas compartilham poses e camadas de uma mesma forma. A comparação artística com Mo Feng e a percepção sonora dependem também de avaliação humana. A amostra curta não mede a estabilidade térmica ao longo de uma sessão ou o desempenho em outras GPUs.

---

## Histórico · Relatório de testes · Sankei 0.6.0

16/12/2026 · Windows, Node 22.24.0, npm 10.9.11 e Chrome local sem janela. Ensaios locais em perfis de teste. Nenhuma publicação.

## Resultados

| Execução | Resultado observado |
| --- | --- |
| `npm test` | 186 testes passaram em 6 arquivos, incluindo 31 de Ascensão. |
| `npm run test:ascension` | Caminhos, oferenda de 15 de jade, troca em pausa, banimento, seleção manual, lote automático, dica, histórico, horda, resultado e reinício passaram no Chrome. |
| `npm run test:e2e` | Fluxos gerais, loja, coleção, HUD, combate e Vaelan passaram. |
| `npm run test:mo` | Telas, quatro artes e evoluções, Ultimate, horda e escalas de 75% e 125% passaram. |
| `npm run compare:ascension` | Oito vitórias na calibração em Exorcista, quatro personagens em Normal e Turbo. [Resultados por partida](BALANCING.md). |
| `npm run build:static` na raiz | TypeScript e Vite concluídos. A distribuição contém 563 arquivos e o jogo em `/games/sankei/index.html`. |
| `node --test tests/browser/sankei.mjs` na raiz | 1/1 passou com arquivos de produção, importação de perfil antigo, fontes, seleção, Turbo, cenários, Grimório, preferências da HUD e ausência da API de laboratório. |

Na raiz também foram executados `npm ci`, `npm run validate`, `npm run test:admin` (57 testes), `npm run validate:admin` (84 verificações), `npm run test:foundry` e `npm run test:wiki` (33 testes), com sucesso. O Node emitiu o aviso `MODULE_TYPELESS_PACKAGE_JSON` sobre `wiki/js/field-formats.js` no ensaio da distribuição.

## Cobertura da Ascensão

- Cada personagem passou por esgotamento das escolhas convencionais, evolução por baú após o desbloqueio, prévias nas duas formas e lotes de 10, 25, 50, 100, 250, 500 e 1.000 melhorias em Lua de Sangue e Turbo. O teste verifica fila, recargas, dano, números finitos da ficha, totais agregados e combate.
- As dez combinações de dificuldade e modo foram testadas com Hinako para desbloqueio e aplicação automática. Esses casos usam builds montadas pelo teste. As oito simulações completas em Exorcista estão documentadas separadamente.
- As regressões incluem banimentos separados, rerrolagem parcial, pulo sem prêmio duplo, preservação das evoluções, Assimilação, repetição de Vaelan, equipamentos, recordes, perfil 6, prêmios pendentes e proteção do laboratório.

## Inspeção no navegador

A janela dos caminhos e as cartas manuais foram inspecionadas em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440. O ensaio verifica a posição dos controles e a pausa da simulação durante a escolha. Também foram capturados Eternidade, pausa, confirmação de banimento, Destino e aviso, inventário, dica, histórico, horda e resultado. A leitura do nível de três dígitos foi verificada na HUD com pelo menos 250 níveis. O histórico é acessível por rolagem em Atributos. A tela final do laboratório é identificada como teste sem registro.

## Desempenho e limites da amostra

Mo Feng em Lua de Sangue e Turbo, 520 inimigos, 757 ascensões, Ultimate ativa, multiplicidade ampliada e HUD expandida. Em aproximadamente 3 s, o navegador registrou 224 quadros, 74,43 FPS em média, 13,44 ms por quadro, pico de 28 projéteis e 90 efeitos do personagem. Uma execução anterior da mesma cena marcou 68,04 FPS. O teste verifica continuamente a presença da horda, forma, modo, dificuldade, HUD e estado de combate.

A média de uma janela curta depende da máquina e do navegador. Faltam medições prolongadas com diferentes GPUs e testes com jogadores para avaliar a frequência das novas conquistas. Não houve teste de publicação remota.

---

## Histórico · Relatório de testes · Sankei 0.5.0

16/12/2026 · Windows, Node 22.24.0, npm 10.9.11, Chrome local sem janela. Referência de código 0.4.0 em `89f374d`. Os ensaios usam perfis temporários e dados simulados.

## Resultado

- `npm test` passou nos 153 testes de cinco arquivos. Entre eles estão 16 testes específicos da atualização. Verificam a fila de cortes, talentos, aquisição, bônus de proximidade, multiplicidade, ricochetes, redirecionamento, descarte, modos, atributos, baús, conquistas, registros, perfis, ícones e dimensões das folhas. O Sopro básico acertou dez pulsos tanto a 30 quanto a 60 e 120 passos por segundo.
- `npm run art:mo` produziu 23 folhas, 84 posições de quadro e 16 ícones. Houve inspeção visual da coleção, seleção, poses, artes, evoluções, impactos, Ultimate, equipamentos, cartas e dicas. A gravação WebM do canvas mostra as habilidades em laboratório sem áudio ou painel HTML. A aprovação artística segue em aberto.
- `npm run test:e2e` e `npm run test:mo` passaram. Foram verificadas as resoluções 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440. A última carta estava cortada em 1280 e passou a caber após limitar a grade pelo espaço restante. Em 720p, com escala de 125% e fundo a 25%, o fim da coluna ficou em y=679 e a borda direita das cartas em x=1232. A escala de 75% também coube. A simulação permaneceu pausada durante a escolha.
- Na raiz foram executados com sucesso `npm ci`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry` e `npm run test:wiki`. A atualização automática da contagem de subclasses pelo teste Foundry foi descartada porque estava fora do escopo do jogo.
- `npm run build:static` reinstalou as dependências do jogo, executou TypeScript e Vite e montou 560 arquivos. `node --test tests/browser/sankei.mjs` passou com a distribuição em `/games/sankei/`. Inclui carregamento de fontes, cenário e arte, importação de perfil 3, exportação de perfil 6, Turbo, Vaelan, seleção e partida de Mo Feng, Grimório na pausa e painel, recargas e dicas desativados. O Node emitiu um aviso de tipo de módulo em `wiki/js/field-formats.js`. Sem publicação ou migração remota.

## Comparação de desempenho

Amostras de 3 s por personagem, em 1366 × 768, com 520 inimigos resistentes. O ensaio de Mo Feng usa Lua de Sangue, Turbo, quatro evoluções, Multiplicidade II, Ultimate e HUD expandida. O de Vaelan usa a horda da suíte anterior. Na medição inicial desta rodada observamos 55,2 FPS e 55,7 FPS, respectivamente. A versão final reduziu a sobreposição de efeitos secundários e números em hordas.

| Cenário final | FPS | ms/quadro | Pico observado |
| --- | ---: | ---: | --- |
| Mo Feng | 76,0 | 13,15 | 8 projéteis e 90 efeitos ativos, com limite de desenho de impactos pequenos |
| Vaelan | 86,3 | 11,59 | 15 ações pendentes, 26 terrenos no fim da amostra |

A referência histórica de 78,8 FPS da 0.4.0 é de outra execução. Essas medições curtas não estimam percentis, consumo em sessões longas nem desempenho em outros equipamentos.

## Balanceamento

`npm run balance`, `npm run balance:matrix`, `npm run compare`, `npm run compare:survival` e `npm run compare:mo` concluídos. A matriz tem 240 aberturas de até 150 s. Cada célula abaixo contém sobrevivências em dez simulações, duas rotas em cada uma das cinco dificuldades. A compra inicial consiste em um nível nas bênçãos de vida, força, proteção, regeneração e escudo.

| Personagem | Normal sem loja / inicial / completa | Turbo sem loja / inicial / completa |
| --- | --- | --- |
| Hinako | 7 / 5 / 10 | 5 / 4 / 10 |
| Okami | 3 / 5 / 10 | 2 / 3 / 8 |
| Vaelan | 3 / 4 / 10 | 2 / 2 / 8 |
| Mo Feng | 6 / 5 / 10 | 6 / 6 / 10 |

Jornadas completas em Exorcista, semente 403, movimento automatizado, dano real, todas as bênçãos e Ultimate assim que disponível. Cada linha representa uma vitória em cada modo.

| Rota | Normal · tempo / evoluções | Turbo · tempo / evoluções |
| --- | --- | --- |
| Hinako | 20:09 / 5 | 10:05 / 5 |
| Okami | 20:13 / 5 | 10:11 / 5 |
| Vaelan | 20:23 / 4 | 10:18 / 5 |
| Mo Feng | 20:47 / 3 | 11:26 / 2 |
| Mo Feng com prioridade aos itens | 20:29 / 4 | 10:36 / 4 |

A vantagem inicial de Mo Feng em algumas rotas Turbo merece acompanhamento. Nas jornadas completas simuladas, ele demorou mais para derrotar o chefe. A matriz de abertura não representa a taxa de vitórias. O roteiro `compare` de Vaelan usa invulnerabilidade para atravessar as fases e não entra na tabela. Faltam sessões humanas longas, especialmente em Lua de Sangue. Veja o [roteiro de continuidade](ROADMAP.md).

---

## Histórico · Sankei 0.4.0

16/12/2026 · Windows · Node 22.24.0 · npm 10.9.11 · Chrome em modo headless. Referência local 0.3.0, revisão `1f70874`. Nenhum teste usou dados de produção.

## Verificações funcionais

- A referência passou em 97 testes. A candidata passou em 129 testes de lógica em quatro arquivos, além de `tsc --noEmit` e do build do Vite.
- O catálogo aceitou 104 compras por 8.025 de jade e devolveu o valor integral. Os testes cobrem limites, perfis 1 a 5, cargas, banimentos, alternativas de zero a três, fila de XP, sobrevivência, repetições, cálculos de prêmio e recordes.
- Na raiz, passaram `npm ci`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry`, `npm run test:wiki` e `npm run build:static`. O build reinstalou as dependências fixadas do jogo, executou `npm run build` e montou 518 arquivos em `dist-site`.
- `node --test tests/browser/sankei.mjs` passou em `/games/sankei/`. O Chrome carregou menu, artes, fontes e cenário, exportou em esquema 5 um perfil importado do esquema 3, iniciou Hinako em Normal e Vaelan em Turbo e confirmou o laboratório indisponível na distribuição. O Node emitiu um aviso sobre o tipo de módulo do arquivo `wiki/js/field-formats.js`.

## Interface e carga

`npm run test:e2e` passou em Chrome. A suíte cobre compra e reembolso, filtros, rejeição de arquivo inválido, cancelamento, reinício, saída sem jade, controles de nível, Ressurreição, Assimilação, magias e resultado. Foram capturadas a seleção de dificuldade e as cartas em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440.

A referência 0.3.0 marcou 61,2 FPS com 520 criaturas. Na execução final da 0.4.0, Vaelan no nível 50, Lua de Sangue, Turbo, Multiplicidade II e repetição forçada manteve 520 criaturas em combate ativo durante 3 s. Média de 78,8 FPS e 12,69 ms por quadro, com pico observado de 15 impactos na fila. A memória JavaScript indicada pelo Chrome variou de 36,7 MB no início a 28,4 MB no fim. Os cenários têm configurações diferentes e a janela é curta para medir vazamentos ou concluir que houve ganho de desempenho.

Uma tentativa anterior abriu a tela de nível durante o ensaio. A medição foi descartada. A suíte agora falha se a forma expirar, a população cair abaixo de 520 ou o combate pausar durante a amostra.

## Aberturas com dano real

`npm run balance:matrix` combinou três personagens, cinco dificuldades, dois modos, três perfis e duas rotas determinísticas. A semente 21 usa movimento circular a 0,72 rad/s, a 403 usa 0,53 rad/s. A estratégia prioriza habilidades e usa a Ultimate sem gastar os controles de escolha. Médias em segundos até a derrota ou até o corte de 150 s. Jade por minuto estima o encerramento como derrota no corte e exclui conquistas. O Turbo alcança fases posteriores no mesmo tempo de combate.

| Perfil | Modo | Chegaram a 150 s | Tempo médio | Primeira escolha | Nível médio | Jade/min |
|---|---|---:|---:|---:|---:|---:|
| Sem compras | Normal | 13/30 | 100,4 | 5,6 | 10,6 | 11,65 |
| Sem compras | Turbo | 9/30 | 91,2 | 2,2 | 16,2 | 17,87 |
| 120 jade | Normal | 14/30 | 111,8 | 5,6 | 11,4 | 12,84 |
| 120 jade | Turbo | 9/30 | 94,5 | 2,2 | 16,4 | 17,78 |
| Catálogo completo | Normal | 30/30 | 150,0 | 3,6 | 16,7 | 33,63 |
| Catálogo completo | Turbo | 26/30 | 146,2 | 1,8 | 28,2 | 66,16 |

O perfil de 120 jade compra o primeiro nível de Vitalidade, Força espiritual, Proteção, Regeneração e Barreira Espiritual. A amostra aponta maior pressão inicial no Turbo. O jade por minuto nesse recorte inclui a curva de derrota mais rápida e elites antecipadas. Para comparar jornadas completas, veja os resultados abaixo.

No Normal sem compras, 14 das 15 aberturas da semente 21 reproduziram tempo, vida, nível, abates e dano da 0.3.0. Vaelan em Exorcista caiu aos 124 s em vez de atingir o corte. Repeti o protocolo da 0.3.0 nas duas versões com sementes 21 a 40 e velocidade angular fixa de 0,72. O tempo médio passou de 105,85 s para 105,90 s. Uma tentativa antiga e nenhuma nova chegou ao corte. A diferença individual merece acompanhamento em partidas humanas.

## Chefes e economia

`npm run compare` usa Vaelan sem compras com invulnerabilidade e semente 403. Os níveis medianos entre as cinco dificuldades ficaram dentro da margem de investigação de 10% em cada chefe.

| Modo | Primeiro | Segundo | Final | Cinco assimilações |
|---|---:|---:|---:|---:|
| Normal | 28 em 5 min | 45 em 10 min | 76 em 20 min | 5/5 |
| Turbo | 28 em 2min30 | 46 em 5 min | 74 em 10 min | 5/5 |

Uma jornada Turbo em Exorcista alcançou seis evoluções. Na Lua de Sangue em Normal, a luta ainda estava em andamento no corte de 1.500 s. O roteiro antigo terminou aos 1.381 s. O corte pertence ao simulador. No jogo, o combate continua até a vitória ou a derrota.

`npm run compare:survival` usa a loja completa, dano real e uma trajetória por personagem em Exorcista. As seis simulações terminaram em vitória. O valor refere-se ao jade recorrente, incluindo Prosperidade.

| Personagem | Normal | Turbo | Jade Normal | Jade Turbo |
|---|---:|---:|---:|---:|
| Hinako | 20min09 | 10min05 | 2.958 | 1.406 |
| Okami | 20min13 | 10min11 | 3.243 | 1.558 |
| Vaelan | 20min23 | 10min18 | 2.670 | 1.372 |

Os roteiros medem o comportamento do simulador. A taxa de vitória de jogadores, o tempo para completar a loja e o desempenho em diferentes GPUs exigem outras amostras.

---

# Histórico · The Forbidden Script 0.3.0

## Ambiente e resultado

Windows, Node 22.24.0, npm 10.9.11, Chrome em modo headless, Playwright e Vite. Execução local em 14/12/2026.

- `npm test` no Sankei passou em 97 casos. Foram 64 sobre a atualização, 22 de jogo e 11 de progressão e compatibilidade. A suíte percorre os oito níveis de cada magia, seis evoluções, conhecimentos, efeitos de controle, terreno, sobreposição, vitória, Ultimate, três personagens e cinco dificuldades.
- `npm run test:e2e` abriu o jogo em desenvolvimento. Foram capturados seleção, comparação, Grimório, HUD, cartas, assimilação, poção, seis ataques, seis evoluções, Ultimate, ruptura, horda e resultado. A seleção foi testada em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440. O combate foi capturado em 1366 × 768. A galeria cobre três fundos e ícones de 24, 32, 48, 64 e 128 px.
- Na raiz foram executados `npm ci`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry` e `npm run test:wiki` com sucesso.
- O primeiro `npm run build:static` compilou o jogo e encontrou EPERM ao renomear a pasta temporária. Após tratar bloqueios transitórios no Windows, o build terminou com 518 arquivos em `dist-site`. JavaScript do jogo com 381,40 kB em gzip. Os 43 arquivos de Vaelan na distribuição ocupam 3.126.889 bytes.
- `node --test tests/browser/sankei.mjs` abriu a distribuição em `/games/sankei/`, verificou imagens e fontes, iniciou jornadas de Hinako e Vaelan e conferiu que o parâmetro de laboratório permanece inativo. A interface importou um arquivo sintético de versão 3 e exportou um de versão 4 mantendo jade, música e desbloqueio. A suíte de lógica também cobre versões 1 e 2. Nenhum save pessoal foi usado.

## Desempenho

Medição via `requestAnimationFrame` em janelas de três segundos. Na Lua de Sangue, Vaelan enfrentou 520 inimigos com vida artificialmente alta, com a Ultimate, evoluções, terrenos e repetições forçadas. Na primeira medição foram 52,2 FPS. Após reduzir efeitos redundantes por inimigo, duas execuções registraram 89,6 e 97,0 FPS, com 16 e 14 terrenos ao final, respectivamente. O teste sintético desliga a emissão de sons durante a carga. Essas amostras curtas dependem do equipamento e não certificam desempenho sustentado nem ausência de vazamentos.

## Sobrevivência no início

`npm run balance` usa a semente 21, rota circular, preferência por ataques e nenhuma bênção. Os tempos em segundos têm teto de 150. A rota é idêntica para todos e não reage às ameaças.

| Dificuldade | Hinako | Okami | Vaelan |
|---|---:|---:|---:|
| Aprendiz | 150 | 150 | 150 |
| Exorcista | 150 | 119 | 150 |
| Caçador de Yokai | 150 | 95 | 48 |
| Pesadelo | 111 | 42 | 26 |
| Lua de Sangue | 59 | 14 | 22 |

Vaelan chegou ao limite com 42 de vida em Exorcista. A abertura em Caçador e Pesadelo merece avaliação com jogadores. Um único trajeto e uma semente são insuficientes para concluir que um personagem é superior.

## Combinações em horda

Simulação de lógica durante 30 s a partir de 15 min na Lua de Sangue. Início no nível 50, com passivas associadas no nível 3, 520 inimigos e invulnerabilidade. As escolhas seguintes são automáticas. Vaelan usa repetições forçadas, por isso a comparação mostra carga extrema.

| Configuração inicial | Abates | Dano quando comparado |
|---|---:|---:|
| Hinako, seis evoluções | 2.004 | 4.016.782 |
| Okami, seis evoluções | 2.072 | 4.152.845 |
| Vaelan, seis evoluções e cinco Ígneos | 2.048 | 4.183.999 |
| Vaelan, seis evoluções e cinco tipos distintos | 2.035 | 4.071.258 |
| Fogo e lava | 823 | — |
| Gelo e selos | 1.018 | — |
| Lava e selos | 865 | — |
| Suturas e rasuras | 885 | — |
| Pedra, lava e rasura | 1.146 | — |

## Progressão até o chefe final

`npm run compare` usa a semente 403 e movimento circular com invulnerabilidade para isolar o ritmo de coleta. Os tempos são segundos de jogo. Todas as cinco simulações alcançaram a vitória. A rota da Lua de Sangue precisou de mais que os 1.320 s do limite inicial, ampliado para 1.500 s. Esses resultados medem o ritmo de progressão, sem estimar a chance real de vitória.

| Dificuldade | Marcos de assimilação | Fim | Elites | Poções | Evoluções |
|---|---|---:|---:|---:|---:|
| Aprendiz | 296, 358, 551, 643, 837 | 1.218 | 27 | 1 | 5 |
| Exorcista | 246, 336, 407, 518, 623 | 1.235 | 48 | 0 | 5 |
| Caçador de Yokai | 227, 297, 367, 466, 601 | 1.238 | 62 | 0 | 6 |
| Pesadelo | 198, 248, 353, 413, 503 | 1.278 | 82 | 0 | 5 |
| Lua de Sangue | 179, 222, 295, 356, 424 | 1.381 | 110 | 1 | 5 |

## Limitações e próximos passos

1. Testar a abertura em várias sementes e com jogadores, especialmente a curva de sobrevivência acima de Exorcista e a quinta assimilação mais cedo na Lua de Sangue.
2. Validar em equipamentos de menor desempenho, com áudio ativo, medição prolongada de memória e outros navegadores. A mixagem dos sons sintetizados ainda precisa de avaliação auditiva.
3. Revisar o Pincel Carbonizado com a direção de arte e conferir a consistência dos quadros em câmera lenta. A matriz ampliada e o desenho provisório estão documentados no [inventário](ART_DIRECTION.md).
4. Os scripts legados `offline`, `atlas` e `awakening` referenciam ferramentas ausentes na cópia recebida. O build estático e o processamento de Vaelan são independentes deles.
