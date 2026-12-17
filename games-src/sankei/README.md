# Cherno Survivals 0.8.1 — Stability & Clarity

## Stability & Clarity

A arena reduz automaticamente a sobreposição de efeitos nas hordas. O círculo de perigo se completa até o ataque. Golpes rápidos no mesmo inimigo atualizam o total sobre ele. O traço carmesim marca Overkill e o dourado destaca críticos. A ficha continua registrando só a vida retirada.

Use `npm run test:clarity` para testar os cinco personagens no navegador e `npm run balance:clarity` para simular jornadas. Veja o [relatório de testes](docs/TEST_REPORT.md) e a [configuração do ranking](docs/RANKING_SETUP.md) antes de preparar uma distribuição.

## Hall of Legends

Abra Ranking para consultar o Salão dos Sobreviventes. Escolha a categoria antes de iniciar uma partida. Competitivo deixa as bênçãos inativas naquela jornada. A publicação do resultado depende da confirmação do jogador. A instalação sem [Supabase configurado](docs/RANKING_SETUP.md) continua local.

Em Configurações, ajuste o [feedback de combate](docs/COMBAT_IMPACT_SYSTEM.md) e o mixer. Para ouvir seus arquivos, siga o [guia de áudio](docs/AUDIO_CUSTOMIZATION_GUIDE.md). Execute `npm run dev` e abra `/studio.html` ou `/gallery.html#impact`. Para sons privados use `npm run dev:local`. O Studio é exclusivo do desenvolvimento.

- `npm run test:hall` testa as migrations e a função de banco com PostgreSQL local.
- `npm run test:legends` testa ranking com transporte isolado, áudio, quatro resoluções e hordas. Use `SANKEI_SCREENSHOTS` e `SANKEI_BROWSER_PATH` conforme o [relatório](docs/TEST_REPORT.md).
- `npm run audio:scan`, `npm run audio:validate` e `npm run audio:watch` gerenciam o catálogo público.
- `npm run art:impacts` recalcula o atlas e as máscaras de desintegração.

## The Crimson Awakening · 0.7.0

Escolha Kimi e pressione Espaço com a barra cheia para despertar Akane por 15 s. Alterne a prévia na seleção. Consulte [as duas formas e as receitas](docs/CRIMSON_AWAKENING.md), o [balanceamento](docs/BALANCING.md) e os [testes](docs/TEST_REPORT.md). Sankei — Blood Moon permanece como ambientação inicial.

No servidor de desenvolvimento, use `/?laboratorio=1` e F2 para forçar eventos em uma jornada de teste. Abra `/gallery.html` para comparar o elenco e reproduzir os ataques. Há spoilers nessa página. Execute `npm run art:storm` para reprocessar as matrizes e `npm run test:storm` para validar a atualização no navegador. Use um diretório separado em `SANKEI_SCREENSHOTS` para as evidências.

## Ascensão Ilimitada · 0.6.0

Ao subir de nível depois de esgotar as melhorias convencionais, escolha um caminho. **Eternidade** oferece vida, jade ou carga. **Ascensão Ilimitada** permite escolher uma melhoria por vez. **Ascensão do Destino** aplica as melhorias automaticamente. A primeira escolha já rende a recompensa daquele nível.

Use **Esc → Progressão de Endgame** para mudar o próximo nível e **Tab** para conferir o histórico. Desative os avisos automáticos nas Configurações se preferir. As evoluções preservam os bônus. Ao iniciar outra jornada, ficam as estatísticas, os recordes e as conquistas. Consulte as [regras por personagem e equipamento](docs/ASCENSION_SYSTEM.md).

## Personagens

**Mo Feng, O Errante Cego**, está disponível ao iniciar uma jornada. O Corte do Errante abre caminho entre inimigos próximos. Acerte um corte para fortalecer a próxima magia e reserve quatro espaços de equipamento se quiser [todas as evoluções](docs/CHARACTERS.md).

A [HUD](docs/HUD_STYLE_GUIDE.md) começa em Automático. Use a tecla **H** para alternar a exibição. Em Configurações, ajuste a tecla, escala, opacidade, atributos, recargas e dicas. Passe o mouse sobre o inventário para consultar receitas. O Grimório está disponível durante a pausa.

Escolha **Normal** ou **Turbo** na tela de dificuldade. O chefe final surge após 20 ou 10 minutos de combate, respectivamente. A batalha continua até a vitória ou a derrota. Cada modo tem recordes próprios. Jade, compras, descobertas e conquistas são compartilhados.

