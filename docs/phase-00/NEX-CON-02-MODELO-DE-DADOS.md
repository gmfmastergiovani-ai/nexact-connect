# NEX-CON-02 — Modelo Oficial de Dados

Status: aprovado como modelo lógico inicial  
Versão: 1.0.0  
Data-base: 2026-08-02  
Escopo: modelagem; não constitui schema físico ou migration

## 1. Visão geral

O modelo adota PostgreSQL como sistema de registro transacional, NEXACT Cloud para objetos binários, índice de busca como projeção reconstruível, cache como dado efêmero e broker para eventos. Cada módulo é dono de suas tabelas lógicas. Referências entre módulos usam IDs e contratos; consistência transversal ocorre por caso de uso ou evento, sem leitura direta indiscriminada.

Princípios: UUIDs não sequenciais, tenant explícito, normalização no núcleo, histórico para mudanças relevantes, soft delete seletivo, timestamps UTC, dados localizáveis separados, integridade forte dentro do agregado e minimização de dados pessoais.

## 2. Estratégia de persistência

| Necessidade | Tecnologia lógica recomendada | Razão |
|---|---|---|
| Estado transacional | PostgreSQL compatível | ACID, integridade, índices e particionamento |
| Arquivos/binários | NEXACT Cloud/object storage | Escala, lifecycle, CDN e versionamento |
| Cache/sessão efêmera | Cache distribuído | Baixa latência e TTL |
| Busca textual/semântica | Índice derivado | Consulta especializada e reconstruível |
| Eventos | Broker + outbox relacional | Desacoplamento com publicação confiável |
| Analytics | Lake/warehouse derivado | Isolar OLAP do tráfego transacional |

Alta disponibilidade exige replicação síncrona na região, réplicas de leitura e failover exercitado. Backups são criptografados, com PITR. RPO/RTO serão definidos por classe: identidade de vínculo, autorização e conteúdo exigem classe crítica; analytics é reconstruível. Restaurações devem ser testadas periodicamente.

Particionamento inicial é evitado até métricas justificarem, exceto tabelas naturalmente crescentes (`messages`, `audit_events`, `outbox_events`, `notification_deliveries`) preparadas por tempo e/ou workspace. Sharding futuro usa célula/região do workspace; não usa `user_id`, pois um usuário pode atuar em vários tenants.

## 3. Catálogo de entidades — 61 entidades

Todas as entidades persistentes possuem `id`, `created_at` e, quando mutáveis, `updated_at`. Campos abaixo são os diferenciais mínimos, não uma definição física completa.

### Identidade e perfil — 4

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `user_profiles` | Perfil local mínimo | `nexact_subject_id` único, nome, locale, timezone, status |
| `user_preferences` | Preferências gerais | user 1:1, tema, acessibilidade, privacidade |
| `user_devices` | Dispositivos conhecidos | user N:1, fingerprint opaco, plataforma, trust/status, last_seen |
| `external_identities` | Referências federadas | user N:1, issuer, subject, status; sem credenciais |

### Organizações — 7

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `organizations` | Empresa/instituição | nome, slug, tipo, país, status |
| `organization_memberships` | Vínculo pessoa-organização | org/user, status, início/fim |
| `departments` | Estrutura departamental | org, parent opcional, nome |
| `positions` | Cargo/função organizacional | org, nome, descrição |
| `teams` | Equipe reutilizável | org, nome, status |
| `team_memberships` | Participação em equipe | team, organization_membership, papel |
| `organization_domains` | Domínio verificado | org, domain, verification/status |

### Workspaces e autorização — 7

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `workspaces` | Fronteira colaborativa | nome, slug, owner, region, plan, status |
| `workspace_memberships` | Participação | workspace/user/org opcional, status, expires_at |
| `roles` | Papel base ou customizado | workspace opcional, code, scope, immutable |
| `permissions` | Ação granular | resource_type, action, condition_schema |
| `role_permissions` | Concessão papel-permissão | role/permission, effect |
| `membership_roles` | Atribuição com escopo | membership/role, resource_type/id, expires_at |
| `workspace_invitations` | Convite rastreável | workspace, inviter, destinatário normalizado/hash, expiry, status |

### Projetos — 5

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `projects` | Unidade de trabalho | workspace, code, nome, status, owner, datas |
| `project_memberships` | Participação explícita | project, workspace_membership, papel/estado |
| `project_status_history` | Mudanças de status | project, de/para, actor, reason, timestamp |
| `project_links` | Relações com artefatos externos | project, provider, external_type/id, metadata |
| `project_milestones` | Marcos de alto nível | project, título, due_at, status |

