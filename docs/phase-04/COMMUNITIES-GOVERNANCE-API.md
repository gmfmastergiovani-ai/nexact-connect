# API — Membership e Moderação de Comunidades

Base: `/api/v1`. Todas as rotas exigem sessão NEXACT ID, integridade HTTP, `no-store`, rate limiting e autorização contextual server-side.

| Método | Rota | Uso |
|---|---|---|
| `GET/POST/DELETE` | `/communities/{id}/memberships` | listar, entrar/solicitar e sair |
| `GET` | `/communities/{id}/memberships/summary` | membership do ator, capabilities e contagens |
| `PATCH` | `/communities/{id}/memberships/{membershipId}` | aprovar, recusar, remover, suspender, banir, reativar ou alterar papel |
| `GET/POST` | `/communities/{id}/invitations` | listar convites administrativos e criar convite |
| `GET` | `/community-invitations` | convites pendentes do destinatário |
| `PATCH/DELETE` | `/community-invitations/{inviteId}` | aceitar/recusar ou cancelar |
| `GET/POST` | `/communities/{id}/reports` | fila autorizada ou criação de denúncia |
| `PATCH` | `/communities/{id}/reports/{reportId}` | review e resolução autorizados |

## Contratos críticos

- Join público cria `ACTIVE`; restrito cria `PENDING`; privado retorna indisponibilidade sem convite.
- Retry de join/accept/approve/leave não cria duplicidade graças a `UNIQUE(community_id,user_id)` e predicados de estado.
- Convites expiram entre 1 e 30 dias, não são reutilizáveis e nunca anulam banimento.
- Payloads ignoram `approvedBy`, `bannedBy`, `status`, `capabilities`, privilégios de plataforma e ownership; todos são derivados.
- Listas são paginadas (`limit` 1–50) e fazem join único com perfil, evitando N+1.
- ID de membership, convite ou report de outra comunidade produz `404` seguro.
- Reports aceitam inicialmente `member` e `community`; `content` é reservado ao NEX-CON-22.

Comunidades oficiais continuam submetidas a este mesmo RBAC contextual. O selo `Official` não substitui membership, não atravessa banimento e não concede acesso a conteúdo privado; mudanças de confiança e ownership pertencem à administração global documentada em [COMMUNITY-TRUST-API.md](./COMMUNITY-TRUST-API.md).
