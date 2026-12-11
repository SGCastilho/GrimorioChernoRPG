# Banco da Wiki

A migration 20261210000100 acrescenta versões a worlds e entities, draft_slug, draft_type_id e draft_revision_id a entities, referências compostas, uma projeção pública e as rotinas de consulta e escrita. A revisão publicada conserva o ponteiro separado do rascunho. As notas permanecem em entity_private_notes. Consulte a [migration incremental](../../supabase/migrations/20261210000100_functional_wiki.sql) e a [auditoria de privilégios](HOMOLOGATION-6.1.0.md).

A [migration inicial](../../supabase/migrations/20261209000100_wiki_foundation.sql) destina-se a um projeto Supabase dedicado, no schema public. É transacional, sem seed, sem DROP e sem substituição de objetos. Nomes ocupados devem interromper a instalação para revisão. Um PostgreSQL sem os papéis do Supabase exige preparação isolada, como no teste PGlite.

## Estruturas ativas

| Tabela | Finalidade e restrições |
| --- | --- |
| worlds | UUID, slug global, nome e descrição públicos apenas quando status for published. Índice parcial por slug. |
| entity_types | Tipo pertencente a um mundo, slug único nele, nome e archived_at. |
| entities | Identidade, mundo, tipo principal do mesmo mundo, slug por mundo, ordem, estado e ponteiro de publicação. Índices de tipo e de catálogo. |
| entity_revisions | Título, resumo e conteúdo JSONB em objeto. Histórico por entidade e criação. Aprovação explícita e imutabilidade após aprovação. |
| entity_private_notes | Corpo separado das revisões. FK por mundo e entidade e índice de consulta. Sem privilégio de leitura pela aplicação. |

Todas usam UUID gerado por gen_random_uuid(), created_at e updated_at com fuso e gatilho de atualização. Slugs usam até 96 caracteres ASCII minúsculos, números e hífens simples internos. Identidade por UUID, nunca pelo rótulo. FKs com ON DELETE RESTRICT impedem remoções em cadeia. Prefira arquivar. A aplicação não recebe DELETE. Qualquer expurgo futuro requer política própria de retenção e recuperação.

## Publicação e isolamento

Os estados de mundos e entidades são draft, published, private e archived. O padrão é draft. O estado de uma entidade é independente do de suas revisões. A entidade publicada exige published_revision_id. Para deixar de publicar, remova o ponteiro e altere o estado na mesma atualização. O histórico permanece.

A FK de publicação verifica world_id, id da entidade, id da revisão e o valor verdadeiro de required_approval gerado pelo banco. Assim, rascunhos e revisões de outra entidade não são publicáveis nesse registro. Um gatilho rejeita edição e exclusão de snapshots aprovados. Para revisar, insira outra linha, mantendo o ponteiro anterior até aprovação explícita. O fluxo completo de aprovação será implementado depois. Para o catálogo futuro, exija também mundo publicado, tipo ativo e referência autorizada. Nunca use a revisão mais recente por data. Metadados de roteamento e classificação devem mudar em transação de publicação se fizerem parte de uma edição em rascunho.

## Classificação por revisão · 6.2.0 experimental

| Relação | Identidade e integridade |
| --- | --- |
| entity_types | UUID por mundo, nomes singular e plural, slug, descrição, ícone permitido, cor hexadecimal, ordem, versão e arquivamento. Cada alteração no template incrementa a versão do tipo. |
| entity_type_fields | UUID estável, FK composta ao tipo, escopo opcional de uma entidade, slug único por escopo, formato, ajuda, opções, valor inicial, ordem, obrigatoriedade, privacidade e arquivamento. Um valor inicial de referência também possui FK ao mundo. |
| revision_types | Uma linha por revisão classificada. Liga revisão, mundo e tipo principal, com nome, slug, ícone e cor capturados. Na instalação, recebe a classificação de cada revisão atualmente publicada. |
| entity_attributes | Um valor por campo e revisão. FKs compostas exigem o tipo da revisão e o campo desse tipo. Uma referência possui coluna UUID com FK à entidade do mesmo mundo. A definição capturada contém rótulo, formato, ordem, arquivamento e privacidade. |
| entity_secondary_types | Uma classificação por revisão e tipo, com nome e slug capturados. As FKs conferem mundo e tipo principal. Uma restrição impede repetir o principal como secundário. |
| tags e entity_tags | Tags com UUID, unicidade por slug e nome normalizado no mundo. Cada par revisão–tag é único e guarda nome, slug e cor do momento da gravação. |

Salvar rascunho ou publicar cria linhas novas na mesma transação da revisão. A publicação valida o template vigente. A aplicação consulta apenas o ponteiro correspondente ao público ou à Oficina. A [migration da 6.2](../../supabase/migrations/20261210000300_advanced_entities.sql) mantém as revisões e os ponteiros existentes.

## Extensões futuras

Todas as novas tabelas terão UUID, datas, RLS e privilégios mínimos. Inclua world_id em cada FK composta dos dois lados das associações. Para tabelas de junção, adicione unicidade da tupla de negócio por mundo. Nenhuma referência a objetos deve depender apenas de IDs dentro do JSONB.

| Estrutura | Colunas e dependências previstas |
| --- | --- |
| world_members | world_id, user_id, papel, estado e unicidade por par. Depende da definição de identidade e de Auth. |
| media_assets e entity_media | Ativo com dono lógico, chave privada de objeto, MIME, tamanho e visibilidade. Vínculo à revisão por função (capa, banner, retrato ou galeria), posição e recorte. O mundo poderá referenciar uma capa por FK composta. |
| relationship_types | world_id, slug, nomes direto e inverso, simetria e regras de autorreferência. |
| entity_relationships | world_id, tipo, origem, destino, descrição, visibilidade e aprovação. FKs compostas para as duas entidades e o tipo. Deduplicar pares simétricos em ordem canônica e validar os dois extremos na leitura. |

Regiões podem começar como entidades do tipo local com hierarquia do mesmo mundo e controle de ciclos. Antes de abrir o editor, versionar também os vínculos e classificações que fazem parte de snapshots. Não conceder acesso genérico ao JSONB sem validar esquema e referências. Consulte [segurança](SECURITY.md).
