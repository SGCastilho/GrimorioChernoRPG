# Kit por personagem

## Kit de duas formas

Mantenha pastas irmãs `characters/kimi` e `characters/akane`. Use os mesmos índices de ação para os dois conjuntos. A pasta `artwork` recebe o half-body, `portraits` recebe dois recortes e `icons`, `sprites` e `effects` separam os usos na interface e em combate. Os desenhos originais permanecem em `references/storm`. Depois de gerar com `npm run art:storm`, confira transparência, pés, cabelo, trajetória da lâmina e os extremos do quadro em `gallery.html`.

Guarde matrizes em `references/` e versões de execução em `public/assets/characters/<id>/`. O material de referência e a galeria de desenvolvimento ficam fora do site publicado.

- Arte de seleção transparente, mestre PNG em 1536 × 2048 e derivado WebP. Retrato quadrado e miniatura.
- Um ícone por arte, evolução, item exclusivo, talento e Ultimate. A interface controla molduras e estados.
- Corpo em repouso, marcha, ataque, magia, canalização, dano, morte e Ultimate. Forneça sequências de preparação, ação, impacto e dissipação adequadas à habilidade.
- Liste âncoras, tamanhos e loops, gere uma prévia e identifique composições de quadros compartilhados. Confira a leitura sobre cenários reais e nos dois sentidos.
- Entregue sons diferenciados no mixer do jogo, com limites de reprodução, e captura de combate em movimento. Ver [inventário de Mo Feng](ASSET_MANIFEST.md).
