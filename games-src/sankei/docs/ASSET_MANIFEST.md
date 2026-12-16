# Inventário · Mo Feng

Originais locais em `references/mo/`. `half.png` é a nova composição. O mestre `master.png` foi redimensionado para 1536 × 2048. `body.png`, `body2.png`, `icons.png`, `vfx.png`, `hits.png` e `dragon.png` são matrizes de produção. Consulte a [prévia corporal](../references/mo/preview.png) e o [atlas de metadados](../references/mo/atlas.json).

O jogo usa os seguintes arquivos em `public/assets/characters/mo_feng/`.

| Pasta | Conteúdo | Especificação |
| --- | --- | --- |
| artwork | mo_feng-selection-halfbody | WebP 960 × 1280 |
| portraits | mo_feng-portrait, mo_feng-icon | WebP 512 e PNG 128 |
| icons | corte, misseis, sopro, dardos, horizonte, constelacao, abissal, ecos, bainha, contas, escama, memorias, percepcao, disciplina, memoria, silencio | 16 PNG de 256 px |
| sprites | idle, walk, attack, casting, channel, hurt, death, ultimate | 8 folhas de 4 quadros de 128 px, pés em y=121 |
| effects | slash, missile, flow, dart, hit0 a hit3, gather, focus, breath-start, extension, breath-end | 13 folhas de 128 px |
| effects | dragon, head | 2 folhas de 2 quadros de 256 px |

São 23 folhas e 84 posições de quadro. A preparação de míssil e dardo usa sequências invertidas dos respectivos impactos. Início, extensão e dissipação do Sopro recompõem o fluxo. O dragão combina dois desenhos por folha, rotação e transparência. Sons sintetizados em `src/audio/music.ts`.

Rode `npm run art:mo` para reconstruir os derivados. A ferramenta isola as células por alfa, normaliza escala e âncora, verifica bordas, massa, hash por sequência e descontinuidade nos loops. A inspeção humana ainda é necessária para anatomia, recorte e ritmo. As artes desta versão estão em avaliação.
