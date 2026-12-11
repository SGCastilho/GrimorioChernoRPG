# Roadmap da Worldbuilding Update

| Versão | Entrega | Critério para avançar |
| --- | --- | --- |
| 6.0.0 A · Wiki Foundation | Arquitetura, leitura de mundos, página inicial, migration e testes locais | Revisão da branch e do relatório pelo responsável |
| 6.0.0 B · Homologação da fundação | Após autorização, validar Supabase real de homologação, grants, RLS, Data API, cookies, roteamento e build Vercel isolado | Evidências, plano de reversão e aceite explícito |
| 6.1.0 · Functional Wiki | Cadastro, edição e publicação de mundos, cadastro dos tipos iniciais, criação e edição de entidades no Admin, editor básico, rascunhos, publicação e despublicação. Catálogo público em cartões e lista, pesquisa básica, filtros por tipo e páginas individuais. Persistência real no Supabase. | Publicação transacional e controle de concorrência. Validação estrita do conteúdo e isolamento de metadados em rascunho. |
| 6.1.1 · Unified Interface & UX | Navegação integrada, grupo de classes recolhível, catálogo público refinado e Oficina com painel contextual e filtros globais | Revisão local em três larguras, preservação dos registros e homologação das migrations e do Preview |
| 6.2.0 experimental · Advanced Entities | Tipos e templates por mundo, atributos por revisão, classificações secundárias, tags e filtros combinados. [Entrega local](IMPLEMENTATION-REPORT-6.2.0.md) | Aceite do responsável, migrations no Supabase de homologação e Vercel Preview. [Situação](HOMOLOGATION-6.2.0.md) |
| 6.3.0 · Advanced Editor | Editor estruturado, após avaliar Tiptap, sanitização e evolução do esquema | Rascunhos não alteram a versão publicada |
| 6.4.0 · Media Library | Storage privado, capas, retratos, banners e galerias | Verificação de formato, acesso, recorte e expiração de URLs |
| 6.5.0 · Publishing and Security | Aprovação, notas secretas, histórico e restauração | Transações, auditoria e testes contra vazamento |
| 6.6.0 · Entity Connections | Relações personalizadas, direcionais, simétricas e privadas | Validar origem, destino e visibilidade nos dois sentidos |
| 6.7.0 · Wiki Stable Release | Homologação final, desempenho, acessibilidade e lançamento | Aprovação e operação com monitoramento e recuperação |

Na 6.1.0, publicar em uma transação que confira a revisão de base, valide o documento e as referências por mundo e avance o ponteiro aprovado junto com seus metadados públicos. Em conflito, rejeitar o salvamento concorrente e preservar a versão aprovada. Testar explicitamente slug, título, resumo, tipo, URLs, contagens e pesquisa durante a edição de um rascunho.

A segurança acompanha todas as entregas. Antes de existir fluxo editorial, o catálogo só pode ler versões explicitamente aprovadas. Genealogia, mapas, calendários, campanhas, IA, contas de jogadores e integração direta com Foundry estão fora da Etapa A. Nenhuma etapa autoriza automaticamente a seguinte.
