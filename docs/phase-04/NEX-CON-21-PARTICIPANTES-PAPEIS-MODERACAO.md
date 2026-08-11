# NEX-CON-21 — Participantes, Papéis e Moderação

Concluído tecnicamente em 2026-08-11.

## Entrega

O Core de Comunidades agora suporta relação multiusuário escalável por Membership, entrada pública, solicitação restrita, convite privado, saída voluntária, papéis/capabilities, participantes paginados, suspensão, banimento, remoção, denúncias e review. Identidade continua pertencendo ao NEXACT ID; eventos, notificações, auditoria, rate limiting e Search existentes foram reutilizados.

## Modelo persistido

- `community_memberships`: relação única, estado, papel, timestamps administrativos, motivo, versão e metadata mínima.
- `community_invitations`: destinatário, ator, papel, estado, validade e resposta.
- `community_moderation_history`: ator, alvo, ação, motivo e estados anterior/posterior.
- `community_reports`: alvo, categoria, estado, reviewer e resolução.
- Migration `0021_tricky_pyro.sql`, com backfill idempotente de Owners do NEX-CON-20 e `PRAGMA optimize`.

Índices cobrem participante/status/papel, usuário/status, convite por destinatário e expiração, convite por comunidade, histórico por comunidade/data e denúncia por comunidade/status.

## Segurança

- `Membership + Role + Capability + Status`, deny-by-default.
- Owner protegido contra remoção, rebaixamento, banimento e takeover.
- Administrador não se torna Owner; moderador não se promove.
- Membership alvo é sempre validada contra a comunidade da rota.
- Banido não acessa UUID, slug, lista, Search ou endpoints alternativos.
- Privacidade da lista exige membership ativa; usuários comuns veem somente ativos.
- Ações destrutivas exigem motivo sanitizado e confirmação na interface.

## Interface

A página da comunidade recebeu Participantes, Convites, Solicitações, Moderação, contagens, entrada/saída, papéis, confirmações e estados vazios. A listagem geral mostra convites recebidos, inclusive de comunidades privadas, sem revelar o espaço a terceiros.

Fora do escopo: canais, discussões, reações, diretório avançado, CAD Connect, moderação por IA e transferência de ownership.
