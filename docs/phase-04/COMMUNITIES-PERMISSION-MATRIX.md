# Matriz oficial de autorização — Comunidades

Atualizada no NEX-CON-21 em 2026-08-11. Todas as capacidades exigem membership `ACTIVE`; qualquer combinação ausente resulta em **DENY**.

| Capability | Owner | Administrator | Moderator | Member |
|---|:---:|:---:|:---:|:---:|
| `community.view` | ✓ | ✓ | ✓ | ✓ |
| `community.manage` | ✓ | ✓ | — | — |
| `community.members.view` | ✓ | ✓ | ✓ | ✓ |
| `community.invite` | ✓ | ✓ | — | — |
| `community.members.approve` | ✓ | ✓ | ✓ | — |
| `community.members.remove` | ✓ | ✓ | — | — |
| `community.roles.manage` | ✓ | ✓* | — | — |
| `community.content.moderate` | ✓ | ✓ | ✓ | — |
| `community.members.suspend` | ✓ | ✓ | ✓** | — |
| `community.members.ban` | ✓ | ✓ | — | — |
| `community.reports.review` | ✓ | ✓ | ✓ | — |
| `community.report.create` | ✓ | ✓ | ✓ | ✓ |

\* Administrador só altera `MEMBER ↔ MODERATOR`; não concede ou altera `OWNER/ADMINISTRATOR`.  
\** Moderador só suspende `MEMBER`. Owner nunca pode ser removido, suspenso, banido ou rebaixado por este fluxo.

## Semântica de status

| Status | Leitura protegida | Interação | Reentrada |
|---|---|---|---|
| `INVITED` | somente via convite autorizado | aceitar/recusar | convite válido |
| `PENDING` | descoberta pública/restrita; sem área de membros | aguardar/cancelar | aprovação |
| `ACTIVE` | conforme visibilidade e capabilities | permitida | já ativo/idempotente |
| `SUSPENDED` | sem endpoints protegidos; conteúdo público não concede capability | bloqueada | reativação administrativa |
| `BANNED` | negada, inclusive por UUID/slug/Search | bloqueada | proibida |
| `LEFT` | conforme visibilidade pública/restrita | sem capability | novo join/request/invite |

Transições são fechadas: `INVITED→ACTIVE/LEFT/BANNED`, `PENDING→ACTIVE/LEFT/BANNED`, `ACTIVE→SUSPENDED/BANNED/LEFT`, `SUSPENDED→ACTIVE/BANNED/LEFT`, `LEFT→INVITED/PENDING/ACTIVE/BANNED`. `BANNED` não possui saída neste escopo.

## Administração global de confiança

| Operação | Owner local | Moderator | `trust_admin` | `platform_admin` |
|---|:---:|:---:|:---:|:---:|
| Conceder/revogar Verified | — | — | ✓ | ✓ |
| Conceder/revogar Official | — | — | — | ✓ |
| Alterar identidade institucional | — | — | — | ✓ |
| Alterar owner oficial por API comum | — | — | — | — |

O status de confiança nunca concede membership, visibilidade, acesso entre tenants ou capacidade de moderação.
