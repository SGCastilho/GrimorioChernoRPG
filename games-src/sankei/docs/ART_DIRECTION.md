# Direção de arte · Cherno Survivals 0.7.0

A Lua de Sangue, o torii e as figuras em um único plano de iluminação conectam o elenco à primeira ambientação. A névoa escura à esquerda reserva espaço para o menu e o logotipo tipográfico. A assinatura continua legível sem a imagem. O PNG de origem é menor que 4K. A distribuição usa WebP de 1.920 × 1.080.

Compare as personagens em contêineres iguais na galeria. Observe o tamanho relativo da cabeça, a continuidade do recorte e o contraste contra fundos claros e escuros. Kimi combina cobalto, branco, laços e lamelas. Akane usa preto, cabelos longos vermelhos, katana e reflexos carmesim. A silhueta distingue o braço que projeta energia da mão que empunha a katana. As referências podem ser regeneradas conforme as [direções por ação](ASSET_GENERATION_PROMPTS.md).

---

## Histórico · Direção de arte · The Blind Wanderer

Use a ficha de Mo Feng como referência de aparência e a Hinako para o acabamento em anime 2D. As novas ilustrações preservam traços humanos, olhos fechados, contraste do manto branco com escamas negras e energia azul. O enquadramento de seleção é uma composição original em meio corpo. A percepção sobrenatural não aplica filtro à tela.

Consulte o [padrão de personagem](CHARACTER_CREATION_STANDARD.md), [kit](CHARACTER_ASSET_KIT.md), [manifesto](ASSET_MANIFEST.md), [ícones](ICON_STYLE_GUIDE.md), [direções de geração](ASSET_GENERATION_PROMPTS.md), [auditoria de animação](COMBAT_ANIMATION_STANDARD.md) e [interface](UI_STYLE_GUIDE.md). A revisão artística final permanece pendente, inclusive empunhadura, detalhes de escamas e transições. A ornamentação das Memórias é provisória e não representa um brasão oficial.

---

## Histórico · Direção de arte e inventário · Vaelan

A ficha do jogador em `references/vaelan.png` orienta anatomia, pelagem, capa, broche e grimório. O enquadramento de meio corpo, a luz de contorno e o sombreamento seguem a coleção de Hinako e Okami. Vaelan aparece mais largo e alto. No campo, a escala visual maior preserva a área de colisão do jogador. O Pincel Carbonizado usa um desenho provisório em preto e ouro, pois a ficha recebida não o detalha.

## Matrizes e processamento

O gerador de imagens da OpenAI produziu a ilustração e as pranchas com base nas referências. `references/half.png` é a geração original de 1086 × 1448. Sharp amplia a matriz para 1536 × 2048 em `vaelan-master.png` e deriva os arquivos de jogo. `vaelan-portrait.png` é um recorte do mesmo rosto. A ampliação conserva a composição e não adiciona detalhe nativo.

Use `npm run art:vaelan` nesta pasta para recriar os derivados com `tools/vaelan-art.mjs`. Os atlas `a.png`, `b.png` e `c.png` contêm as poses. A caminhada e a queda foram refeitas para corrigir a silhueta. O processamento seleciona quadros, limpa margens transparentes, alinha os pés à linha 121 e reduz a paleta. Os recortes de `fx.png` são específicos dessa prancha. Reavalie as coordenadas se substituir as matrizes.

### Inventário em public/assets/characters/vaelan

| Pasta | Conteúdo | Arquivos |
|---|---|---:|
| artwork | Meio corpo WebP 960 × 1280 | 1 |
| portraits | Retrato WebP 512 × 512 e ícone PNG 128 × 128 | 2 |
| sprites | Repouso, caminhada, ataque, conjuração, dano, morte e Ultimate em células de 128 × 128. Quatro quadros de dano e oito em cada outra sequência | 7 |
| icons | PNG 256 × 256 com símbolo de até 198 px. Seis magias, seis evoluções, três talentos, Ultimate, seis conhecimentos, poção e conquista | 24 |
| effects | Texturas WebP de lava, caldeira, selo, gelo, pilar, pincelada, lança, cone e mandamento | 9 |

O livro, o pincel e o medalhão também servem como símbolos de Conhecimento Acumulado, Vínculo Carbonizado e conquista. O arquivo `icons.png` é a matriz em quatro colunas. A ordem das células está no processador. Total de 43 arquivos de jogo e 52 quadros de animação.

## Orientação para novas gerações

Síntese dos pedidos usados nesta rodada, para orientar futuras iterações.

- **Meio corpo**. Tigre antropomórfico adulto, musculoso, olhos âmbar, listras pretas e marcas brancas. Capa preta, broche solar dourado, grimório aberto e pincel de caligrafia. Perspectiva de três quartos, expressão serena, luz quente das páginas e recorte vermelho. Acabamento anime com sombras bem delimitadas. Preservar orelhas e mãos. Fundo transparente.
- **Sprites**. Manter proporção, focinho, cauda, silhueta da capa e pés plantados. Separar poses em células quadradas com margem e transparência. Na marcha alternar perna de apoio. Na morte deslocar o peso até o chão.
- **Ícones**. Um objeto, símbolo ou efeito por célula, isolado e centralizado, com contorno legível e luz controlada. Usar ouro discreto, fogo laranja, gelo azul, terra ocre, tinta escura e violeta. Omitir moldura, texto e cenário.
- **Efeitos**. Separar regiões vistas de cima, pilar em perspectiva e pincelada horizontal. Manter o centro das regiões translúcido para leitura dos avisos inimigos.

Abra `/gallery.html` no Vite. Compare as três artes em molduras idênticas, examine retratos e ciclos animados e alterne fundos escuro, claro e quadriculado nos tamanhos 24, 32, 48, 64 e 128 px. Confira a silhueta em movimento e a leitura dos efeitos em combate antes de aprovar uma troca. A galeria revela a Okami e fica fora do site compilado.
