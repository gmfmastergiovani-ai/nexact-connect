# Relatório — NEX-CON-27

Concluído localmente em 2026-08-13.

Documentos criados: especificação do NEX-CON-27, API de acesso, ADR-0032 e este relatório. Arquitetura, modelo de dados, threat model, roadmap, backlog, índice e painel foram sincronizados.

Decisões: autorização contextual por origem; projetos restritos deny-by-default; capabilities derivadas; owner protegido; revogação consultada em D1; Search e Files seguem a audiência do Project.

Validações: lint, TypeScript, build, migration vazia/legada e QA integrada passaram. O QA exercitou convite duplicado idempotente, aceite, Equipe, vínculo restrito, remoção imediata, fonte direta independente, visualizador sem escrita, Search sem vazamento e owner protegido. p95 de autorização: 130 ms; Projects: 96 ms; Search: 110 ms.

QA visual: Workspaces e a gestão de Equipe foram inspecionados no navegador local autenticado, sem erros de console. Layout desktop aprovado; breakpoints até 700 px, formulários em coluna e controles touch foram verificados pelo contrato responsivo automatizado.

Riscos e pendências: identidade federada real, carga externa, observabilidade gerenciada, política DPO/retenção e SEC-015 continuam condicionantes externas já registradas. Transferência explícita de ownership e deny ABAC por sujeito foram mantidos no backlog; não há falha interna crítica conhecida.

Impacto: NEX-CON-28 pode integrar comunicação, notificações e Cloud usando ProjectPolicy consolidada, sem duplicar membros ou permissões.
