# NEX-CON-13 — Notificações

Data: 2026-08-10

## Resultado

O Connect passa a possuir uma Central de Notificações interna, persistente, paginada e responsiva. Mensagens, convites, entrada/remoção/alteração de papel em grupos e compartilhamento/remoção de arquivos publicam eventos de domínio sem conhecer o canal de entrega.

## Fluxo arquitetural

```mermaid
flowchart LR
  A[Ação no domínio] --> E[DomainEvent]
  E --> O[(domain_events / outbox)]
  O --> N[NotificationService]
  N --> P[Preferências]
  P --> I[Idempotência e conteúdo mínimo]
  I --> D[Delivery Provider]
  D --> C[Central in-app]
```

O processamento atual é síncrono e leve, usando D1. A porta de eventos e a outbox permitem evolução para fila, worker, retry e dead-letter queue sem alterar conversas, grupos ou arquivos.

## Eventos implementados

- `MessageCreated`;
- `GroupCreated`;
- `GroupInviteCreated`;
- `GroupMemberAdded`;
- `GroupRoleChanged`;
- `GroupMemberRemoved`;
- `FileShared`;
- `FileRemoved`.

## Persistência e segurança

- `domain_events`: envelope, correlação e estado de processamento;
- `notifications`: destinatário, conteúdo mínimo, contexto, estado, canal e chave idempotente;
- `notification_preferences`: categorias e preparação dos canais futuros;
- isolamento por `recipient_user_id` em todas as operações;
- remetente excluído quando não aplicável;
- URLs contextuais continuam submetidas à autorização do recurso de destino;
- conteúdo integral de mensagens e nomes de arquivos não são copiados para a notificação.

## APIs

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/api/v1/notifications` | Lista incremental e contador |
| GET | `/api/v1/notifications/unread-count` | Badge de não lidas |
| PATCH | `/api/v1/notifications/{id}/read` | Marca uma notificação |
| POST | `/api/v1/notifications/read-all` | Marca todas |
| GET/PUT | `/api/v1/me/notification-preferences` | Consulta/atualiza preferências |

## Retenção, observabilidade e evolução

A retenção permanece configurável e depende da política LGPD. Métricas futuras devem contar geração, entrega, leitura, descarte, falha, latência e duplicidades sem dados pessoais. Push, Web Push, mobile, desktop e e-mail permanecem desativados até existirem providers e infraestrutura corporativa aprovados.

## Extensão NEX-CON-22

`CommunityReplyCreated` notifica o autor da discussão e `CommunityMentioned` notifica somente a identidade mencionada que possua Membership ativa. Mensagens comuns não geram fan-out para toda a Comunidade. A ação de moderação possui evento administrativo direcionável; preferências existentes de mensagens, menções e administração continuam sendo respeitadas.
# Integração NEX-CON-34

A Central Técnica navega para as notificações e deep links já existentes. Ações técnicas continuam usando a deduplicação por evento, destinatário e canal introduzida no NEX-CON-31; a Central não cria notificações próprias nem permite que uma notificação antiga contorne revogação atual.
