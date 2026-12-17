# Feedback de combate

## Clareza adaptativa · 0.8.1

Em `Run.hit`, após proteção, crítico e defesa, mantenha separados o valor arredondado do golpe e a vida efetivamente retirada. Antes de alterar a vida, marque Overkill quando o golpe individual chegar simultaneamente a **2 × vida restante** e **25% da vida máxima**. Os dois limites são inclusivos. Cada golpe soma seu valor integral uma vez ao número do alvo. Apenas a vida retirada entra na confirmação de impacto, nas estatísticas e no ranking.

`DamageLabels` reutiliza até 64 registros, separados pelo ID do inimigo. Acertos em até 145–325 ms atualizam o total. A sequência se renova após 850 ms e expira 560 ms após o último acerto. Chefes e elites recebem prioridade. No desenho, suprimir sobreposições e manter de dois a cinco realces simultâneos. O dourado identifica críticos e o traço carmesim indica Overkill. A opção de ocultar números suprime ambos.

`Clarity` amostra inimigos visíveis, proximidade, avisos, terrenos, projéteis e efeitos em intervalos de pelo menos 80 ms. O amortecimento leva em conta o tempo decorrido, com constantes de 160 ms para reduzir intensidade e 650 ms para restaurá-la. O multiplicador de opacidade nunca aumenta as preferências do jogador. As filas são transitórias e independentes do perfil. O anel de aviso mostra o tempo até a ativação. O preenchimento passa atrás da silhueta e a borda e os projéteis hostis continuam visíveis.

`Run.hit` calcula crítico e dano efetivo e chama `Feedback.confirm` após atualizar a vida. O evento inclui ficha de origem, arte, evolução, alvo, ângulo, dano, intensidade e golpe fatal. O recuo real continua em `Run.push`, que atualiza o deslocamento registrado. `Feedback.defend` separa absorção e imunidade do jogador. Efeitos não decidem colisões.

`src/impact/profiles.js` vincula cada posição do arsenal de cada forma ao elemento, força, frequência, duração, orientação e prioridade. O atlas `public/assets/vfx/impacts.png` contém 12 fileiras de 8 fases em células de 64 pixels. Aço, fogo, gelo, terra, vento, raios azuis e vermelhos, purificação, arcano, tinta, sombra e crítico usam geometrias e paletas próprias. `npm run art:impacts` recalcula as sequências e as máscaras de morte com Sharp.

O flash usa a silhueta alfa do quadro atual por até 80 ms. A resposta individual com tremor e recuo volta à origem em 115 ms. O dano periódico tem força menor e intervalo de 245 ms entre reações. A explosão crítica acompanha o sorteio da simulação. A câmera usa uma oscilação amortecida de 135 ms com intervalo mínimo de 450 ms e nenhum sorteio de combate.

Configurações inclui Reduzido, Equilibrado e Cinematográfico. O orçamento padrão é de 60 efeitos de contato, com reutilização e substituição por prioridade. A apresentação ignora eventos longe da câmera. Os fragmentos adicionais têm limite separado. Na galeria `/gallery.html#impact`, altere velocidade, quadro, alvo, escala, fundo, intensidade, som e resposta. O laboratório F2 permite atingir, forçar crítico pela chance real, trocar elemento e medir efeitos. Teste também os [perfis de morte](ENEMY_DEATH_STANDARD.md).
