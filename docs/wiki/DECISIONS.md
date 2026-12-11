# Decisões da 6.0.0 — Etapa A

## Classificação avançada · 6.2.0 experimental

- O tipo principal fornece o template. Tipos secundários classificam e participam da busca. Somente o template principal e os campos exclusivos daquela entidade participam da validação obrigatória.
- Campos e tipos podem mudar de nome e ordem conservando seus UUIDs. Alterações de formato com valores históricos são bloqueadas. A remoção de uma opção usada também é recusada. Um administrador pode criar um novo campo e arquivar o anterior para executar a transição explicitamente.
- Arquivar um tipo impede novas associações. Entidades existentes continuam disponíveis e editáveis com aquele tipo. A publicação anterior conserva sua classificação. Campos arquivados deixam o formulário e conservam seus valores nas revisões. Tags arquivadas podem ser removidas de vínculos existentes e deixam de estar disponíveis para novos vínculos. Uma tag presente em uma publicação continua identificando aquele artigo até a próxima revisão que a remova.
- Alterações de rótulo, opções, ordem e associação entram em uma nova publicação pela ação **Publicar**. Restringir a privacidade de um campo e despublicar um alvo de referência têm efeito imediato na leitura. Registros históricos são preservados.
- Os onze conjuntos de atributos sugeridos são instalados por solicitação e identificados pela origem do template e do campo. A reinstalação conserva personalizações. Atributos exclusivos requerem uma entidade com UUID já salvo. Datas de calendários fictícios usam texto curto ou longo.

Na 6.1.1, a navegação usa links nativos entre compêndio, Wiki e Oficina. Os links internos do compêndio continuam identificados para o roteador de fragmentos. A pesquisa e os filtros do catálogo são avaliados no banco antes da paginação para que a contagem cubra o mundo inteiro. A migration de UX acrescenta apenas uma RPC de leitura. [Relatório da interface](IMPLEMENTATION-REPORT-6.1.1.md)

Na 6.1, os dois endpoints reutilizam a sessão existente e delegam a transações RPC as escritas que envolvem múltiplas tabelas. A página individual usa UUID estável na query string e o editor usa texto versionado em JSONB. O desenvolvimento local executa as mesmas funções em PostgreSQL embarcado. [Decisões e contratos da Functional Wiki](IMPLEMENTATION-REPORT-6.1.0.md).

| Decisão | Justificativa e consequência |
| --- | --- |
| Isolar /wiki e manter o frontend modular | Evita conflito com fragmentos do compêndio e rotas do Admin. Retorno por /#/home. Sem link global para a área experimental enquanto desativada. |
| Manter pacote, lock, manifesto e APP_VERSION em 5.70.0 | Validadores da versão estável exigem sincronismo. A identificação da 6.0.0 experimental fica no changelog, na documentação e na branch. Sem release, tag ou mudança no Importer. |
| Duas funções com quatro operações | Separação entre superfície pública e privada. Nove entradas existentes mais duas ficam dentro do limite conservador de 12 sem framework. Conferir o plano real antes de ampliar. |
| Diagnóstico via POST protegido e sem escrita | Testa autorização de comandos e o acesso à tabela, sem criar um CRUD ou expor a configuração. O status público não sonda o banco. |
| Reusar a sessão administrativa | Mantém o cookie, a proteção CSRF e o login existentes. world_members fica para a definição de usuários e escopos. |
| SDK oficial no servidor, somente chaves sb_secret_ | Evita credenciais de banco no frontend e conexões SQL persistentes por função. A instalação aceita a origem padrão do projeto hospedado ou loopback em desenvolvimento. Domínio personalizado demanda revisão. |
| Cinco tabelas iniciais | O recorte permite demonstrar isolamento, privacidade e snapshots. Adiar campos, mídias, classificações, vínculos e membros evita fixar contratos de editores e identidades ainda não definidos. |
| FKs compostas e revisão aprovada imutável | UUID sozinho não prova pertencimento ao mundo. O banco rejeita vínculos cruzados e publicação de um rascunho. |
| PostgreSQL embarcado no teste | Executa SQL e verificações reais de privilégios sem exigir Docker. Não cobre o gateway, PostgREST ou a infraestrutura hospedada. |
| Corrigir a raiz local | O servidor anterior fazia / abrir o Admin. A nova separação permite testar a viagem de volta ao compêndio e preserva /admin e descendentes. |

Reabrir decisões em caso de mudança do contrato do Admin, do plano da Vercel, do modelo de autorização ou dos requisitos editoriais. Registrar impactos e evidências antes de ampliar privilégios.

## 6.0.0 — preparação da Etapa B

O responsável aprovou a interface da Etapa A e antecipou o ciclo editorial básico para a Functional Wiki 6.1.0. A publicação de arquivos usa uma saída estática selecionada e o Preview tem cookie HTTPS próprio. Durante a homologação, o servidor recusa habilitar a Wiki no destino Production. A [homologação](HOMOLOGATION-6.0.0.md) registra os limites de acesso e a evidência exigida para liberar o Preview.
