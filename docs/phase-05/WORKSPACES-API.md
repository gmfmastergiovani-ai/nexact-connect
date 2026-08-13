# Workspaces API — v1

Todos os endpoints exigem sessão NEXACT ID, `no-store`, integridade de mutação e autorização server-side.

| Método | Rota | Resultado |
|---|---|---|
| GET | `/api/v1/workspaces` | Lista paginada acessível, provisiona personal idempotente e informa `activeWorkspaceId` |
| POST | `/api/v1/workspaces` | Cria TEAM permitido; owner deriva da sessão |
| GET | `/api/v1/workspaces/:workspaceId` | Consulta autorizada com resumo contextual |
| PATCH | `/api/v1/workspaces/:workspaceId` | Atualiza nome, descrição, avatar, idioma, timezone e settings permitidos |
| DELETE | `/api/v1/workspaces/:workspaceId` | Soft archive de TEAM pelo Owner |
| PUT | `/api/v1/workspaces/active` | Seleciona um Workspace ativo e acessível |

Paginação usa cursor opaco por `updatedAt + UUID`. Recursos fora da audiência retornam `404`; ausência de sessão retorna `401`; mass assignment e transições inválidas retornam `400`; rate limit retorna `429`.

