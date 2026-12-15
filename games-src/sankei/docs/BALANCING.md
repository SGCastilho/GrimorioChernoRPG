# Balanceamento · 0.3.0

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

Portadores especiais de tipo ≥ 2 concedem 1 essência com intervalo global de 30 s. Elites concedem 3, chefes intermediários 6 e o final 10. Veja [marcos e seis bônus](GAME_DESIGN.md). Ressonância (+15% por 3 s), vulnerabilidade de selo e o bônus específico da escola somam-se entre si. Cada inimigo ressonante conta uma vez nas estatísticas.

A barra enche em 100. A carga de eliminações e Fervor recebe até +25% pelo Vínculo. A Ultimate inicia com 0,75 s de proteção e 0,6 s de escrita. Uma ruptura de 300 de dano base em raio 315 aplica repulsão 125 antes das resistências. A forma dura 15 s, concede +30 pontos de dano percentual e +35 de área, e multiplica a recarga por 0,8. Cada feitiço primário tem 35% de chance de um efeito adicional a 50% do dano.

## Poção universal

A chance por elite é `0,03 × (1 + sorte) × min(1,2, cura) / max(1, elites / 1,2)`. Sem sorte, na ordem das cinco dificuldades, vale 3,6%, 3%, 1,9125%, 1,1143% e 0,6429%. O ajuste reduz a incidência em ondas com mais elites. A cura é sempre 50% da vida máxima e a proteção usa o maior valor entre o tempo restante e 2 s.

Os valores por nível estão em [vaelan.js](../src/data/vaelan.js). As simulações e suas limitações estão no [relatório](TEST_REPORT.md).
