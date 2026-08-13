# API de colaboração de Projects — NEX-CON-28

## `GET /api/v1/projects/{projectId}/context`

Exige sessão, rate limit e acesso atual ao Project. Provisiona idempotentemente recursos faltantes e retorna `workspaceId`, IDs da raiz Cloud/grupo/conversa, arquivos recentes, mensagens recentes, resumo de equipe, atividade útil, ponto de extensão técnico e `performanceMs`. Project inexistente ou não autorizado responde `404`.

## APIs reutilizadas

- Cloud: `/api/v1/cloud/folders`, `/files`, conteúdo, versões, restore e sync, com `folderId` da raiz.
- Conversas: `/api/v1/conversations/{conversationId}/messages`.
- Search: `/api/v1/search?q=...&workspaceId=...` ou `projectId=...`; sem escopo preserva a busca global.
- Participação: APIs do NEX-CON-27; remoção invalida os caminhos integrados.

IDs do cliente são contexto, nunca prova de autorização. O servidor rejeita recursos de outro Project/Workspace e relações arbitrárias pela policy e pelas constraints de binding.
