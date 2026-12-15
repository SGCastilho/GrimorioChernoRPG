# Sankei · Blood Moon 0.3.0

**The Forbidden Script** apresenta [Vaelan, O Sábio de Yuno](docs/GAME_DESIGN.md). As seis magias, as evoluções, os três talentos, a Assimilação Arcana e a Caligromancia Proibida são exclusivos dele. Há também uma poção rara para todos. A galeria e os guias técnicos revelam a personagem secreta.

## Jogar localmente

Use Node 22.x a partir de 22.12 e npm. Nesta pasta, execute `npm ci` e `npm run dev`. Abra a URL informada pelo Vite. Entre em **Iniciar Jornada**, selecione um personagem, escolha cenário e dificuldade e inicie a partida. O ataque é automático. Recolha fragmentos e derrote a Kitsune da Lua Carmesim. A primeira visita sugere Exorcista.

| Entrada | Ação |
|---|---|
| WASD, setas ou arrastar no campo | Mover |
| Espaço ou botão da Ultimate | Ativar com a barra cheia |
| 1, 2, 3 ou clique | Escolher carta ou conhecimento |
| Esc | Pausar ou voltar |
| Tab | Consultar atributos e habilidades |
| Setas e Enter | Navegar no menu inicial |
| Botão no topo direito ou F11 do navegador | Tela cheia |

O áudio começa no primeiro gesto. O progresso permanente é contabilizado ao vencer, perder, confirmar reinício ou confirmar saída. Fechar a aba descarta a partida em curso. O save local de versão 4 lê as versões 1, 2 e 3. Antes de mudar de navegador, protocolo, domínio ou porta, exporte o save nas Configurações e importe-o no destino.

## Desenvolvimento

- `npm test` cobre lógica, progressão, combate e migração.
- `npm run test:e2e` inicia Vite, abre Chromium e grava capturas em `test-results/` ou `SANKEI_SCREENSHOTS`. Se necessário, informe o executável em `SANKEI_BROWSER_PATH`. `npm run stress` executa essa mesma suíte com a amostra de horda.
- `npm run balance` compara os três personagens. `npm run compare` simula jornadas de Vaelan nas cinco dificuldades com invulnerabilidade.
- `npm run art:vaelan` processa as matrizes locais. Abra `/gallery.html` com o servidor de desenvolvimento para comparar a coleção.
- Em desenvolvimento, abra `/?laboratorio=1`, inicie uma partida e use F2 para alternar os controles. As partidas modificadas ficam fora dos recordes e das recompensas.
- `npm run build` verifica TypeScript e gera `dist/`. Para integrar ao site, siga o [guia da raiz](../../LEIA-ME-SANKEI.md).

[Balanceamento](docs/BALANCING.md) · [Arquitetura](docs/TECHNICAL_ARCHITECTURE.md) · [Arte e inventário](docs/ART_DIRECTION.md) · [Testes e próximos passos](docs/TEST_REPORT.md)
