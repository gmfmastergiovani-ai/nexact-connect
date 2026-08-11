# ADR-0027 — Canais reutilizam o motor de mensagens

Status: Aceita · Data: 2026-08-11

## Contexto

Comunidades precisam de comunicação contínua em canais e conhecimento persistente em discussões, sem duplicar o motor entregue na Fase 02.

## Decisão

Cada `CommunityChannel` possui uma conversa técnica `kind=community_channel`. Mensagens, respostas diretas, revisões, timestamps e tombstones reutilizam `messages` e `message_revisions`; o serviço de conteúdo aplica autorização pela Membership da Comunidade, sem materializar todos os participantes em `conversation_participants`.

Discussão não é mensagem: `community_discussions` e `community_discussion_replies` preservam título, tags, status, pin/lock e respostas rasas. Reações usam uma associação genérica idempotente por alvo/usuário/emoji. Binários continuam no NEXACT Cloud, ligados por `file_links` aos contextos `community_message`, `community_discussion` e `community_reply`.

O canal `# geral` é criado na criação da Comunidade e retropreenchido idempotentemente na migration/runtime bootstrap.

## Consequências

- Canal ≠ Discussão ≠ Grupo.
- Suspensão/banimento passam a bloquear leitura protegida, escrita, reação, Search e download do anexo pela mesma fronteira de Membership.
- A abstração realtime existente permanece a extensão futura; não existe transporte paralelo de Comunidades.
- Canais `restricted` estão modelados, mas ACL por papel/grupo será adicionada apenas quando houver requisito explícito.
