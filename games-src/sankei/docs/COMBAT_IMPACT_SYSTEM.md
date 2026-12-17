# Feedback de combate

`Run.hit` calcula crítico e dano efetivo e chama `Feedback.confirm` após atualizar a vida. O evento inclui ficha de origem, arte, evolução, alvo, ângulo, dano, intensidade e golpe fatal. O recuo real continua em `Run.push`, que atualiza o deslocamento registrado. `Feedback.defend` separa absorção e imunidade do jogador. Efeitos não decidem colisões.

`src/impact/profiles.js` vincula cada posição do arsenal de cada forma ao elemento, força, frequência, duração, orientação e prioridade. O atlas `public/assets/vfx/impacts.png` contém 12 fileiras de 8 fases em células de 64 pixels. Aço, fogo, gelo, terra, vento, raios azuis e vermelhos, purificação, arcano, tinta, sombra e crítico usam geometrias e paletas próprias. `npm run art:impacts` recalcula as sequências e as máscaras de morte com Sharp.

O flash usa a silhueta alfa do quadro atual por até 80 ms. A resposta individual com tremor e recuo volta à origem em 115 ms. O dano periódico tem força menor e intervalo de 245 ms entre reações. A explosão crítica acompanha o sorteio da simulação. A câmera usa uma oscilação amortecida de 135 ms com intervalo mínimo de 450 ms e nenhum sorteio de combate.

Configurações inclui Reduzido, Equilibrado e Cinematográfico. O orçamento padrão é de 60 efeitos de contato, com reutilização e substituição por prioridade. A apresentação ignora eventos longe da câmera. Os fragmentos adicionais têm limite separado. Na galeria `/gallery.html#impact`, altere velocidade, quadro, alvo, escala, fundo, intensidade, som e resposta. O laboratório F2 permite atingir, forçar crítico pela chance real, trocar elemento e medir efeitos. Teste também os [perfis de morte](ENEMY_DEATH_STANDARD.md).
