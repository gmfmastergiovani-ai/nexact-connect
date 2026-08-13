# Threat Model — Fase 05 / Workspaces

## Ativos e fronteiras

Workspace contém contexto profissional sensível. NEXACT ID autentica; membership e WorkspacePolicy autorizam. Preferência ativa é apenas navegação. Audit Log é registro de governança; Activity Feed futuro é produto e não substitui auditoria.

| Ameaça | Controle NEX-CON-25 | Teste |
|---|---|---|
| IDOR/BOLA por UUID/slug | audience query com membership ativa; `404` seguro | usuário B lê/edita/seleciona A: deny |
| Cross-tenant | owner e membership derivam da sessão | identidades A/B isoladas |
| Mass assignment | DTO rejeita owner, tenant, organization, status, role e capabilities | payload privilegiado: `400` |
| XSS/Unicode malicioso | NFKC, limites, active-content reject e escaping React | script payload: `400` |
| Context switch como escalada | preferência server-backed, nova autorização por recurso | B não seleciona Workspace A |
| Abuso de criação/mutação | quota e rate limits por identidade | `429` após limite |
| Escrita após archive | lifecycle e policy server-side | PATCH/selection após archive: deny |
| Perda de dados legados | evolução aditiva da tabela e backfill idempotente | mesmo UUID de Project/Workspace |

Riscos externos permanecem no Backlog: alta cardinalidade/carga, retenção LGPD, identidade oficial, observabilidade corporativa, backup/PITR e KMS.

