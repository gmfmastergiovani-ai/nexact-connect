# Threat Model — Fase 05 / Workspaces e Projects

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
| IDOR/BOLA de Project | query junta Project → Workspace → membership ativa antes da resposta | outsider/bob consulta UUID: `404` |
| Criação cross-workspace | `workspaceId` é autorizado por `ProjectPolicy` antes do insert | A cria em Workspace B: `404` e audit deny |
| Transferência por mass assignment | Workspace é imutável no update; owner/tenant/internal fields são rejeitados | payload privilegiado: `400` |
| Responsável externo | responsável precisa ser membership ativa no mesmo Workspace | usuário B externo: `400` |
| Transição arbitrária | state machine server-side e histórico append-only | `ON_HOLD → COMPLETED`: `400` |
| Escrita pós-archive | ProjectPolicy + status bloqueiam PATCH; archive é lógico | PATCH após archive: `404` |
| Vazamento de Project restrito | Resolução server-side por Workspace, direta ou Equipe em Project, Search e Files | Remover a única origem torna detalhe/lista/pesquisa/arquivo inacessíveis imediatamente |
| Escalada de papel/capability | Papéis enumerados e capabilities derivadas; campos protegidos não vêm do cliente | Viewer não edita; cross-workspace e mass assignment negados |
| Remoção do proprietário | Membership owner é protegida; transferência não ocorre implicitamente | DELETE/rebaixamento do owner: `400` |
| Vazamento em Search/Files | autorização pelo Workspace ocorre antes do ranking/acesso | consultas externas não retornam Project |

Riscos externos permanecem no Backlog: alta cardinalidade/carga, retenção LGPD, identidade oficial, observabilidade corporativa, backup/PITR e KMS.