Ao subir de nível, use **Atualizar** para trocar até três cartas, **Banir** para impedir novas ofertas de uma habilidade ou **Pular** para recuperar 10% da vida máxima e ganhar 25% do requisito de XP. Cada jornada começa com dois usos de Atualizar e um de cada outra ação. A aba **Destino** no Santuário vende usos extras. Confira as [22 bênçãos e os preços](docs/BALANCING.md).

A atualização 0.3.0, **The Forbidden Script**, apresenta [Vaelan, O Sábio de Yuno](docs/GAME_DESIGN.md). As seis magias, as evoluções, os três talentos, a Assimilação Arcana e a Caligromancia Proibida são exclusivos dele. Há também uma poção rara para todos. A galeria e os guias técnicos revelam a personagem secreta.

## Jogar localmente

Use Node 22.x a partir de 22.12 e npm. Nesta pasta, execute `npm ci` e `npm run dev`. Abra a URL informada pelo Vite. Entre em **Iniciar Jornada**, selecione um personagem, escolha cenário e dificuldade e inicie a partida. O ataque é automático. Recolha fragmentos e derrote a Kitsune da Lua Carmesim. A primeira visita sugere Exorcista.

| Entrada | Ação |
|---|---|
| WASD, setas ou arrastar no campo | Mover |
| Espaço ou botão da Ultimate | Ativar com a barra cheia |
| 1, 2, 3 ou clique | Escolher carta ou conhecimento |
| Esc | Pausar ou voltar |
| H (configurável) | Alternar HUD |
| Tab | Consultar atributos e habilidades |
| Setas e Enter | Navegar no menu inicial |
| Botão no topo direito ou F11 do navegador | Tela cheia |

O áudio começa no primeiro gesto. Vitórias e derrotas pagam jade. O Turbo concede 50% da recompensa recorrente. Cada conquista paga 20 de jade em qualquer modo. Sair ou reiniciar salva as descobertas e guarda prêmios novos para a próxima jornada concluída, sem pagar jade nem registrar derrota. Fechar a aba descarta a partida em curso. O save local de versão 8 lê as versões 1 a 8. Antes de mudar de navegador, protocolo, domínio ou porta, exporte o save nas Configurações e importe-o no destino.

## Desenvolvimento

- `npm test` cobre lógica, progressão, combate e migração.
- `npm run test:e2e` inicia Vite, abre Chromium e grava capturas em `test-results/` ou `SANKEI_SCREENSHOTS`. Se necessário, informe o executável em `SANKEI_BROWSER_PATH`. `npm run stress` executa essa mesma suíte com a amostra de horda.
- `npm run balance` compara os cinco personagens. `npm run balance:matrix` percorre os dois modos com três perfis e duas rotas. `npm run compare:survival` testa o catálogo completo em Exorcista com dano real. `npm run compare` simula jornadas de Vaelan nas cinco dificuldades com invulnerabilidade.
- `npm run test:ascension` verifica os caminhos e a HUD nas quatro resoluções. `npm run compare:ascension` simula dez jornadas. `npm run art:ascension` processa os ícones. Para experimentar, inicie com `?laboratorio=1`, abra F2 e maximize a build. O laboratório não grava progresso.
- `npm run test:mo` verifica as quatro resoluções, escalas, efeitos e horda, e grava uma demonstração WebM em navegadores compatíveis. `npm run compare:mo` prioriza os equipamentos exclusivos. `npm run art:mo` processa o [kit de Mo Feng](docs/ASSET_MANIFEST.md).
- `npm run art:vaelan` processa as matrizes locais. Abra `/gallery.html` com o servidor de desenvolvimento para comparar a coleção.
- Em desenvolvimento, abra `/?laboratorio=1`, inicie uma partida e use F2 para alternar os controles. As partidas modificadas ficam fora dos recordes e das recompensas.
- `npm run build` verifica TypeScript e gera `dist/`. Para integrar ao site, siga o [guia da raiz](../../LEIA-ME-SANKEI.md).

[Balanceamento](docs/BALANCING.md) · [Arquitetura](docs/TECHNICAL_ARCHITECTURE.md) · [Arte e inventário](docs/ART_DIRECTION.md) · [Testes e próximos passos](docs/TEST_REPORT.md)
