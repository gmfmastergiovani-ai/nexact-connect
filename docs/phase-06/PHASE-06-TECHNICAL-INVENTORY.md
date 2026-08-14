# Inventário Técnico — Fase 06

Data-base: 14/08/2026. Fonte da verdade: código e migrations `0030` a `0034`.

## Cadeia de domínio

`Workspace → Project → Technical Context → Technical Item → Response/Mention/Attachment → Review → Review Cycle → Decision`

As fronteiras são deliberadas: Conversation não é Technical Context; Response não é Message; Review não é Decision; Approval é um registro técnico, não assinatura digital; Activity Feed, Technical History e Audit Log possuem finalidades e persistências distintas.

## Persistência e entidades

| Grupo | Entidades/tabelas |
| --- | --- |
| Contexto | `technical_contexts`, `technical_context_counters` |
| Trabalho técnico | `technical_items`, `technical_item_history` |
| Colaboração | `technical_responses`, `technical_mentions`, `technical_attachments` |
| Review | `technical_reviews`, `technical_review_counters`, `technical_review_assignments`, `technical_review_cycles`, `technical_review_operations` |
| Decision | `technical_decisions`, `technical_decision_counters`, `technical_decision_operations` |
| Integrações reutilizadas | `logical_files`, `cloud_file_versions`, `cloud_spaces`, `domain_events`, `notifications`, `audit_events` |

Migrations: `0030_technical_context_core.sql`, `0031_technical_collaboration.sql`, `0032_technical_reviews.sql`, `0033_technical_decisions.sql` e `0034_technical_center_indexes.sql`. A `0034` contém apenas índices justificados pelas consultas da Central Técnica e `PRAGMA optimize`.

## Código

- Domain: `technical-context`, `technical-context-policy`, `technical-review`, `technical-decision` e `technical-center`.
- Application: `TechnicalContextService`, `ReviewService`, `DecisionService`, `TechnicalCenterService` e respectivas portas.
- Persistence: `D1TechnicalContextRepository`, `D1ReviewRepository`, `D1DecisionRepository` e `D1TechnicalCenterRepository`.
- Policies: capabilities Project-scoped derivadas de Workspace, ownership, participação direta e Equipe ativa.
- State machines: lifecycle específico de Comment, Issue, Request e item de Review; workflow separado de Review; Decision imutável com supersede/reopen.
- Transações: lotes D1 atômicos condicionados por revisão otimista e chaves de idempotência.

## APIs

- contextos e itens sob `/api/v1/projects/{projectId}/technical-contexts` e `/api/v1/technical-contexts/{contextId}`;
- item, status, respostas e anexos sob `/api/v1/technical-items/{itemId}`;
- edição de resposta em `/api/v1/technical-responses/{responseId}`;
- Reviews, assignments, transitions e Decisions sob `/api/v1/technical-reviews/{reviewId}`;
- supersede/reopen sob `/api/v1/technical-decisions/{decisionId}`;
- projeção transversal em `/api/v1/technical-center`.

Todas as mutações derivam o ator da sessão, rejeitam campos protegidos, aplicam rate limit e são envolvidas pelo perímetro HTTP comum.

## Integrações

- Search Providers: Technical Context, Technical Item/Response, Review e Decision, com autorização antes da exposição.
- Notifications: eventos idempotentes, preferências e revalidação de acesso atual antes da entrega técnica direcionada.
- Activity: projeção de `domain_events` com filtragem atual de Project.
- Technical History: trilha detalhada do workflow, escrita exclusivamente pelo servidor.
- Audit Log: ações privilegiadas, separado de History.
- NEXACT Cloud: referências e anexos validados pelo Project/Workspace; versões históricas permanecem imutáveis.
- UI: Project Técnico, modais de itens/reviews, ciclos, decisões e Central Técnica responsiva.

## Quality gates

- `check:technical`, `check:technical-responses`, `check:technical-reviews`, `check:technical-decisions`, `check:technical-center`;
- `check:phase06`, com numeração concorrente, snapshots V12/V13/V14, concorrência, revogação direta/via Equipe, notificações, segurança HTTP e acessibilidade;
- gate transversal de arquitetura, documentação, segurança, Cloud, Project, Search, build e performance.

## Extensões não implementadas

NexactCAD funcional, entidades CAD/DNX, assinatura digital/ICP-Brasil, Worklog, Live View, NEXACT Performance, IA, Empresas, Marketplace e coautoria permanecem fora da Fase 06.
