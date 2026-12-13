# Caminho do Gigante — atualização pontual do compêndio

Base: GrimorioChernoRPG(5).zip, Wiki 6.2.0 experimental, compêndio 5.70.0.

Instalação: faça backup ou commit das alterações locais. Extraia este ZIP na raiz do projeto (onde fica package.json), mesclando as pastas e substituindo apenas os arquivos incluídos, caso o projeto ainda corresponda à base indicada. Se houver alterações posteriores nesses arquivos, prefira aplicar o patch separado com `git apply --check` e `git apply` ou integrar o diff com o Codex. Não aplique ZIP e patch juntos.

Execute `npm run validate`, reinicie o servidor com o comando habitual e acesse Classes > Bárbaro > Caminho do Gigante. Rota: `/#/class/barbarian/subclass/bigby-caminho-do-gigante`.

Fonte: Bigby Presents: Glory of the Giants, tradução PT-BR das páginas 1–2 do PDF fornecido (não páginas do livro). Distâncias convertidas na escala D&D de 1,5 m por 5 pés.

Validação: npm run validate aprovado (401 subclasses, 19 de Bárbaro; 401 bundles; 57 testes administrativos e 84 verificações). Build estático aprovado (206 arquivos). A suíte separada test:wiki não concluiu dentro do limite de execução do ambiente; os primeiros 19 testes passaram. Nenhum arquivo do banco da Wiki ou de credenciais foi modificado. Nenhum deploy realizado.

Foundry: exportação individual disponível no site e JSON separado. A automação condicional de Fúria, tamanho, alcance e dano não foi homologada no Foundry real.