Situação NEX-CON-26: `projects`, `project_memberships`, `project_metadata` e `project_status_history` estão implementadas. Project preserva UUID e Workspace; código é único apenas no Workspace; classificação usa tipo, disciplina principal e relacionadas; responsável precisa pertencer ao Workspace; archive é lógico. `project_links`/Cloud Root operacional e milestones permanecem evolução posterior.

Situação NEX-CON-27: `workspace_invitations`, `workspace_teams`, `workspace_team_memberships` e `project_team_participations` foram adicionadas. `workspace_memberships` e `project_memberships` ganharam lifecycle, origem administrativa, capabilities derivadas e revogação lógica. Visibilidade de Project foi consolidada em `workspace` e `restricted`; a migration converte `private` legado em `restricted` e preserva IDs.

Situação NEX-CON-28: `project_resource_bindings` relaciona Project a `cloud_space`, `cloud_root`, `group`, `conversation` e futuras aplicações. Unicidade por tipo no Project e por identidade do recurso impede duplicação e cross-binding. `cloud_spaces.scope_type = project` e `cloud_folders.folder_type = project_root` formalizam a raiz sem path físico; `projects.cloud_root_folder_id` permanece ponte compatível.

### Comunidades — 1 implementada + 4 planejadas

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `communities` | Espaço temático independente | UUID, owner/contexto confiável, tenant opcional, nome normalizado, slug único, descrição, categoria mínima, idioma, visibility, lifecycle, trust status, refs Cloud, regras, metadata, version/timestamps |
| `community_categories` | Taxonomia hierárquica planejada para NEX-CON-23 | parent opcional, slug, nomes localizados, status, position |
| `community_memberships` | Participação planejada para NEX-CON-21 | community/user, role/capabilities, status, joined_at |
| `community_moderators` | Escopo de moderação planejado para NEX-CON-21 | community/membership, scope, expires_at |
| `moderation_actions` | Decisão de moderação planejada para NEX-CON-21 | community, actor, target, action, reason, status |

### Conversas e mensagens — 9

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `conversations` | DM, grupo ou canal | workspace/context, type, title, status |
| `conversation_participants` | Participantes | conversation/user, role, joined/left, last_read_seq |
| `messages` | Unidade de mensagem | conversation, sender, sequence, body/document, reply_to, edited_at, deleted_at |
| `message_revisions` | Histórico de edição | message, revision_no, body snapshot/diff, editor, reason |
| `message_reactions` | Reação única por usuário/tipo | message/user, reaction_code |
| `message_mentions` | Menção resolvida | message, target_type/id, offsets opcionais |
| `message_attachments` | Referência mensagem-arquivo | message, file_version, caption, position |
| `conversation_read_states` | Cursor de leitura | conversation/user, last_read_sequence, read_at |
| `message_receipts` | Entrega quando requerida | message/user/device opcional, status, timestamp |

### Arquivos — 6

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `files` | Identidade lógica | workspace, owner, current_version, classification, status |
| `file_versions` | Versão imutável | file, version_no, cloud_object_id, hash, mime, size, scan_status |
| `file_references` | Vínculo contextual | file, target_type/id, label, created_by |
| `file_permissions` | Exceção explícita | file/version, subject, permission, effect, expiry |
| `file_shares` | Compartilhamento controlado | file/version, creator, token_hash, expiry, limits, revoked_at |
| `file_processing_jobs` | Inspeção/preview/indexação | version, kind, status, attempts, result metadata |

### Notificações — 3

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `notifications` | Notificação lógica | user, workspace, type, actor, object ref, read_at |
| `notification_preferences` | Regra por usuário/escopo | user, scope/type/channel, enabled, schedule |
| `notification_deliveries` | Tentativas multicanal | notification, channel, provider_ref, status, attempts |

### Auditoria — 3

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `audit_events` | Trilha imutável | tenant, actor, action, resource, outcome, origin, device, IP class, context |
| `security_events` | Sinais de segurança | subject, category, severity, risk, correlation, status |
| `data_access_logs` | Acessos sensíveis/exportações | actor, data_subject/resource, purpose, legal_basis, outcome |

