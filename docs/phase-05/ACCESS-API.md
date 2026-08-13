# API de acesso — NEX-CON-27

Todas as rotas usam `/api/v1`, sessão NEXACT, resposta envelopada e `Cache-Control: no-store`.

| Método | Rota | Uso |
|---|---|---|
| GET | `/workspaces/{id}/access` | membros, convites, Equipes e capacidade de gestão |
| POST/DELETE | `/workspaces/{id}/invitations[/{inviteId}]` | criar/cancelar convite |
| GET | `/workspace-invitations` | convites recebidos |
| PATCH | `/workspace-invitations/{inviteId}` | `accept` ou `decline` |
| PATCH/DELETE | `/workspaces/{id}/members/{membershipId}` | papel ou revogação |
| POST | `/workspaces/{id}/teams` | criar Equipe |
| GET/POST/DELETE | `/workspaces/{id}/teams/{teamId}/members[...]` | composição da Equipe |
| GET | `/projects/{id}/access` | participações e Equipes disponíveis |
| POST/DELETE | `/projects/{id}/participants[...]` | origem direta |
| POST/DELETE | `/projects/{id}/teams[...]` | origem por Equipe |

Operações não autorizadas ocultam recursos sensíveis com `404`. Validações semânticas retornam `400`; rate limit retorna `429`.
