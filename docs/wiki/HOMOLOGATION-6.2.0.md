# Homologação · Advanced Entities · 6.2.0 experimental

**Resultado local:** aplicação disponível para aceite na [Oficina](http://127.0.0.1:6100/wiki/gestao.html). A aplicação das três migrations no Supabase dedicado, a verificação pelo PostgREST hospedado e a Vercel Preview estão pendentes.

## Preservação do PGlite

O servidor da porta 6100 foi interrompido para copiar o diretório persistente. O provedor também exportou um arquivo com checkpoint, restaurou esse arquivo em um PGlite separado, conferiu os registros, ensaiou a migration e só então atualizou a base persistente. A sequência das quatro migrations também foi exercitada partindo de um banco de teste limpo.

| Registros na atualização | Antes | Depois |
| --- | ---: | ---: |
| Mundos | 6 | 6 |
| Tipos | 66 | 66 |
| Entidades | 3 | 3 |
| Revisões | 6 | 6 |
| Notas privadas | 0 | 0 |

Além das contagens, o provedor comparou SHA-256 por tabela sobre as colunas anteriores à 6.2, com linhas ordenadas por UUID. As comparações coincidiram no ensaio e na atualização da base. Três revisões publicadas receberam a classificação inicial. As entidades da base persistente foram usadas apenas para conferência de leitura.

Os backups locais ficam junto ao diretório de dados em `%LOCALAPPDATA%\GrimorioChernoRPG\`. A cópia offline é `wiki-610-local.pre-620-offline-20261210-190258`. O arquivo restaurado durante o ensaio é `wiki-610-local.pre-620-1796940181463.tar.gz`. Ambos contêm dados do responsável e ficam fora do Git. Para reabrir o estado anterior, pare o servidor, copie a cópia offline para um **novo diretório** e aponte a 6.1.1 para ele com `WIKI_LOCAL_DATA_DIR`. Preserve o diretório 6.2 para conferir alterações posteriores.

## Verificações locais

| Comando ou ensaio | Resultado |
| --- | --- |
| Baseline da 6.1.1 com Node 22.23.5 | Instalação com `npm ci`, validadores, testes, Chrome e build aprovados antes das mudanças |
| `npm run validate` | Aprovado |
| `npm run test:admin` | 57 testes aprovados |
| `npm run validate:admin` | 84 verificações, zero erros e zero avisos |
| `npm run test:foundry` | Aprovado |
| `npm run test:wiki` | 31 testes aprovados. Incluem migrations, nove formatos, campos obrigatórios, proteção dos dados privados, filtros, concorrência, isolamento entre mundos e persistência entre processos |
| `npm run test:wiki:browser` | Fluxo editorial e de classificação aprovado no Chrome. Ficha conferida em celular, notebook e desktop |
| `npm run build:static` | 205 arquivos distribuíveis |
| API e páginas locais após reinício | Admin, Oficina, Wiki, mundos, catálogo e artigo responderam HTTP 200. A configuração administrativa sem sessão respondeu HTTP 401 |

A auditoria em PostgreSQL conferiu as permissões de tabela e coluna, RLS, ausência de políticas permissivas, as rotinas executáveis pelos papéis da aplicação e o caminho de resolução de nomes. Os testes pela API verificaram que tornar um campo privado ou despublicar uma entidade referenciada restringe imediatamente a resposta pública. Uma sessão administrativa recebeu a mesma resposta pública da sessão anônima. [Consulta de auditoria](../../tools/wiki-advanced-grants.sql)

## Supabase dedicado · 11 de dezembro de 2026

A CLI autenticada confirmou o nome `grimorio-cherno-wiki-dev` e a referência `lbyubauckdrggnleqctb`. O histórico exibiu somente `20261209000100` na coluna remota. O dry-run com referência explícita e `--skip-vault` selecionou, nesta ordem:

1. `20261210000100_functional_wiki.sql`
2. `20261210000200_wiki_catalog_filters.sql`
3. `20261210000300_advanced_entities.sql`

As listas de seeds e roles vieram vazias. SHA-256 do arquivo local da [migration 6.2](../../supabase/migrations/20261210000300_advanced_entities.sql): `5F67B7E95DD0ABECB581F978A81A3D4D2D4F765A678A0AE3571441C60F37BB88`. O dry-run identifica as pendências. A execução do SQL e o ensaio de preservação desta entrega ocorreram no PostgreSQL local.

## Procedimento de homologação remota pendente

1. Confirmar destino, histórico, backup e versões dos arquivos. Repetir a simulação e conferir a ordem das três migrations.
2. Obter autorização específica para aplicação no projeto dedicado. Depois da aplicação autorizada, conferir o histórico e executar as auditorias de grants da fundação, da Wiki editorial e da 6.2.
3. Verificar as rotas do backend em modo Supabase, a sessão e o CSRF. Em carga fictícia autorizada, repetir o fluxo de criação, classificação, publicação, edição de rascunho, restrição de privacidade e despublicação de um alvo de referência. Conferir as leituras com sessão anônima e administrativa.
4. Para o Preview, confirmar separadamente o projeto Vercel, o ambiente, a branch, as variáveis e a autorização de implantação. Validar cookies HTTPS, roteamento, catálogo e Oficina pela URL do Preview.
