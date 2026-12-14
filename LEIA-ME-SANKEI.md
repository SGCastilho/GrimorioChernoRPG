# Sankei · Blood Moon 0.2.0 — integração ao Grimório

Base: ZIP GrimorioChernoRPG(5), Wiki 6.2.0. Não inclui credenciais, banco de dados, node_modules nem conteúdo do Caminho do Gigante.

1. Faça backup e confira se os arquivos de integração não foram alterados desde a 6.2.0. Se houver divergências, peça ao Codex para mesclar os arquivos sem sobrescrever alterações novas.
2. Extraia este ZIP na raiz do Grimório (onde está package.json).
3. No PowerShell, na raiz do Grimório, execute `node tools/build-sankei.mjs` (Node 22.12+; internet para baixar dependências npm).
4. Reinicie o servidor habitual e entre na Wiki. O card **Jogar agora** abre o jogo em outra aba; **Jogar Sankei** também aparece no menu compartilhado. O endereço é `/games/sankei/index.html`.
5. Execute `node --test tests/wiki/sankei-integration.test.mjs` e `npm run build:static`.

O comando `npm run build:static` recompila o Sankei antes de montar o site, inclusive quando já existe uma distribuição local. O jogo fica em `/games/sankei/index.html` e usa apenas arquivos estáticos.

## Atualizar a arte

Use `games-src/sankei/public/assets/` para as imagens. O fundo do menu fica em `ui/moon.webp`, as artes e retratos em `characters/hinako/` e `characters/okami/`, e os ícones comuns em `shared/icons/`. Preserve os nomes e as maiúsculas e minúsculas dos caminhos. A pasta `assets/` na raiz do Grimório é independente.

O ponto de entrada atual é `games-src/sankei/index.html`, que carrega `game.js` e `style.css` da mesma pasta. No CSS, use `url(/assets/ui/moon.webp)` para o Vite ajustar o endereço a partir do CSS compilado. No JavaScript, os caminhos `./assets/...` são relativos ao documento. As fontes vêm dos pacotes `@fontsource`.

O progresso do jogo usa localStorage e pertence à origem (protocolo, host e porta), não ao Supabase. Para trazer progresso de outro endereço, use exportação/importação nas configurações do jogo.

Após compilar, execute `node --test tests/browser/sankei.mjs` para conferir o menu, a seleção e o início da partida. Se o Chromium do Playwright não estiver instalado, defina `SANKEI_BROWSER_PATH` com o caminho do executável do Chrome ou Chromium.
