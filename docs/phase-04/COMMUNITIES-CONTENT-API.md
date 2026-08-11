# API de Canais e Discussões — NEX-CON-22

Todas as rotas exigem sessão NEXACT ID e autorização server-side. Recurso fora da audiência retorna `404`; conteúdo bloqueado retorna `403` apenas para membro autenticado já autorizado ao contexto.

| Método | Rota | Capability/Regra |
|---|---|---|
| GET/POST | `/api/v1/communities/{id}/channels` | `channel.view` / `channel.create` |
| PATCH | `/api/v1/communities/{id}/channels/{channelId}` | `channel.manage` |
| GET/POST | `/api/v1/communities/{id}/channels/{channelId}/messages` | `channel.view` / `message.create` |
| GET/POST | `/api/v1/communities/{id}/discussions` | `channel.view` / `discussion.create` |
| GET/PATCH/DELETE | `/api/v1/communities/{id}/discussions/{discussionId}` | leitura; autor edita; moderador muda status; autor/moderador remove |
| POST | `/api/v1/communities/{id}/discussions/{discussionId}/replies` | `reply.create`; discussão deve estar `open` |
| PATCH/DELETE | `/api/v1/communities/{id}/content/{type}/{targetId}` | autor edita; autor/moderador remove |
| POST | `/api/v1/communities/{id}/content/{type}/{targetId}/reactions` | Membership ativa; toggle idempotente |
| POST | `/api/v1/communities/{id}/reports` | aceita alvo `content` existente na mesma Comunidade |

Paginação usa `before` e limites máximos de 50. Campos de autoria, status, pin, owner e privilégios enviados pelo cliente são ignorados. Texto passa por NFKC, limites e rejeição de conteúdo ativo; React faz escaping na renderização. Links perigosos não são transformados em conteúdo ativo.

Eventos: `CommunityReplyCreated`, `CommunityMentioned` e `CommunityContentModerated`; notificações têm destinatário específico e nunca fazem fan-out de toda mensagem. Search adiciona providers `channels`, `discussions` e `community_content`, todos filtrados por Membership ativa antes do ranking.