### Inteligência artificial — 4

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `ai_requests` | Solicitação governada | user, workspace, purpose, provider/model alias, status |
| `ai_context_items` | Referência a contexto autorizado | request, resource_type/id/version, permission_snapshot/ref |
| `ai_generations` | Resultado e metadados | request, output_ref/redacted content, safety status, latency |
| `ai_usage_records` | Consumo e custo | request, units/tokens, price basis, tenant, timestamp |

### Administração — 3

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `admin_assignments` | Papel administrativo | user, role, scope, approved_by, expiry |
| `global_settings` | Configuração versionada | key, value/schema, version, changed_by |
| `feature_flags` | Rollout controlado | key, rules, status, owner, expiry/review_at |

### Plataforma e integração — 5

| Entidade | Propósito | Campos/relações essenciais |
|---|---|---|
| `outbox_events` | Publicação transacional | aggregate, event_type/version, payload, occurred/published |
| `inbox_receipts` | Deduplicação de consumidores | consumer, event_id, processed_at, outcome |
| `integration_connections` | Conexão autorizada | workspace/org, provider, scopes, status, credential_ref |
| `webhook_subscriptions` | Assinatura de eventos | connection, endpoint, event types, secret_ref, status |
| `webhook_deliveries` | Entrega e retry | subscription/event, attempt, response class, next_attempt |

## 4. Relacionamentos e cardinalidades

Regras globais:

- Organização N:M usuário por `organization_memberships`.
- Workspace N:M usuário por `workspace_memberships`; o vínculo pode referenciar uma organização.
- Workspace 1:N projetos, conversas, arquivos e integrações.
- Projeto N:M membros do workspace; nenhum membro de projeto existe fora do workspace.
- Conversa N:M usuários; conversa 1:N mensagens; mensagem 1:N revisões/anexos/menções.
- Arquivo 1:N versões e referências; versão aponta a exatamente um objeto do Cloud.
- Papel N:M permissão; membership N:M papel com escopo e validade.
- Eventos de auditoria referenciam recursos de forma polimórfica controlada e não possuem cascade delete.

Implementação NEX-CON-25: `workspace_contexts` foi promovida com lifecycle, slug, idioma, timezone, settings e versionamento; `workspace_memberships` mantém a audiência mínima e `workspace_preferences` registra o contexto ativo. A migration `0025` preserva todos os IDs e faz backfill idempotente do owner. Membership, convites e herança completos permanecem no NEX-CON-27.

Obrigatoriedade e deleção:

- Recursos colaborativos exigem workspace salvo exceções documentadas (perfil e DM pessoal).
- FK internas ao mesmo módulo têm integridade física; referências entre módulos são validadas por aplicação e reconciliadas.
- `RESTRICT` é padrão para exclusão de pais; `CASCADE` apenas em componentes sem significado independente.
- Dados regulatórios/auditoria não são apagados por cascade.

## 5. Chaves e identificadores

- PK: UUID v7 ou identificador UUID temporal equivalente gerado pela aplicação; nunca contém significado.
- IDs públicos: UUID opaco ou `public_id` aleatório; slugs são localizadores mutáveis, não identidade.
- FK: mesmo tipo da PK; inclui tenant na validação/índice quando previne cruzamento.
- Identidades externas: par `(issuer, subject)`; e-mail nunca é identidade primária.
- Sequência de mensagens: monotônica por conversa para ordenação estável, além do UUID global.
- Chaves naturais importantes recebem unique constraints escopadas e normalizadas.

## 6. Estratégia de índices

| Entidade/consulta | Índice lógico |
|---|---|
| usuário por NEXACT ID | unique `(issuer, subject)` / `nexact_subject_id` |
| membros ativos | `(workspace_id, status, user_id)` e unique ativo |
| projetos | `(workspace_id, status, updated_at desc)`; code único por workspace |
| mensagens recentes | `(conversation_id, sequence desc)` incluindo sender/status necessários |
| replies | `(reply_to_message_id, created_at)` parcial para não nulos |
| busca textual | índice externo por documento e ACL tokens/version; banco apenas lookup |
| arquivos | `(workspace_id, status, updated_at)` e hash/tamanho para reconciliação |
| notificações não lidas | parcial `(user_id, created_at desc)` onde `read_at is null` |
| auditoria | `(workspace_id, occurred_at desc)`, `(actor_id, occurred_at)` e recurso |
| outbox pendente | parcial `(occurred_at)` onde `published_at is null` |
| expirações | índices parciais em `expires_at` para memberships, shares e invites ativos |

