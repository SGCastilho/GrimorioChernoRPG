# Relatório de testes · The Forbidden Script 0.3.0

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
