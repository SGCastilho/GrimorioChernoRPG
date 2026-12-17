# Sankei · Blood Moon 0.6.0 — integração ao Grimório

A versão 0.6.0 acrescenta a [Ascensão Ilimitada](games-src/sankei/docs/ASCENSION_SYSTEM.md), histórico de melhorias e seis conquistas. Preserva o Turbo, três ações na subida de nível, 22 bênçãos e um [perfil local compatível com versões anteriores](games-src/sankei/README.md). O Sankei mantém ciclo de versão próprio.

1. Na raiz do Grimório, use Node 22.x a partir de 22.12. Execute `npm ci` e `npm run build:static`. Para compilar apenas o jogo, use `node tools/build-sankei.mjs`. A instalação das dependências pode precisar de acesso à rede.
2. Abra `/games/sankei/index.html` no servidor local. O card **Jogar agora** da Wiki abre o jogo em outra aba. **Jogar Sankei** também aparece no menu compartilhado.
3. Execute `node --test tests/wiki/sankei-integration.test.mjs` para conferir os links e os limites de publicação.

O comando `npm run build:static` recompila o Sankei antes de montar o site, inclusive quando já existe uma distribuição local. O jogo fica em `/games/sankei/index.html` e usa apenas arquivos estáticos.

## Atualizar a arte

Use `games-src/sankei/public/assets/` para as imagens. O fundo do menu fica em `ui/moon.webp`, as artes e retratos em `characters/hinako/`, `characters/okami/`, `characters/vaelan/` e `characters/mo_feng/`, e os ícones comuns em `shared/icons/`. Preserve os nomes e as maiúsculas e minúsculas dos caminhos. A pasta `assets/` na raiz do Grimório é independente.

O ponto de entrada é `games-src/sankei/index.html`, que carrega `src/main.ts`, `style.css` e o CSS da atualização. O antigo `game.js` está fora do build. No CSS, use `url(/assets/ui/moon.webp)` para o Vite ajustar o endereço a partir do CSS compilado. No JavaScript, os caminhos `./assets/...` são relativos ao documento. As fontes vêm dos pacotes `@fontsource`. Consulte o [inventário de Vaelan](games-src/sankei/docs/ART_DIRECTION.md) para processar os originais.

O progresso do jogo usa localStorage e pertence à origem (protocolo, host e porta), não ao Supabase. Para trazer progresso de outro endereço, use exportação/importação nas configurações do jogo.

Após compilar, execute `node --test tests/browser/sankei.mjs` para conferir o menu, a seleção e o início da partida. Se o Chromium do Playwright não estiver instalado, defina `SANKEI_BROWSER_PATH` com o caminho do executável do Chrome ou Chromium.