Todo índice novo exige consulta-alvo, seletividade, custo de escrita e evidência por plano. Índices não substituem autorização.

## 7. Estratégia de crescimento

- Particionar mensagens por hash de conversa/célula e faixa de tempo quando tamanho/maintenance exigir.
- Particionar auditoria, deliveries e outbox por tempo, com lifecycle automatizado.
- Arquivar conversas inativas em storage de menor custo mantendo catálogo e recuperação governada.
- Comprimir conteúdo histórico e snapshots; não comprimir indiscriminadamente linhas quentes.
- Sharding por célula/região do workspace preserva co-localidade; catálogo global roteia requests.
- Separar read models de caixas de entrada, contagens e busca; reconstruí-los de fontes/eventos.
- Aplicar quotas e backpressure a arquivos, webhooks, IA e fan-out.

## 8. Versionamento

- Arquivo: `file_versions` imutável; `files.current_version_id` é ponteiro validado.
- Mensagem: conteúdo corrente em `messages`; revisões imutáveis com razão e ator. Soft delete produz tombstone.
- Projeto: mudanças de estado em `project_status_history`; demais alterações relevantes também auditadas.
- Configuração: `global_settings.version` e evento de mudança; concorrência otimista.
- Documento técnico futuro: identidade lógica + versões imutáveis e relações de revisão/aprovação.
- APIs/eventos: schema version explícita; leitores tolerantes a adições.

## 9. Histórico

Histórico de domínio registra mudanças relevantes, não snapshots de todas as linhas. Auditoria comprova quem fez o quê; histórico de negócio permite reconstruir estado significativo; observabilidade diagnostica operação. Esses três propósitos não devem ser fundidos.

Retenção é por classe e finalidade. Legal hold suspende descarte. Correções de dados preservam evento corretivo e aprovação. Temporalidade completa será aplicada apenas onde necessária.

## 10. Auditoria

Cada evento contém: ID, instante UTC, tenant/workspace, actor type/id, ação, recurso type/id, origem, client/device, correlation/causation ID, resultado, motivo/código e contexto redigido. IP pode ser truncado/tokenizado conforme finalidade. Payloads não armazenam tokens, senhas ou corpo integral desnecessário.

Eventos mínimos: login/sessão, mudanças de membros/papéis, acesso/exportação sensível, compartilhamento, exclusão/restauração, administração, política, integração, moderação e ações de IA relevantes.

## 11. Segurança, LGPD e ciclo de vida

- Criptografia em trânsito e repouso; chaves gerenciadas fora do banco.
- Classificação em metadados de arquivo/workspace e políticas de acesso/retention.
- Dados pessoais minimizados; atributos do NEXACT ID não são replicados sem propósito.
- Campos de alto risco podem usar criptografia de aplicação/tokenização.
- Exclusão lógica apenas quando recuperação/auditoria justificarem; anonimização ou hard delete após prazo e obrigações.
- Solicitações do titular atravessam catálogo de dados, exportação, correção, restrição e eliminação por workflow auditado.
- Backups expiram por política; exclusão em backup ocorre por envelhecimento seguro, documentado ao titular.

## 12. Performance

- Paginação por cursor estável, nunca offset em feeds grandes.
- Evitar N+1 com loaders/queries do módulo; limites obrigatórios.
- Contadores e timelines de alto volume são projeções eventual-consistent.
- Escrita de mensagem mantém transação curta: mensagem + relações essenciais + outbox.
- Processamento de preview, vírus, indexação, notificações e IA é assíncrono.
- Pool e budgets de consulta por workload; analytics fora do primário.
- Observação por queries lentas, cardinalidade, bloat, replica lag e fila.

## 13. Escalabilidade e disponibilidade

Escala vertical inicial e horizontal na aplicação precedem sharding. Réplicas servem leituras tolerantes a atraso; autorização crítica consulta fonte consistente ou usa snapshot com invalidação segura. Cada célula contém banco, cache e workers de tenants atribuídos. Catálogos globais mantêm roteamento mínimo e não concentram conteúdo.

## 14. Integração com o ecossistema

Referências externas usam `provider`, `external_type`, `external_id`, versão e metadados mínimos. `integration_connections` guarda `credential_ref`, nunca segredo. NEXACT ID é referenciado pelo sujeito; Cloud pelo object ID; CAD por artefato/versão; Partner Hub e Marketplace por recursos versionados. Eventos externos passam pela inbox deduplicada.

