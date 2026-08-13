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
| Confused deputy entre Project e Cloud | Project propaga o ator; Cloud recalcula papel pelo scope Project | usuário revogado não usa Project Service para ler arquivo |
| Cross-project/workspace binding | unicidade de recurso e validação do contexto impedem relação arbitrária | mesmo conversation/file em dois Projects: constraint/deny |
| Autoria como bypass | autoria não prevalece em Cloud Space de Project | autor removido recebe `404` em conteúdo e versões |
| Conversa residual após revogação | participant + acesso atual ao Project são exigidos | mensagem/histórico após remoção: deny |
| Group residual ou confused deputy | Group vinculado é `systemManaged`, reautoriza Project e rejeita mutações genéricas | acesso/mutação após última revogação: deny; outra origem válida: allow |
| Grant direto expirado em Search | participação direta exige `expires_at` futuro e Team ativa antes do ranking | Project/arquivo/conversa/Group expirado não aparece |
| Search pós-revogação | audience é aplicada antes da resposta e owner bypass é excluído em Cloud Project | arquivo/mensagem desaparecem da busca global/contextual |
| Deep link/notificação antiga | URL carrega identidade do recurso, nunca autorização | Project/arquivo/conversa revalidam e negam |
| Activity revela recurso revogado | projeção recalcula Workspace/Project por item e não usa autorização histórica | B removido recebe `404`; Central não retorna Project/arquivo/conversa |
| Event injection/mass assignment | Activity API é somente leitura; ator, tenant, tipo e origem derivam de evento confiável | `POST /activity` com ator/admin/outro Workspace: `405` |
| Metadata sensível ou ilimitada | projeção usa whitelist tipada e summary mínima, nunca payload integral | corpo de mensagem, arquivo, token e IP ausentes |
| Cross-workspace na Central | todas as seções recebem Workspace autorizado e Projects permitidos | recurso de A não aparece na Central/timeline de B |
| Recente como vigilância | somente último acesso ao Project, sem duração, idle ou inferência | schema mínimo e sem score |
| Confusão Activity/Audit/Work Intelligence | fontes, acesso e finalidade separados por ADR-0034 | Audit não aparece; Work Intelligence informa `collecting=false` |

Hardening NEX-CON-29A: P0/P1 internas conhecidas foram zeradas após corrigir lifecycle de Team, revogação multi-origem, Group contextual e expiração em Search. Riscos externos permanecem no Backlog: alta cardinalidade/carga, retenção LGPD, identidade oficial, observabilidade corporativa, backup/PITR e KMS.
