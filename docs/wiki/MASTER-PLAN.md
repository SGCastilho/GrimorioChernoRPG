# Worldbuilding Update · Plano da Wiki

## Destino

Permitir ao administrador manter mundos, publicar histórias e organizar vínculos pela interface. Alterações de conteúdo da Wiki devem chegar ao leitor pelas APIs do Grimório, sem commit ou novo build. O compêndio de D&D e o Foundry seguem seus contratos atuais. A inspiração funcional no WorldCraft se limita à organização de navegação, seleção de mundo, catálogo e edição.

## Entrega atual

**6.0.0 — Wiki Foundation — Etapa A** inclui página experimental, leitura de mundos, diagnóstico autenticado, controle de acesso, repositórios, primeira migration, testes e instruções. A Wiki vem desligada. A Etapa A termina com validação local e revisão do responsável. Não há autorização para lançar, executar SQL remoto ou iniciar a versão seguinte.

## Modelo de produto futuro

- Vários mundos com nome, descrição, slug, capa, regiões e seleção ativa. A seleção nunca autoriza acesso. Cada consulta de conteúdo resolve o mundo e sua visibilidade antes dos objetos filhos.
- Tipos iniciais planejados incluem personagem, divindade, local, organização, criatura, item, evento, conceito, raça, resumo de sessão e rota. O administrador poderá criar tipos e campos sem editar código. Uma entidade terá um tipo principal e classificações secundárias.
- Campos curtos e longos, números, datas, seleção simples e múltipla, booleanos e referências terão validação server-side. Conteúdo estruturado, mídias, links, tags, ordem, notas e versões terão autorização própria.
- Somente versões aprovadas de objetos publicados podem participar de resultados, filtros e contagens. A autoria permanece separada do leitor. A identidade administrativa inicial é a do Grimório Admin. Supabase Auth é uma possibilidade futura.
- Conexões poderão ser direcionais ou simétricas, inclusive com nomes inversos, descrição e privacidade. Exemplos incluem mestre/discípulo, membro/organização e inimigos mútuos.

## Índice de continuidade

| Para decidir ou consultar | Documento |
| --- | --- |
| Base e desvios observados | [Auditoria](AUDIT-6.0.0.md) |
| Limites de cada versão | [Roadmap](ROADMAP.md) |
| Fluxos e contratos HTTP | [Arquitetura](ARCHITECTURE.md) |
| Tabelas e dependências futuras | [Banco](DATABASE-SCHEMA.md) |
| Interface, estados e acessibilidade | [Design](DESIGN-SYSTEM.md) |
| Autorizações e ameaças | [Segurança](SECURITY.md) |
| Operação local e futura homologação | [Configuração](SETUP.md) |
| Motivos das escolhas | [Decisões](DECISIONS.md) |
| Entrega e evidências | [Relatório](IMPLEMENTATION-REPORT-6.0.0.md) |
