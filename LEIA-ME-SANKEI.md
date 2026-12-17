# Cherno Survivals 0.8.1 — integração ao Grimório

Stability & Clarity reduz a sobreposição de efeitos, destaca avisos e agrupa dano por alvo. O [relatório local](games-src/sankei/docs/TEST_REPORT.md) registra a validação. A distribuição permanece independente do ranking. A migração incremental do jogo exige autorização antes de qualquer aplicação remota.

Hall of Legends adiciona o [ranking opcional](games-src/sankei/docs/RANKING_SETUP.md), [impactos](games-src/sankei/docs/COMBAT_IMPACT_SYSTEM.md) e o [Studio](games-src/sankei/docs/AUDIO_CUSTOMIZATION_GUIDE.md). O jogo continua independente da Wiki e funciona sem credenciais. O pacote público pode incluir o manifesto e arquivos OGG, WAV e MP3 nas subpastas de `assets/audio`.

A versão 0.7.0 traz [Kimi e Akane](games-src/sankei/docs/CRIMSON_AWAKENING.md), nova capa e controles de baús e ressurreição. Mantém a Ascensão Ilimitada, o Turbo e as 22 bênçãos. O [perfil local](games-src/sankei/README.md) migra para a versão 8 na mesma origem. Sankei — Blood Moon identifica a primeira ambientação. O jogo mantém ciclo de versão próprio.

1. Na raiz do Grimório, use Node 22.x a partir de 22.12. Execute `npm ci` e `npm run build:static`. Para compilar apenas o jogo, use `node tools/build-sankei.mjs`. A instalação das dependências pode precisar de acesso à rede.
2. Abra `/games/sankei/index.html` no servidor local. O card **Jogar agora** da Wiki abre o jogo em outra aba. **Jogar Cherno Survivals** também aparece no menu compartilhado.
3. Execute `node --test tests/wiki/sankei-integration.test.mjs` para conferir os links e os limites de publicação.

O comando `npm run build:static` recompila o jogo antes de montar o site, inclusive quando já existe uma distribuição local. O jogo fica em `/games/sankei/index.html` e usa apenas arquivos estáticos.

## Atualizar a arte

Use `games-src/sankei/public/assets/` para as imagens. O fundo do menu fica em `ui/crimson.webp`, as artes e retratos em `characters/hinako/`, `characters/okami/`, `characters/vaelan/`, `characters/mo_feng/`, `characters/kimi/` e `characters/akane/`, e os ícones comuns em `shared/icons/`. Preserve os nomes e as maiúsculas e minúsculas dos caminhos. A pasta `assets/` na raiz do Grimório é independente.

O ponto de entrada é `games-src/sankei/index.html`, que carrega `src/main.ts`, `style.css` e o CSS da atualização. O antigo `game.js` está fora do build. No CSS, use `url(/assets/ui/crimson.webp)` para o Vite ajustar o endereço a partir do CSS compilado. No JavaScript, os caminhos `./assets/...` são relativos ao documento. As fontes vêm dos pacotes `@fontsource`. Consulte o [inventário visual](games-src/sankei/docs/ASSET_MANIFEST.md) para processar os originais.

O progresso do jogo usa localStorage e pertence à origem (protocolo, host e porta), não ao Supabase. Para trazer progresso de outro endereço, use exportação/importação nas configurações do jogo.

Após compilar, execute `node --test tests/browser/sankei.mjs` para conferir o menu, a seleção e o início da partida. Se o Chromium do Playwright não estiver instalado, defina `SANKEI_BROWSER_PATH` com o caminho do executável do Chrome ou Chromium.
