# API Contracts — CAD Integration v1

Todas as respostas usam envelope `{ data, meta.correlationId }`, `cache-control: no-store` e erros estruturados sem stack/SQL/secret. Exceto o handshake, as rotas exigem `Authorization: NexactSession <token>`.

| Método e rota | Contrato | Autorização / limite |
| --- | --- | --- |
| `POST /api/v1/cad/session` | `client.applicationVersion`, `platform`, UUID de instância e capabilities solicitadas | NEXACT ID; 10/min por origem |
| `GET/DELETE /api/v1/cad/session` | estado / logout da sessão | sessão CAD |
| `DELETE /api/v1/cad/instance` | revoga a instalação atual e suas sessões | sessão CAD; 5/h por usuário |
| `GET /api/v1/cad/capabilities` | API, mínimo, deprecações e mapa booleano | sessão CAD; 60/min por instalação |
| `GET /api/v1/cad/connectivity` | health autenticado, expiração e próximo intervalo sugerido | sessão CAD; 30/min |
| `GET /api/v1/cad/workspaces` | somente memberships atuais | sessão CAD; 60/min |
| `GET /api/v1/cad/projects?workspaceId=` | somente Projects visíveis no Workspace | sessão CAD; 60/min |
| `GET/PUT/DELETE /api/v1/cad/project-context` | consulta, seleciona ou limpa Project Context | sessão CAD; leitura 120/min, seleção 60/min, limpeza 30/min |
| `POST /api/v1/cad/cloud/bindings` | associa DNX local ao Cloud Root do Project | sessão/contexto editável; 20/min; idempotência |
| `POST /api/v1/cad/cloud/bindings/import` | vincula localmente um DNX Cloud existente sem novo upload/versão | sessão/contexto atual, arquivo do mesmo Project e Cloud READ; 20/min; idempotência |
| `GET /api/v1/cad/cloud/bindings/{id}` | estado local/remoto contra a versão-base | sessão/contexto atual; READ Cloud; 120/min por instalação |
| `POST /api/v1/cad/cloud/bindings/{id}/publish` | publica nova versão DNX explicitamente | sessão/contexto editável; 20/min; revision + idempotência |
| `GET /api/v1/cad/cloud/bindings/{id}/history` | histórico paginado do mesmo Cloud File | sessão/contexto atual; VIEW_HISTORY; 60/min por instalação |
| `GET /api/v1/cad/cloud/bindings/{id}/content` | versão atual ou histórica com checksum | sessão/contexto atual; 60/min; DOWNLOAD |
| `GET /api/v1/cad/technical/overview?bindingId=` | resumo contextual de Items, Reviews e Decisions por versão | sessão, vínculo, Project e Cloud READ revalidados; 90/min |
| `POST /api/v1/cad/technical/items` | cria Comment/Issue/Request com referência server-derived | serviço técnico oficial; 40/h; idempotência |
| `GET /api/v1/cad/technical/items/{id}` | detalhe, respostas, anexos e History | escopo composto e BOLA deny; 120/min |
| `POST /api/v1/cad/technical/items/{id}/responses` | resposta com menções/anexos autorizados | serviço NEX-CON-31; 80/h; idempotência |
| `PUT /api/v1/cad/technical/responses/{id}` | edição otimista pelo autor | serviço NEX-CON-31; 80/h |
| `POST /api/v1/cad/technical/items/{id}/transition` | resolve/reopen conforme state machine/capability | estado atual obrigatório; nunca offline queue |
| `GET /api/v1/cad/technical/reviews/{id}` | Review, Cycles, versão analisada e atual | serviço NEX-CON-32; 120/min |
| `POST /api/v1/cad/technical/reviews/{id}/respond` | responde Changes Requested apresentando versão atual | resposta técnica atômica; idempotência |
| `GET /api/v1/cad/technical/decisions/{id}` | Decision e versão decidida; emissão indisponível no CAD | serviço NEX-CON-33; abrir no Connect; 120/min |
| `GET /api/v1/cad/technical/search` | pesquisa técnica contextual | Search oficial + filtro Project; 90/min |
| `GET/PUT/DELETE /api/v1/cad/collaboration/presence` | colaboradores / heartbeat / encerramento contextual | sessão, Project e binding revalidados; leitura 60/min, heartbeat 12/min |
| `POST /api/v1/cad/collaboration/events` | ingere evento CAD registrado com metadata mínima | sessão/contexto; 30/min; idempotência; resposta 202 |
| `POST /api/v1/cad/deep-links/resolve` | resolve `{ uri }` em Project, arquivo e versão após revalidação | sessão CAD; 30/min por usuário+instalação; sem cache |
| `GET /api/v1/projects/{id}/cad-presence` | colaboradores CAD no Project Home | sessão web e participação atual; 60/min |

Campos de ator, tenant, Workspace, Project, trust e `applicationId` são server-owned. Campos extras no handshake e seleção são rejeitados. Project inexistente e Project conhecido sem acesso recebem a mesma resposta 404 para reduzir enumeração.

O handshake retorna `426 CAD_CLIENT_INCOMPATIBLE` quando o major suportado não corresponde. A versão declarada nunca concede capability. O token aparece somente na resposta de autenticação e não é persistido pelo servidor em texto simples.

O cliente não pode publicar `cad.file.linked` ou `cad.version.published`: esses fatos são derivados da associação/publicação Cloud. Também não pode fornecer ator, aplicação, Project, Workspace, File ou timestamps autoritativos. Presence e eventos nunca aceitam path local ou conteúdo DNX.

O resolver aceita somente `uri`. O protocolo possui ações fixas, UUIDs e limite de 1.024 caracteres; query, fragment, credenciais, porta, percent-encoding e segmentos extras são rejeitados. O resultado nunca contém token nem path local e não substitui a autorização dos serviços Project, Cloud ou Técnico.
