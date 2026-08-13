# Activity Feed e Central de Trabalho — API v1

## `GET /api/v1/activity`

Parâmetros: `workspaceId` obrigatório, `projectId`, `cursor`, `limit` (1–50), `category`, `actorId`, `resourceType`, `from` e `to`. Retorna `items` normalizados e `nextCursor`. Recurso inexistente ou não autorizado retorna `404` sem revelar sua existência. Não há `POST`; tentativa de event injection recebe `405`.

## `GET /api/v1/work-center`

Usa o Workspace ativo ou `workspaceId` explícito. Retorna seções independentes `{status,data}` para Workspaces, Projetos, arquivos, conversas, Activity e notificações, além de `performanceMs`. Somente recursos autorizados do Workspace selecionado aparecem.

Ambos exigem NEXACT ID/session, aplicam rate limit, `no-store`, correlation ID e autorização server-side.
