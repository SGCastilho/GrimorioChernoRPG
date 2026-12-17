# Padrão para novos personagens

## Integração obrigatória desde a 0.8.0

Preserve a arte half-body 3:4, o retrato 1:1, os ícones isolados e o [kit](CHARACTER_ASSET_KIT.md). Compare o acabamento com Hinako e o movimento físico com Mo Feng. Para cada forma, cadastre a ficha, os identificadores estáveis, o elemento e a reação de cada arte em `src/impact/profiles.js`. Registre habilidades, evoluções, eventos exclusivos e alternativas sonoras em `src/audio/catalog.js`. Execute `npm run audio:scan` e confira a árvore em `public/assets/audio/characters/`.

Valide ataques, transformações e retornos com Multiplicidade e Ascensão Ilimitada. Confira que cada golpe soma dano uma vez. Revise a projeção da build no Salão, o tratamento de segredos, a elegibilidade de cada melhoria e o catálogo SQL em uma nova migration. Preserve a compatibilidade das temporadas anteriores.

Para personagens com várias formas, desenhe um half-body e um kit de combate para cada aparência. Mostre as prévias em uma única vaga. Valide a conversão de cada atributo, a autoria de acertos em trânsito, a duração de efeitos persistentes e a preservação do progresso. Use o [caso de Kimi e Akane](CRIMSON_AWAKENING.md) como referência.

1. Fixe o identificador e a fonte visual. Registre limites de cânone, disponibilidade e recorte de história. Preserve índices e segredos da coleção.
2. Use Hinako para acabamento, Okami e Vaelan para consistência. Produza uma composição original em meio corpo, 3:4, com transparência, da cabeça à cintura. Confira rosto, arma, mãos, anatomia e silhueta frente à referência.
3. Siga o [kit](CHARACTER_ASSET_KIT.md), o [guia de ícones](ICON_STYLE_GUIDE.md) e o [padrão audiovisual](COMBAT_ANIMATION_STANDARD.md). Indique reaproveitamentos e pendências artísticas.
4. Cadastre o personagem no elenco e nas interfaces comuns. Dimensione o arsenal pelas receitas. Exercite níveis, esgotamento, baús, banimentos, multiplicidade, talentos, recursos e desempenho.
5. Verifique coleção lado a lado, seleção, Grimório, HUD, partida e resultados. Teste perfis novos e antigos, recordes por modo e conquistas fora do laboratório. Anexe capturas antes de solicitar aprovação artística.

6. Toda nova habilidade e todo novo equipamento devem definir explicitamente as melhorias elegíveis para a [Ascensão Ilimitada](ASCENSION_SYSTEM.md). Registre a matriz por forma, os limites, os pesos e a prévia de cada efeito. Só integre o personagem após validar desbloqueio com seu próprio arsenal, os três caminhos, efeito em combate, evolução antes e depois da ascensão, HUD e carga alta em Normal e Turbo.
