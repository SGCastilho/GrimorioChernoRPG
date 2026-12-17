# Cherno Audio Studio · arquitetura

`src/audio/catalog.js` associa cada habilidade e evolução aos eventos declarados por forma, grupo, prioridade, elemento e caminho. `tools/audio.mjs` percorre os diretórios de desenvolvimento, verifica cabeçalhos, extensões e conflitos, gera o manifesto e o [catálogo](AUDIO_ASSET_CATALOG.md). O navegador consome o manifesto. Durante desenvolvimento, o plugin de `vite.config.ts` restringe o acesso privado aos arquivos conhecidos em `dev:local`. A build copia os demais assets e só incorpora os arquivos de áudio validados para distribuição.

O primeiro gesto inicia o contexto Web Audio. `Music` mantém a síntese original. `Mixer` recebe os sinais de execução, transição, dano confirmado, proteção e morte. A ordem típica é evolução, arte normal, alternativa específica, elemento, som compartilhado, síntese existente ou silêncio. O catálogo diferencia eventos sem amostra que já possuem uma resposta sintética de eventos complementares opcionais. Os intervalos e as variantes usam um gerador independente do combate.

A síntese e os efeitos decodificados passam por barramentos com controle de ganho e compressor. Há até 48 vozes ativas de efeitos e notas sintéticas, com limites por grupo e substituição por prioridade. O cache guarda até 96 buffers ou solicitações. Impactos são espaçados e atenuados por distância. Ao interromper a jornada o mixer invalida eventos pendentes. A pausa encerra loops de combate. Canalização e terreno podem reativar loops ao retomar.

As trilhas de arquivo usam elementos de mídia separados com transição de ganho. Uma única faixa repete. Uma lista seleciona outra ao terminar. A aplicação troca música entre menu, seleção, loja, mapa, chefe, vitória e derrota. Pausa, HUD e níveis mantêm o contexto correspondente. Ao terminar um chefe intermediário o mapa volta ao seu contexto musical. Em playlists isso pode selecionar outra faixa.

O mixer permite ajustar geral, música, efeitos, interface, habilidades, impactos, inimigos, ambiente, Ultimates e eventos. Zero silencia um grupo. A opção de silêncio fora de foco e os níveis são salvos no esquema de perfil 8, que preenche preferências ausentes com os padrões.

A distribuição inicial mantém a síntese e não inclui gravações do proprietário. O teste de integração cria tons WAV originais temporários no modo privado. Confira as [instruções de uso](AUDIO_CUSTOMIZATION_GUIDE.md).
