# Orientações do Grimório Cherno RPG

Leia [o plano](docs/wiki/MASTER-PLAN.md), [as decisões](docs/wiki/DECISIONS.md) e [o relatório](docs/wiki/IMPLEMENTATION-REPORT-6.0.0.md) antes de continuar a Wiki. A Etapa A foi aprovada para preparação da Etapa B. Consulte [a homologação](docs/wiki/HOMOLOGATION-6.0.0.md) para os destinos e as verificações pendentes. A aplicação remota da migration, o deployment de Preview e o início da 6.1.0 dependem da autorização correspondente.

- Confira branch, estado do Git e alterações preexistentes. Preserve o trabalho local. Não faça merge em main, deploy, publicação ou alteração de banco remoto sem autorização específica.
- Use Node 22.x, JavaScript, HTML e CSS do projeto. Mantenha interface e orientação administrativa em pt-BR. Preserve links `#/`, identificadores, dados, contratos e versões dos bundles Foundry.
- Compêndio 5.70.0, Admin Git-backed e Wiki têm ciclos distintos. Os validadores exigem sincronismo de manifest, APP_VERSION, pacote e lock. Evite alterar esses números para identificar uma etapa experimental.
- Wiki em `wiki/`, funções em `api/wiki/`, serviços em `api/_lib/wiki/`. O navegador chama apenas APIs próprias. Nenhuma credencial em HTML, scripts, exemplos, respostas ou logs. Não grave dados da Wiki via Git.
- Reutilize autenticação, sessão e CSRF do Admin. Verifique origem e CSRF em comandos. Separe consultas e projeções públicas das administrativas. Nunca infira permissão de uma chave Supabase. Mock só em desenvolvimento ou teste explícito. Erros reais nunca ativam mock.
- Adicione migrations versionadas, com RLS, grants mínimos e FKs compostas por mundo. Não reescreva migrations já aplicadas. Teste visibilidade, fronteiras entre mundos e regressões. Não invente cânone.
- Execute `npm ci`, `npm run validate`, `npm run test:admin`, `npm run validate:admin`, `npm run test:foundry` e `npm run test:wiki`. Registre o que não pôde rodar e separe falhas anteriores. Não relaxe testes para acomodar regressões.
- Ao mudar escopo, banco, API, segurança ou configuração, atualize os documentos correspondentes em `docs/wiki/` e o changelog. Reconfira o orçamento de funções antes de criar outra entrada pública.
