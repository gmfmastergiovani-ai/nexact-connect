# API v1 — Projects

Todas as rotas exigem sessão e autorização server-side. UUID conhecido não concede acesso.

| Método | Rota | Uso |
|---|---|---|
| `GET` | `/api/v1/projects?workspaceId=&q=&status=&discipline=&type=&responsibleUserId=&sort=&direction=&limit=&cursor=` | Lista contextual paginada |
| `POST` | `/api/v1/projects` | Cria no Workspace autorizado; estado inicial `draft` |
| `GET` | `/api/v1/projects/:projectId` | Consulta autorizada |
| `PATCH` | `/api/v1/projects/:projectId` | Edita dados ou executa transição válida |
| `DELETE` | `/api/v1/projects/:projectId` | Archive lógico; não apaga histórico/Cloud |

Campos protegidos como owner, tenant, organization, Workspace em update, internal status, capabilities, Cloud root, timestamps e version são rejeitados. `responsibleUserId` deve identificar membership ativa do mesmo Workspace. Código é normalizado e único no Workspace.