## 15. Convenções oficiais

- Tabelas/colunas em `snake_case`, plural para tabelas, inglês no schema.
- UUID, `timestamptz` UTC, códigos monetários ISO 4217, países ISO 3166 e locale BCP 47.
- Valores humanos localizados em estruturas/tabelas próprias; não criar uma coluna por idioma.
- `created_at`, `updated_at`, `deleted_at` quando aplicável; ator em histórico/auditoria.
- Status por enum lógico/constraint controlada; mudanças exigem compatibilidade.
- JSON somente para metadata extensível validada, snapshots e payloads versionados; não ocultar relações centrais.
- Soft delete não é padrão universal e sempre exige filtro seguro e política de purge.
- Concorrência otimista por `version`/ETag em agregados sujeitos a edição concorrente.

## 16. Diagramas

### DER simplificado

```mermaid
erDiagram
  USER_PROFILE ||--o{ WORKSPACE_MEMBERSHIP : participates
  ORGANIZATION ||--o{ ORGANIZATION_MEMBERSHIP : has
  ORGANIZATION_MEMBERSHIP }o--|| USER_PROFILE : links
  WORKSPACE ||--o{ WORKSPACE_MEMBERSHIP : contains
  WORKSPACE ||--o{ PROJECT : owns
  WORKSPACE ||--o{ CONVERSATION : owns
  WORKSPACE ||--o{ FILE : owns
  PROJECT ||--o{ PROJECT_MEMBERSHIP : includes
  CONVERSATION ||--o{ MESSAGE : contains
  MESSAGE ||--o{ MESSAGE_ATTACHMENT : references
  FILE ||--o{ FILE_VERSION : versions
  FILE_VERSION ||--o{ MESSAGE_ATTACHMENT : attached
  WORKSPACE ||--o{ AUDIT_EVENT : scopes
```

### DER completo — identidade, organização e autorização

```mermaid
erDiagram
  USER_PROFILES ||--|| USER_PREFERENCES : has
  USER_PROFILES ||--o{ USER_DEVICES : uses
  USER_PROFILES ||--o{ EXTERNAL_IDENTITIES : maps
  USER_PROFILES ||--o{ ORGANIZATION_MEMBERSHIPS : holds
  ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : contains
  ORGANIZATIONS ||--o{ DEPARTMENTS : structures
  ORGANIZATIONS ||--o{ POSITIONS : defines
  ORGANIZATIONS ||--o{ TEAMS : owns
  TEAMS ||--o{ TEAM_MEMBERSHIPS : contains
  ORGANIZATION_MEMBERSHIPS ||--o{ TEAM_MEMBERSHIPS : joins
  ORGANIZATIONS ||--o{ ORGANIZATION_DOMAINS : verifies
  WORKSPACES ||--o{ WORKSPACE_MEMBERSHIPS : contains
  USER_PROFILES ||--o{ WORKSPACE_MEMBERSHIPS : joins
  WORKSPACE_MEMBERSHIPS ||--o{ MEMBERSHIP_ROLES : receives
  ROLES ||--o{ MEMBERSHIP_ROLES : assigned
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : included
  WORKSPACES ||--o{ WORKSPACE_INVITATIONS : issues
```

### DER completo — colaboração e conteúdo

```mermaid
erDiagram
  WORKSPACES ||--o{ PROJECTS : owns
  PROJECTS ||--o{ PROJECT_MEMBERSHIPS : contains
  PROJECTS ||--o{ PROJECT_STATUS_HISTORY : records
  PROJECTS ||--o{ PROJECT_LINKS : references
  PROJECTS ||--o{ PROJECT_MILESTONES : plans
  WORKSPACES ||--o{ CONVERSATIONS : owns
  CONVERSATIONS ||--o{ CONVERSATION_PARTICIPANTS : includes
  CONVERSATIONS ||--o{ MESSAGES : contains
  MESSAGES ||--o{ MESSAGE_REVISIONS : revises
  MESSAGES ||--o{ MESSAGE_REACTIONS : receives
  MESSAGES ||--o{ MESSAGE_MENTIONS : includes
  MESSAGES ||--o{ MESSAGE_ATTACHMENTS : has
  CONVERSATIONS ||--o{ CONVERSATION_READ_STATES : tracks
  MESSAGES ||--o{ MESSAGE_RECEIPTS : delivers
  WORKSPACES ||--o{ FILES : owns
  FILES ||--o{ FILE_VERSIONS : versions
  FILES ||--o{ FILE_REFERENCES : links
  FILES ||--o{ FILE_PERMISSIONS : restricts
  FILES ||--o{ FILE_SHARES : shares
  FILE_VERSIONS ||--o{ FILE_PROCESSING_JOBS : processes
  FILE_VERSIONS ||--o{ MESSAGE_ATTACHMENTS : attaches
```

