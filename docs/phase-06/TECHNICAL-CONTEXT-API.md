# API de Contexto Técnico

Base autenticada NEXACT ID, JSON, `no-store`, correlação e rate limit existentes.

| Método           | Rota                                                     | Finalidade                                     |
| ---------------- | -------------------------------------------------------- | ---------------------------------------------- |
| GET/POST         | `/api/v1/projects/{projectId}/technical-contexts`        | listar/criar contextos                         |
| GET/DELETE       | `/api/v1/technical-contexts/{contextId}`                 | detalhe/arquivamento lógico                    |
| GET/POST         | `/api/v1/technical-contexts/{contextId}/items`           | lista paginada/criação                         |
| GET/PATCH/DELETE | `/api/v1/technical-items/{itemId}`                       | detalhe/edição/arquivamento                    |
| POST             | `/api/v1/technical-items/{itemId}/status`                | transição explícita                            |
| POST             | `/api/v1/technical-items/{itemId}/responses`             | resposta idempotente                           |
| PATCH            | `/api/v1/technical-responses/{responseId}`               | editar corpo com revisão otimista              |
| POST             | `/api/v1/technical-items/{itemId}/attachments`           | anexar arquivo existente do Project Cloud      |
| GET/POST         | `/api/v1/technical-contexts/{contextId}/reviews`         | listar/criar Review                            |
| GET              | `/api/v1/technical-reviews/{reviewId}`                   | detalhe, assignments, ciclos e histórico       |
| POST             | `/api/v1/technical-reviews/{reviewId}/transitions`       | transição idempotente com `expectedVersion`    |
| PUT              | `/api/v1/technical-reviews/{reviewId}/assignments`       | reatribuir reviewers com concorrência otimista |
| GET              | `/api/v1/projects/{projectId}/technical-reviews/summary` | resumo autorizado do Project Home              |
| GET              | `/api/v1/technical-center`                              | projeção operacional pessoal/Workspace/Project |

Filtros: `type`, `status`, `priority`, `assigneeId`, `createdBy`, `overdue`, `from`, `to`; ordenação `updated`, `created`, `due`, `priority`; paginação por cursor.

Criação de item e resposta aceita `Idempotency-Key` (8–120 caracteres seguros). A resposta aceita apenas `body`, `mentionUserIds`, `attachmentFileIds` e `expectedItemVersion`; a edição aceita somente `body` e `expectedVersion`. Campos de tenant, autoria, ator, status interno e timestamps são rejeitados. `expectedVersion` protege edição/transição concorrente. Recursos inexistentes, revogados, cross-project ou cross-workspace retornam erro seguro sem revelar existência.

Criação e transições de Review exigem `Idempotency-Key`. A criação aceita somente título, descrição, prioridade, prazo, reviewers/lead e referência do recurso/versão; transições aceitam apenas `action`, `reason`, `summary` e `expectedVersion`. Campos de tenant, ator, status, ciclo, timestamps e aprovação são rejeitados. A resposta técnica pode acrescentar `presentedFileVersionId`, validado no mesmo arquivo e Project Cloud.
## Decisions

- `GET/POST /api/v1/technical-reviews/{reviewId}/decisions`
- `GET /api/v1/technical-decisions/{decisionId}`
- `POST /api/v1/technical-decisions/{decisionId}/supersede`
- `POST /api/v1/technical-decisions/{decisionId}/reopen`
- `GET /api/v1/projects/{projectId}/technical-decisions/summary`

Mutações exigem `Idempotency-Key`, revision token, sessão atual, capability e rate limit. Identidade, tempo, escopo, recurso, status e campos de auditoria são derivados pelo servidor.

## Central Técnica

`GET /api/v1/technical-center` aceita `scope`, `workspaceId`, `projectId`, `view`, `type`, `status`, `priority`, `responsibleId`, `reviewerId`, `deciderId`, `dueFrom`, `dueTo`, `overdue`, `sort`, `direction`, `cursor` e `limit`. O endpoint é autenticado, limitado a 90 leituras/minuto, `no-store` e retorna somente cards/listas calculados após autorização atual. Nenhum identificador de ator ou tenant é aceito como autoridade.
