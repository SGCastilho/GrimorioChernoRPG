# Orientações do Grimório Cherno RPG

## Cherno Survivals · ciclo independente em games-src/sankei/

- Habilidades novas exigem perfil de impacto, elemento, eventos e diretório individual no catálogo sonoro, alternativas quando faltar uma amostra e compatibilidade com Multiplicidade, estatísticas, ranking e Ascensão. Atualize o catálogo de regras por migration incremental e teste a coerência das duas formas.
- Personagens exigem o kit artístico de Hinako, arte half-body 3:4, retrato 1:1, anime 2D com cel shading, ícones ilustrados isolados, sprites e animações individuais no padrão de Mo Feng e catálogo sonoro próprio.
- Inimigos exigem sprite, animações, perfil de reação, categoria de impacto, morte animada, eventos sonoros e orçamento de efeitos. Preserve a resposta de morte de cada inimigo visível, salvo desativação pelo jogador. Veja o [padrão de morte](games-src/sankei/docs/ENEMY_DEATH_STANDARD.md).
- Não misture o Supabase do ranking e o da Wiki. Áudio de teste privado pertence a `games-src/sankei/audio-local/`. Antes de distribuir confira licenças, manifesto, `npm run test:hall` e `npm run test:legends`.

Siga o padrão de Mo Feng em toda habilidade nova. Anime o gesto físico da personagem com sprites, efeitos próprios e impactos sincronizados. Ao mudar de forma, preserve a composição da build, níveis, evoluções e ascensões. Registre as novas receitas na fonte de dados que alimenta automaticamente os indicadores de combinação nos dois sentidos. Formate todo inteiro relevante para o jogador com `numberBR` em pt-BR. Veja as [regras das manifestações](games-src/sankei/docs/CRIMSON_AWAKENING.md).

Toda nova habilidade e todo novo equipamento devem definir explicitamente as melhorias elegíveis para a [Ascensão Ilimitada](games-src/sankei/docs/ASCENSION_SYSTEM.md). Antes de integrar um personagem, verifique efeitos reais, limites, prévias, evolução e testes de progressão após completar a build.

Toda nova habilidade deve possuir animação de combate, efeitos visuais próprios, spritesheets ou camadas animadas apropriadas, impacto visual e identidade sonora. Todo novo personagem deve seguir o padrão half-body aprovado e usar ícones ilustrados isolados com transparência. Consulte os padrões de [animação](games-src/sankei/docs/COMBAT_ANIMATION_STANDARD.md), [personagem](games-src/sankei/docs/CHARACTER_CREATION_STANDARD.md) e [HUD](games-src/sankei/docs/HUD_STYLE_GUIDE.md). Preserve os perfis e faça a validação visual das quatro resoluções.

## Grimório e Wiki

A 6.1.0 experimental está autorizada para desenvolvimento local. Leia o [relatório funcional](docs/wiki/IMPLEMENTATION-REPORT-6.1.0.md) e a [homologação da 6.1](docs/wiki/HOMOLOGATION-6.1.0.md). A aplicação da migration incremental, o Preview e a 6.2 exigem autorização específica.

Leia [o plano](docs/wiki/MASTER-PLAN.md), [as decisões](docs/wiki/DECISIONS.md) e [o relatório da fundação](docs/wiki/IMPLEMENTATION-REPORT-6.0.0.md) antes de continuar a Wiki. A [homologação da 6.0](docs/wiki/HOMOLOGATION-6.0.0.md) registra os testes já realizados no projeto Supabase dedicado.

- Confira branch, estado do Git e alterações preexistentes. Preserve o trabalho local. Não faça merge em main, deploy, publicação ou alteração de banco remoto sem autorização específica.
- Use Node 22.x, JavaScript, HTML e CSS do projeto. Mantenha interface e orientação administrativa em pt-BR. Preserve links `#/`, identificadores, dados, contratos e versões dos bundles Foundry.
- Compêndio 5.70.0, Admin Git-backed e Wiki têm ciclos distintos. Os validadores exigem sincronismo de manifest, APP_VERSION, pacote e lock. Evite alterar esses números para identificar uma etapa experimental.
- Wiki em `wiki/`, funções em `api/wiki/`, serviços em `api/_lib/wiki/`. O navegador chama apenas APIs próprias. Nenhuma credencial em HTML, scripts, exemplos, respostas ou logs. Não grave dados da Wiki via Git.
- Reutilize autenticação, sessão e CSRF do Admin. Verifique origem e CSRF em comandos. Separe consultas e projeções públicas das administrativas. Nunca infira permissão de uma chave Supabase. Mock só em desenvolvimento ou teste explícito. Erros reais nunca ativam mock.
- Adicione migrations versionadas, com RLS, grants mínimos e FKs compostas por mundo. Não reescreva migrations já aplicadas. Teste visibilidade, fronteiras entre mundos e regressões. Não invente cânone.
- Execute `npm ci`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry` e `npm run test:wiki`. Registre o que não pôde rodar e separe falhas anteriores. Não relaxe testes para acomodar regressões.
- Ao mudar escopo, banco, API, segurança ou configuração, atualize os documentos correspondentes em `docs/wiki/` e o changelog. Reconfira o orçamento de funções antes de criar outra entrada pública.
