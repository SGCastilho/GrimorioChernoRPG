# Roadmap da Worldbuilding Update

| Versão | Entrega | Critério para avançar |
| --- | --- | --- |
| 6.0.0 A · Wiki Foundation | Arquitetura, leitura de mundos, página inicial, migration e testes locais | Revisão da branch e do relatório pelo responsável |
| 6.0.0 B · Homologação da fundação | Após autorização, validar Supabase real de homologação, grants, RLS, Data API, cookies, roteamento e build Vercel isolado | Evidências, plano de reversão e aceite explícito |
| 6.1.0 · Functional Wiki (prévia local implementada; homologação pendente) | CRUD básico de mundos, criação de tipos, entidades e rascunhos, publicação, catálogo, busca, filtros e páginas públicas | Supabase e Preview homologados; resultados, contagens e erros não denunciam itens ocultos |
| 6.2.0 · Advanced Entities | Gestão avançada de tipos, classificações, atributos dinâmicos e tags | Validação de referências e autorização por mundo |
| 6.3.0 · Advanced Editor | Editor estruturado, após avaliar Tiptap, sanitização e evolução do esquema | Rascunhos não alteram a versão publicada |
| 6.4.0 · Media Library | Storage privado, capas, retratos, banners e galerias | Verificação de formato, acesso, recorte e expiração de URLs |
| 6.5.0 · Publishing and Security | Aprovação, notas secretas, histórico e restauração | Transações, auditoria e testes contra vazamento |
| 6.6.0 · Entity Connections | Relações personalizadas, direcionais, simétricas e privadas | Validar origem, destino e visibilidade nos dois sentidos |
| 6.7.0 · Wiki Stable Release | Homologação final, desempenho, acessibilidade e lançamento | Aprovação e operação com monitoramento e recuperação |

A segurança acompanha todas as entregas. Antes de existir fluxo editorial, o catálogo só pode ler versões explicitamente aprovadas. Genealogia, mapas, calendários, campanhas, IA, contas de jogadores e integração direta com Foundry estão fora da Etapa A. Nenhuma etapa autoriza automaticamente a seguinte.
