# API Contracts — CAD Integration v1

Todas as respostas usam envelope `{ data, meta.correlationId }`, `cache-control: no-store` e erros estruturados sem stack/SQL/secret. Exceto o handshake, as rotas exigem `Authorization: NexactSession <token>`.

| Método e rota | Contrato | Autorização / limite |
| --- | --- | --- |
| `POST /api/v1/cad/session` | `client.applicationVersion`, `platform`, UUID de instância e capabilities solicitadas | NEXACT ID; 10/min por origem |
| `GET/DELETE /api/v1/cad/session` | estado / logout da sessão | sessão CAD |
| `DELETE /api/v1/cad/instance` | revoga a instalação atual e suas sessões | sessão CAD; 5/h por usuário |
| `GET /api/v1/cad/capabilities` | API, mínimo, deprecações e mapa booleano | sessão CAD |
| `GET /api/v1/cad/connectivity` | health autenticado, expiração e próximo intervalo sugerido | sessão CAD; 30/min |
| `GET /api/v1/cad/workspaces` | somente memberships atuais | sessão CAD; 60/min |
| `GET /api/v1/cad/projects?workspaceId=` | somente Projects visíveis no Workspace | sessão CAD; 60/min |
| `GET/PUT/DELETE /api/v1/cad/project-context` | consulta, seleciona ou limpa Project Context | sessão CAD; seleção 60/min |

Campos de ator, tenant, Workspace, Project, trust e `applicationId` são server-owned. Campos extras no handshake e seleção são rejeitados. Project inexistente e Project conhecido sem acesso recebem a mesma resposta 404 para reduzir enumeração.

O handshake retorna `426 CAD_CLIENT_INCOMPATIBLE` quando o major suportado não corresponde. A versão declarada nunca concede capability. O token aparece somente na resposta de autenticação e não é persistido pelo servidor em texto simples.
