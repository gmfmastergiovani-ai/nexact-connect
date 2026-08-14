# API de Contexto Técnico

Base autenticada NEXACT ID, JSON, `no-store`, correlação e rate limit existentes.

| Método | Rota | Finalidade |
|---|---|---|
| GET/POST | `/api/v1/projects/{projectId}/technical-contexts` | listar/criar contextos |
| GET/DELETE | `/api/v1/technical-contexts/{contextId}` | detalhe/arquivamento lógico |
| GET/POST | `/api/v1/technical-contexts/{contextId}/items` | lista paginada/criação |
| GET/PATCH/DELETE | `/api/v1/technical-items/{itemId}` | detalhe/edição/arquivamento |
| POST | `/api/v1/technical-items/{itemId}/status` | transição explícita |
| POST | `/api/v1/technical-items/{itemId}/responses` | resposta idempotente |
| PATCH | `/api/v1/technical-responses/{responseId}` | editar corpo com revisão otimista |
| POST | `/api/v1/technical-items/{itemId}/attachments` | anexar arquivo existente do Project Cloud |

Filtros: `type`, `status`, `priority`, `assigneeId`, `createdBy`, `overdue`, `from`, `to`; ordenação `updated`, `created`, `due`, `priority`; paginação por cursor.

Criação de item e resposta aceita `Idempotency-Key` (8–120 caracteres seguros). A resposta aceita apenas `body`, `mentionUserIds`, `attachmentFileIds` e `expectedItemVersion`; a edição aceita somente `body` e `expectedVersion`. Campos de tenant, autoria, ator, status interno e timestamps são rejeitados. `expectedVersion` protege edição/transição concorrente. Recursos inexistentes, revogados, cross-project ou cross-workspace retornam erro seguro sem revelar existência.