### DER completo — comunidade, operação e plataforma

```mermaid
erDiagram
  COMMUNITIES ||--o{ COMMUNITY_CATEGORIES : organizes
  COMMUNITIES ||--o{ COMMUNITY_MEMBERSHIPS : includes
  COMMUNITY_MEMBERSHIPS ||--o{ COMMUNITY_MODERATORS : appoints
  COMMUNITIES ||--o{ MODERATION_ACTIONS : records
  NOTIFICATIONS ||--o{ NOTIFICATION_DELIVERIES : delivers
  USER_PROFILES ||--o{ NOTIFICATION_PREFERENCES : configures
  AI_REQUESTS ||--o{ AI_CONTEXT_ITEMS : scopes
  AI_REQUESTS ||--o{ AI_GENERATIONS : produces
  AI_REQUESTS ||--o{ AI_USAGE_RECORDS : meters
  INTEGRATION_CONNECTIONS ||--o{ WEBHOOK_SUBSCRIPTIONS : exposes
  WEBHOOK_SUBSCRIPTIONS ||--o{ WEBHOOK_DELIVERIES : attempts
  OUTBOX_EVENTS ||--o{ INBOX_RECEIPTS : consumed
```

### Agrupamento e dependências

```mermaid
flowchart LR
  Identity["Identidade"] --> Org["Organizações"]
  Identity --> WS["Workspaces/ACL"]
  Org --> WS
  WS --> Project["Projetos"]
  WS --> Chat["Conversas"]
  WS --> Files["Arquivos"]
  WS --> Community["Comunidades"]
  Chat --> Notify["Notificações"]
  Chat --> Audit["Auditoria"]
  Files --> AI["IA"]
  Project --> AI
  Platform["Outbox/Integrações"] -. eventos .-> Notify
  Platform -. eventos .-> Audit
```

## 17. Premissas

- O modelo é lógico; tipos e constraints finais dependem de benchmarks e stack da Fase 01.
- NEXACT ID fornece sujeito global estável e eventos de lifecycle.
- NEXACT Cloud fornece objeto imutável/endereço por versão e sinal de inspeção.

## Implementação consolidada do Cloud Core

`logical_files` é a identidade lógica e guarda proprietário, espaço, nome de exibição, MIME, tamanho, checksum, estado, classificação em metadados, contexto por `file_links` e objeto corrente. `cloud_objects` guarda provider, chave interna, tamanho, checksum, MIME e lifecycle físico. `cloud_spaces` isola escopo/produto/quota; o nome do usuário nunca determina a chave física. Operações idempotentes ficam em `cloud_sync_operations` e a auditoria é append-only.
- DMs fora de workspace exigirão uma fronteira de contexto equivalente antes da implementação.
- Conteúdo de mensagem pode evoluir de texto para documento estruturado versionado.

## 18. Riscos

| Risco | Prioridade | Mitigação |
|---|---|---|
| Relações polimórficas perderem integridade | Alta | Tipos fechados, validação e reconciliação |
| Hot partitions em conversas grandes | Alta | Sequência/partição, fan-out e testes de carga |
| Soft delete crescer indefinidamente | Alta | Retenção e jobs de purge aprovados |
| Auditoria armazenar dados excessivos | Alta | Schema mínimo, redação e revisão de privacidade |
| Índice de busca ficar divergente | Média | Outbox, checkpoint e reindexação |
| UUID temporal expor padrão de criação | Baixa | IDs públicos alternativos quando necessário |
| Multi-região conflitar com residência | Alta | Workspace home-region e catálogo mínimo |

## 19. Recomendações

- Na Fase 01, produzir schema por módulo e testes de isolamento antes de migrations.
- Validar consultas críticas com volume sintético e planos reais.
- Criar catálogo de dados pessoais, classes e retenção junto da segurança.
- Prototipar matriz RBAC e escopos antes de expor qualquer endpoint.
- Formalizar contratos de ID/Cloud e estratégia de DM.
- Não introduzir sharding, event sourcing completo ou banco NoSQL sem evidência.

