# Sankei · Blood Moon 0.2.0 — integração ao Grimório

Base: ZIP GrimorioChernoRPG(5), Wiki 6.2.0. Não inclui credenciais, banco de dados, node_modules nem conteúdo do Caminho do Gigante.

1. Faça backup e confira se os arquivos de integração não foram alterados desde a 6.2.0. Se houver divergências, peça ao Codex para mesclar os arquivos sem sobrescrever alterações novas.
2. Extraia este ZIP na raiz do Grimório (onde está package.json).
3. No PowerShell, na raiz do Grimório, execute `node tools/build-sankei.mjs` (Node 22.12+; internet para baixar dependências npm).
4. Reinicie o servidor habitual e entre na Wiki. O card **Jogar agora** abre o jogo em outra aba; **Jogar Sankei** também aparece no menu compartilhado. O endereço é `/games/sankei/index.html`.
5. Execute `node --test tests/wiki/sankei-integration.test.mjs` e `npm run build:static`.

A Vercel usa o build estático existente, que agora compila Sankei automaticamente caso a distribuição ainda não exista. Apenas o resultado compilado, os assets e as licenças são publicados. Não é necessário outro backend, banco ou função serverless. Os fontes do jogo ficam em games-src/sankei. Em atualizações, substitua os fontes e rode novamente node tools/build-sankei.mjs. O pacote contém os insumos de build; mantenha o ZIP original para ferramentas, referências, testes e documentação completa do jogo.

O progresso do jogo usa localStorage e pertence à origem (protocolo, host e porta), não ao Supabase. Para trazer progresso de outro endereço, use exportação/importação nas configurações do jogo.

A compilação real não pôde ser executada neste ambiente por indisponibilidade de DNS do registro npm. Testes de integração estática estão incluídos; valide a partida no navegador após compilar. Não houve deploy ou alteração do banco.
