# API de Contexto Técnico

Base autenticada NEXACT ID, JSON, `no-store`, correlação e rate limit existentes.

| Método | Rota | Finalidade |
|---|---|---|
| GET/POST | `/api/v1/projects/{projectId}/technical-contexts` | listar/criar contextos |
| GET/DELETE | `/api/v1/technical-contexts/{contextId}` | detalhe/arquivamento lógico |
| GET/POST | `/api/v1/technical-contexts/{contextId}/items` | lista paginada/criação |
| GET/PATCH/DELETE | `/api/v1/technical-items/{itemId}` | detalhe/edição/arquivamento |
| POST | `/api/v1/technical-items/{itemId}/status` | transição explícita |

Filtros: `type`, `status`, `priority`, `assigneeId`; ordenação `updated`, `created`, `due`, `priority`; paginação por cursor.

Criação aceita `Idempotency-Key` (8–120 caracteres seguros). Campos de tenant, autoria, ator, status interno e capabilities são rejeitados. `expectedVersion` protege edição/transição concorrente. Recursos inexistentes, cross-project ou cross-workspace retornam erro seguro sem revelar existência.
