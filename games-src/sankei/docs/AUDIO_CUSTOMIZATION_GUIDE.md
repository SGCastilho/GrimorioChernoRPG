# Como personalizar o áudio

Use um terminal em `games-src/sankei` com Node 22.x. Execute `npm ci` na primeira instalação. Abra o [catálogo gerado](AUDIO_ASSET_CATALOG.md) para localizar qualquer ação, incluindo as evoluções.

## Experimente uma katana

1. Para um teste privado, crie o caminho `audio-local/characters/akane/skills/corte-carmesim/`. Para material autorizado para distribuição, use `public/assets/audio/characters/akane/skills/corte-carmesim/`. Guarde somente arquivos com autorização de uso e redistribuição na árvore pública.
2. Coloque o som da lâmina em `swing.ogg` e o acerto em `hit.ogg`. Para a versão evoluída, use `evolution/swing.ogg`. Experimente também `swing-01.ogg` e `swing-02.ogg`. Para trilhas, por exemplo, use `music/main-menu/track.ogg` ou `music/stages/sankei/track-01.mp3` sob a raiz escolhida.
3. Execute `npm run audio:scan` para criar as pastas públicas e atualizar o manifesto e o relatório públicos. Execute `npm run dev:local` para testes privados ou `npm run dev` para testar somente os sons de distribuição. Use a URL local exibida pelo Vite e abra `/studio.html`. Mantenha o servidor privado restrito à máquina local.
4. Pesquise Corte Carmesim. Selecione uma variante, ouça, ajuste o volume e o pitch, teste o loop e compare a conjuração com o acerto. O estúdio mostra a duração após o navegador ler os metadados. O botão de atualização consulta o catálogo novamente. Após substituir arquivos, recarregue o jogo para limpar buffers da sessão anterior.
5. Selecione Kimi, carregue a Ultimate e desperte Akane. Para testar mais rápido, use `/?laboratorio=1` e F2. Os dados manipulados no laboratório ficam fora do ranking.
6. Para entregar os arquivos autorizados, copie-os deliberadamente para o caminho público equivalente. Execute `npm run audio:validate` e `npm run build`. Confira `dist/assets/audio/audio-manifest.json` e os arquivos indicados por `files`. A montagem do site é feita com `npm run build:static` na raiz do Grimório. Compilar não publica.

## Regras de nomes

Use nomes em minúsculas, sem acentos ou espaços, com extensão `.ogg`, `.mp3` ou `.wav`. Prefira OGG Vorbis ou Opus compatível com os dispositivos de destino, MP3 ou WAV PCM. Teste a reprodução no navegador de destino. O scanner verifica extensão, cabeçalho e associação. Um arquivo truncado ou codec não decodificável ainda pode falhar na reprodução. O navegador e o Studio fazem a verificação de reprodução.

O arquivo simples e as variações numéricas de dois ou três dígitos formam uma lista. Use apenas uma extensão por combinação de evento e número. Pesos padrão iguais evitam repetição imediata quando há mais de uma opção. Para ponderar uma coleção, use opcionalmente `weights.json` na raiz pública ou local, com caminhos relativos e pesos positivos até 1.000.

```json
{
  "characters/akane/skills/corte-carmesim/swing-01.ogg": 3,
  "characters/akane/skills/corte-carmesim/swing-02.ogg": 1
}
```

A exclusão da última variante tem prioridade sobre o peso. Com duas opções há alternância. Nenhum ajuste manual do manifesto é necessário. O arquivo de pesos serve ao scanner. O Studio permite exportar parâmetros de prévia e a lista de ausentes como arquivos. Os controles de prévia não reescrevem o projeto.

## Mapa dos diretórios

Todos os caminhos abaixo ficam dentro de `public/assets/audio/` ou, durante o teste privado, `audio-local/`. Os diretórios de habilidade são gerados a partir da ficha real e cada um contém `evolution/`.

- `music/` contém `main-menu`, `character-selection`, `sanctuary`, `stages/sankei`, `bosses`, `victory` e `defeat`.
- `sfx/` separa `ui`, `combat`, `enemies`, `pickups`, `events` e `ambient`. Dentro de `combat/hits` há um diretório por tipo de impacto.
- `characters/` contém `hinako`, `okami`, `vaelan`, `mo-feng`, `kimi` e `akane`. Cada forma tem `skills`, `movement`, `damage` e `death`. As formas principais têm `ultimate`. Vaelan inclui `assimilation` e Akane traz `transformation/awakening` e `transformation/return`.

`npm run audio:watch` observa a árvore pública. O servidor de desenvolvimento também lê os arquivos a cada consulta do Studio. Uma variante privada tem precedência sobre o conjunto público do mesmo evento no modo privado. Os arquivos privados e seus caminhos não entram no manifesto público. Evite links simbólicos, conteúdo pessoal e nomes identificáveis nos arquivos.

Se o som não tocar, faça um gesto no navegador, confira volume geral, grupo, efeitos, aba em foco, nome e codec. Selecione o arquivo no diagnóstico e confirme sua reprodução. O menu de configurações permite restaurar o mixer.