## Changelog

- 1.0.0 — Modelo lógico inicial com 61 entidades.
- 1.1.0 — Consolidação Cloud NEX-CON-16: `cloud_folders` ganhou descrição, tipo e metadados JSON; a hierarquia permanece por `parent_folder_id`, limitada a 12 níveis na aplicação, e `logical_files` recebeu índices de catálogo por extensão e proprietário. As migrations `0014` a `0016` preservam a separação entre identidade lógica e objeto físico.
- 1.2.0 — Consolidação Cloud NEX-CON-17: `logical_files` referencia diretamente versão/revisão correntes e mantém a sequência amigável de conteúdo; `cloud_file_versions` recebeu revision ID único, parent, origem, comentário, estado e metadados. A migration `0017` faz backfill dos registros existentes e adiciona índices de histórico.
- 1.3.0 — Consolidação Cloud NEX-CON-18: `cloud_change_feed` ordena deltas por sequência; `cloud_sync_cursors` protege checkpoints por espaço/usuário/cliente; `cloud_sync_states` registra a máquina de estados; `cloud_sync_conflicts` separa concorrência de falha. A migration `0018` é aditiva e inclui índices dirigidos pelas consultas.
- 1.4.0 — Consolidação Cloud NEX-CON-19/19A: `cloud_shares` registra recurso, principal, papel, efeito, herança, validade, status, autor e revogador. A migration `0019` faz backfill dos papéis legados e adiciona índices por recurso, principal e concessor; grants herdados são calculados, não materializados.
- 1.5.0 — NEX-CON-20/21: `communities` materializa identidade temática; `community_memberships` representa a relação única usuário–comunidade e sua máquina de estados; `community_invitations`, `community_moderation_history` e `community_reports` preservam validade, decisões e revisão. As migrations `0020` e `0021` são aditivas e o backfill cria Owner ativo para comunidades existentes.
- 1.6.0 — NEX-CON-22: `community_channels` liga a Comunidade a `conversations/messages`; `community_discussions`, `community_discussion_replies` e `community_content_reactions` modelam conhecimento, respostas rasas e reações idempotentes. `file_links` associa anexos Cloud ao alvo e a migration `0022` cria índices e `# geral` idempotente.
- 1.7.0 — NEX-CON-23: `community_categories` e assignments materializam a taxonomia hierárquica; tags oficiais usam catálogo controlado; `community_directory_stats` evita contagens por card; `community_discovery_metrics` minimiza analytics; `platform_admin_assignments` protege mutações globais. A migration `0023` inclui catálogo evolutivo, backfill, triggers e índices.
- 1.8.0 — NEX-CON-24: `community_institutional_identities` separa identidade institucional do principal técnico; `community_verification_records` preserva concessão e revogação; `community_trust_metrics` mantém somente operação, resultado, nível e latência. A migration `0024` é aditiva.
- 1.9.0 — NEX-CON-29: `user_recent_resources` guarda somente último acesso de navegação a um recurso por usuário/Workspace; Activity Item permanece projeção de `domain_events`, sem duplicação persistente. Migration `0029` aditiva.
> Atualização Fase 05/NEX-CON-29A: 69 entidades e migrations `0000`–`0029` inventariadas; migração legada preserva UUID/ownership/metadados e `project_resource_bindings` mantém referências únicas. Nenhuma nova entidade foi necessária no hardening.
> Atualização Fase 06/NEX-CON-30: migration `0030` adiciona `technical_contexts`, `technical_context_counters`, `technical_items` e `technical_item_history`. UUID é identidade; `TEC-###` é sequencial por contexto; referência tipada preserva label/versão histórica; idempotência é única por contexto, autor e chave.
> Encerramento Fase 06/NEX-CON-34A: migrations `0031`–`0034` consolidam Responses/Mentions/Attachments, Reviews/Assignments/Cycles, Decisions/Supersede e índices da Central. Snapshots de versão são imutáveis; a versão lógica atual é projetada separadamente.
> Atualização Fase 07/NEX-CON-35: a migration `0035` adiciona instância mínima do NexactCAD, extensão de sessão e Project Context. FKs compostas vinculam instância/sessão ao mesmo usuário; o UUID aleatório não é credencial nem fingerprint de hardware.
