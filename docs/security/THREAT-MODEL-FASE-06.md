# Threat Model — Fase 06

## Ativos e fronteiras

Ativos: conteúdo profissional, responsáveis, referências e histórico. Fronteiras: NEXACT ID → API → Authorization Engine → D1; referências Cloud continuam em R2/D1 existentes.

| Ameaça                                | Controle                                            | Evidência                       |
| ------------------------------------- | --------------------------------------------------- | ------------------------------- |
| IDOR/BOLA em contexto/item            | acesso efetivo ao Projeto e 404 seguro              | QA A/B/outsider                 |
| Workspace member em Projeto restrito  | policy exige visibilidade ou participação           | `TechnicalContextPolicy`        |
| cross-project/workspace reference     | cadeia recurso→Projeto validada                     | repository + QA                 |
| assignee spoofing                     | identidade com acesso ativo                         | repository                      |
| mass assignment                       | allowlist de payload                                | service + QA                    |
| corrida de número                     | contador atômico + unique indexes                   | migration + 32 alocações        |
| retry duplicado                       | chave idempotente por contexto/autor                | índice + QA                     |
| lost update                           | `expectedVersion`                                   | conflito 409                    |
| XSS                                   | normalização, bloqueio de HTML ativo e render React | service/UI                      |
| vazamento via Search/deep link        | provider autorizado + filtro contextual             | Search + revogação QA           |
| response/author spoofing              | autoria exclusiva da sessão e allowlist estrita     | service + QA                    |
| replay com payload divergente         | idempotency key + fingerprint canônico              | repository + QA                 |
| anexo/menção cross-tenant             | Project Participation e Project Cloud revalidados   | repository + QA                 |
| resposta versus resolução concorrente | condição na revisão/status do item                  | batch D1 + QA                   |
| persistência parcial                  | writes condicionados no mesmo batch D1              | teste de falha intermediária    |
| reviewer/actor/status spoofing        | allowlists, ator da sessão e state machine          | service + teste de contrato     |
| assignment como privilege escalation  | acesso atual + capability + assignment ativo        | repository + teste de revogação |
| versão de outro tenant                | cadeia Version → File → Project → Workspace         | snapshot/response validators    |
| transições incompatíveis              | `expectedVersion`, update condicionado e `409`      | teste concorrente               |
| retry duplicando Cycle/Event          | operação única + fingerprint                        | índice e teste idempotente      |
| exposição de Review no Search         | provider Project-scoped antes do ranking            | teste de privacidade/IDOR       |

`reviewId`, `cycleId`, `assignmentId`, resposta e versão são sempre resolvidos a partir da Review e do Project autorizado. Review não contorna Cloud ACL e não concede acesso. O histórico do reviewer revogado permanece, mas qualquer nova ação é negada.

Privacidade: dados minimizados, logs sem conteúdo integral, retenção corporativa permanece backlog. Métricas não podem ser usadas como proxy isolado de produtividade individual.

## Encerramento NEX-CON-34A

O hardening final revalidou isolation Workspace/Project, IDOR/BOLA, spoofing de autor/reviewer/decisor, privilege escalation, mass assignment, attachments cross-tenant, revogação, Search/count privacy, snapshots V12/V13/V14, supersede e concorrência. Nenhuma pendência interna P0/P1 é conhecida.

Condicionantes externos permanecem abertos e não foram reclassificados como defeitos resolvidos: NEXACT ID oficial, malware scanning, KMS/cofre, backup/PITR/restore, retenção/DPO/legal hold, observabilidade/SLO produtivos, scheduler, assinatura digital futura e infraestrutura corporativa. A árvore de produção não possui advisory conhecido; dois advisories high de `image-size@2.0.2` permanecem restritos ao tooling transitivo de Vinext, sem fix compatível na árvore atual.
## NEX-CON-33

Controles específicos cobrem decision spoofing, mass assignment, IDOR/BOLA, bindings cross-project/cross-workspace, approver revogado, self-approval não explícito, salto de estado, duas decisões vigentes, supersede concorrente, rationale malicioso e exposição por Search/Activity/Notification. Decisor e timestamp são server-owned; autorização é revalidada em cada operação; índices parciais e revision tokens garantem consistência.

## NEX-CON-34 — superfície agregadora

| Ameaça | Controle |
| --- | --- |
| count privacy / enumeração | summary query somente após conjunto autorizado; Project privado não contribui nem com zero/um inferível |
| troca de `workspaceId/projectId` | membership e Project Participation revalidados; resposta segura `404` |
| revogação com tela/notificação antiga | nenhuma cache transversal; deep link revalida acesso no backend |
| vazamento por Search/autocomplete/snippet | providers autorizam antes do ranking e filtro contextual reaplica escopo |
| papel global virar approver universal | fila de Decision depende de capability calculada para cada Project |
| N+1/DoS por filtros | queries agregadas, índices `0034`, paginação máxima 100 e rate limit próprio |
| falha secundária | blocos recentes degradam localmente; fila principal não expõe erro interno |
| PII em métricas | logs incluem escopo, counts, falha e latência, sem nomes, títulos, IDs de usuário ou rationale |

Matriz negativa cobre `technicalContextId`, `technicalItemId`, `responseId`, `reviewId`, `cycleId`, `decisionId`, `attachmentId` e `fileVersionId` nos respectivos repositories/deep links, além de Project/Workspace nos filtros da Central.

## NEX-CON-34A — revalidação integrada

O hardening confirmou que autorização na origem do evento não substitui autorização no momento da projeção. Destinatários de notificações técnicas direcionadas são novamente confrontados com membership não expirada e Equipe ativa. Search, Activity e Central aplicam a mesma revogação atual; History e Audit preservam autoria histórica sem conceder acesso. O cenário negativo cobre membership expirada, Equipe arquivada, alvo revogado e versão lógica posterior à referência histórica.
