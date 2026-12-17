# Animação de morte dos inimigos

Ao zerar a vida, retire o alvo da lógica de dano e colisão, contabilize a eliminação e libere os drops uma única vez. Mantenha o período de remoção anterior para preservar o ritmo do diretor de hordas. A apresentação usa uma cópia de posição, escala, orientação e índice do quadro. Ela não depende da sobrevivência do objeto. O limite é de 540 cópias, com preferência por elites e chefes.

| Perfil | Bestiário | Duração |
| --- | --- | ---: |
| Espectral | Yūrei e Hitodama | 390 ms |
| Comum | Kasa-obake | 320 ms |
| Físico | Gaki, Tengu e Oni | 360 ms |
| Corrompido | Samurai e Jorōgumo | 460 ms |
| Elite | Variante dos oito primeiros | 720 ms |
| Minichefe | Oni da Máscara Partida e Tengu do Santuário Profanado | 960 ms |
| Chefe | Kitsune da Lua Carmesim | 1.380 ms |

Cada quadro do bestiário alimenta uma fileira de dez células. A primeira é a máscara branca. As demais preservam e depois dispersam blocos de pixels da textura, com deriva ascendente nos espectros e colapso nos físicos. Elites e chefes recebem uma ruptura adicional. A tela de vitória aguarda a sequência final, com a vitória lógica já decidida.

Para acrescentar inimigos, registre o quadro e o perfil em `src/impact/profiles.js`, o atlas em `tools/impacts.mjs`, a carga em `Field`, o som e o orçamento. Recompile com `npm run art:impacts`. Verifique a silhueta em movimento normal e quadro a quadro, com flashes reduzidos e com a opção de morte desligada. Compare abates, drops, recompensas e posição lógica em todas as qualidades.
