# Inventário · Hall of Legends

| Recurso em `public/assets/` | Conteúdo | Reprodução |
| --- | --- | --- |
| `vfx/impacts.png` | 12 perfis × 8 fases, células de 64 × 64 | `npm run art:impacts` |
| `vfx/death-a.png`, `vfx/death-b.png` e `vfx/death-boss.png` | 41 quadros de origem, cada um com máscara e nove fases de dispersão | `npm run art:impacts` |
| `audio/audio-manifest.json` | 456 eventos públicos, com pastas para seis formas e sons compartilhados | `npm run audio:scan` |

Os efeitos são gerados por código a partir das paletas e dos sprites do projeto. As sequências usam transparência. A [lista completa de caminhos e lacunas](AUDIO_ASSET_CATALOG.md) acompanha a geração. Os WAV de teste são tons temporários. A distribuição inicial mantém a síntese original. `audio-local/` fica fora do Git e da distribuição.

---

## Histórico · Inventário · The Crimson Awakening

Há 107 saídas em `public/assets`. A capa `ui/crimson.webp` acompanha 53 arquivos para cada forma em `characters/{kimi,akane}`.

| Pasta por forma | Quantidade | Conteúdo |
| --- | ---: | --- |
| artwork | 1 | Half-body com transparência |
| portraits | 2 | Retrato e ícone |
| icons | 16 | Seis ataques e seis evoluções. Kimi traz ainda as quatro peças e Akane, os três talentos e a Ultimate |
| sprites | 18 | art0 a art11, idle, walk, hurt, death, rise e return |
| effects | 16 | art0 a art11 e quatro fileiras phase |

`references/storm` guarda 11 matrizes PNG. São a capa, duas artes de seleção, quatro pranchas de poses, dois conjuntos de ícones e dois de efeitos. `tools/storm-art.mjs` faz o recorte e a composição via Sharp. Os gestos usam sequências de poses de duas pranchas por forma em células de 128 px. As camadas de efeitos têm quatro quadros e são posicionadas, orientadas e animadas em combate. Há blocos de movimento compartilhados entre ataques e evoluções. A animação completa inclui a preparação corporal, a trajetória e o impacto.

---

## Histórico · Inventário · Mo Feng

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
