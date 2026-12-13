# Sankei · Blood Moon 0.2.0

**The Nine-Tailed Awakening** acrescenta uma personagem secreta, cinco dificuldades, afixos de elite, corrupção, recordes de categoria e uma revisão da economia. Leia o [guia completo da atualização](docs/AWAKENING.md) para consultar as combinações e os detalhes da personagem. O guia e a galeria revelam o segredo.

O progresso da 0.1.1 é importado na mesma origem. Ao mudar de endereço, exporte o save antes de sair. O esquema 3 também importa arquivos das versões 1 e 2. A primeira visita sugere Exorcista. Use Aprendiz para conhecer o combate.

Execute `npm run compare` para as 60 jornadas automatizadas, `FOX=1 npm run stress` para a carga da transformação e `npm run awakening` para processar a arte adicional sem alterar Hinako.

A revisão 0.1.1 adapta o visual de Hinako à ficha enviada pelo criador. Acesse [a galeria de poses](docs/Hinako.html) no projeto extraído para comparar o sprite com e sem máscara. A prévia da forma yokai na seleção não altera os atributos.

Survivor roguelite para navegador em português brasileiro. Escolha a personagem, recolha fragmentos e derrote a Kitsune da Lua Carmesim. O ataque é automático. A primeira partida começa em **Iniciar Jornada → Escolher cenário → Escolher dificuldade → Iniciar partida**.

## Jogar e desenvolver

Use Node 22.12+ ou 24 e npm. Ambiente testado com Node 24.22.3 e npm 11.19.1.

```sh
npm install
npm run dev
```

Abra o endereço informado pelo Vite, normalmente http://localhost:5173/. Para instalação reproduzível use `npm ci`. Para gerar e servir a versão estável localmente, execute `npm run build` e `npm run preview`. Publique apenas o conteúdo de `dist/` na hospedagem estática. A base relativa funciona em subpastas. Não há backend, chaves ou chamadas externas durante a partida.

Para obter um HTML autocontido execute `npm run offline`. O resultado é `offline/Sankei-Blood-Moon.html`. Abra em um navegador atual que permita arquivos locais. Se precisar servir o arquivo, use `python -m http.server 4173 --directory offline`. Ao trocar de endereço, navegador ou protocolo, transfira o progresso nas Configurações, pois o armazenamento local depende da origem. Use a mesma origem em todas as sessões.

## Controles

| Entrada | Ação |
|---|---|
| WASD, setas ou arrastar no campo | Mover |
| Espaço ou emblema da raposa | Manifestar com a barra cheia |
| 1, 2, 3 ou clique | Escolher carta |
| Esc | Pausar ou voltar |
| Tab | Alternar atributos e build |
| Seta acima/abaixo e Enter | Menu inicial |
| Botão no topo direito ou F11 do navegador | Tela cheia |

O áudio inicia no primeiro gesto. O progresso permanente é contabilizado ao vencer, perder, confirmar reinício ou confirmar saída. Fechar a aba em combate descarta a partida em curso. As configurações e compras são salvas de imediato. O laboratório não gera recompensas persistentes.

## Validação

- `npm test` executa os testes de lógica e integração. `npm run balance` simula três estratégias com semente fixa.
- `npm run test:e2e` sobe ou reutiliza Vite e usa Playwright. Defina a variável CHROME com o caminho do executável do Chromium se não estiver em /usr/bin/chromium.
- Para o laboratório, inicie o servidor de desenvolvimento e abra `/?laboratorio=1`. Entre no mapa e use F2 para ocultar ou exibir o painel. `npm run stress` pressupõe o servidor local na porta 5173.
- `npm run atlas` usa os originais de references e recria as imagens derivadas. Rode `node tools/manifest.mjs` em seguida.

[Design](docs/GAME_DESIGN.md) · [Arquitetura](docs/TECHNICAL_ARCHITECTURE.md) · [Arte](docs/ART_DIRECTION.md) · [Testes](docs/TEST_REPORT.md) · [Roadmap](docs/ROADMAP.md) · [Capturas](docs/screenshots/)
