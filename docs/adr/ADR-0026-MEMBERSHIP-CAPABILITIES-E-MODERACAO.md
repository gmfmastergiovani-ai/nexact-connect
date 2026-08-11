# ADR-0026 — Membership, capabilities e moderação contextual

Status: Aceita · Data: 2026-08-11

## Contexto

Comunidades precisam evoluir de um owner isolado para colaboração multiusuário sem duplicar identidade, autorização, notificações ou auditoria. Listas embutidas em `Community` não oferecem unicidade, histórico, paginação nem máquina de estados.

## Decisão

- `CommunityMembership` representa a relação única `(communityId, userId)`.
- O acesso efetivo é calculado por `Membership.status + Membership.role + capability` no servidor, com negação por padrão.
- Papéis são `OWNER`, `ADMINISTRATOR`, `MODERATOR` e `MEMBER`; capabilities são catálogo fechado.
- Convite é recurso próprio, expirável e de uso único, ligado à membership `INVITED`.
- Moderação é centralizada no serviço/repositório do domínio e registra histórico append-only e auditoria transversal.
- Banimento tem escopo exclusivo da comunidade e jamais modifica NEXACT ID.
- Owner é protegido; transferência não é implícita e permanece fluxo futuro dedicado.

## Consequências

Consultas de comunidade, lista e Search passam a considerar membership ativa e banimento antes da exposição. Operações administrativas exigem capability explícita e checam comunidade, membership alvo, ator e papel protegido. O custo adicional de joins é compensado por índices derivados das consultas reais.

## Alternativas rejeitadas

- Array de usuários em `Community`: não escala nem preserva histórico.
- Verificação direta `role === admin`: favorece divergência e escalada.
- Permissões enviadas pelo cliente: viola deny-by-default e permite mass assignment.
- Reutilizar membership de Grupo: mistura domínios com semânticas e lifecycle distintos.
