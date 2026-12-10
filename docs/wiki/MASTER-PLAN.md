# Worldbuilding Update · Plano da Wiki

A etapa de desenvolvimento atual é a [Functional Wiki 6.1.0 experimental](IMPLEMENTATION-REPORT-6.1.0.md). A fundação foi preservada na branch 6.0.0. A aplicação remota da nova migration e o Preview aguardam os passos de [homologação](HOMOLOGATION-6.1.0.md).

## Destino

Permitir ao administrador manter mundos, publicar histórias e organizar vínculos pela interface. Alterações de conteúdo da Wiki devem chegar ao leitor pelas APIs do Grimório, sem commit ou novo build. O compêndio de D&D e o Foundry seguem seus contratos atuais. A inspiração funcional no WorldCraft se limita à organização de navegação, seleção de mundo, catálogo e edição.

## Entrega atual

**6.0.0 — Wiki Foundation — Etapa A** inclui página experimental, leitura de mundos, diagnóstico autenticado, controle de acesso, repositórios, primeira migration, testes e instruções. A Wiki vem desligada. A Etapa A termina com validação local e revisão do responsável. Não há autorização para lançar, executar SQL remoto ou iniciar a versão seguinte.

## Modelo de produto futuro

A revisão da Etapa A autorizou a preparação da homologação na Etapa B. A 6.1.0 Functional Wiki reúne o primeiro ciclo editorial completo e o catálogo público. Antes de publicar, validar o documento por esquema e referências, conferir a versão de base e trocar a revisão aprovada e seus metadados em uma única transação. Alterações de nome, slug, resumo e tipo em rascunho só poderão aparecer em URLs, filtros e buscas após a aprovação. Consulte o [roadmap](ROADMAP.md) e o [registro da homologação](HOMOLOGATION-6.0.0.md).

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
