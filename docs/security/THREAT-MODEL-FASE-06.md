# Threat Model — Fase 06

## Ativos e fronteiras

Ativos: conteúdo profissional, responsáveis, referências e histórico. Fronteiras: NEXACT ID → API → Authorization Engine → D1; referências Cloud continuam em R2/D1 existentes.

| Ameaça | Controle | Evidência |
|---|---|---|
| IDOR/BOLA em contexto/item | acesso efetivo ao Projeto e 404 seguro | QA A/B/outsider |
| Workspace member em Projeto restrito | policy exige visibilidade ou participação | `TechnicalContextPolicy` |
| cross-project/workspace reference | cadeia recurso→Projeto validada | repository + QA |
| assignee spoofing | identidade com acesso ativo | repository |
| mass assignment | allowlist de payload | service + QA |
| corrida de número | contador atômico + unique indexes | migration + 32 alocações |
| retry duplicado | chave idempotente por contexto/autor | índice + QA |
| lost update | `expectedVersion` | conflito 409 |
| XSS | normalização, bloqueio de HTML ativo e render React | service/UI |
| vazamento via Search/deep link | provider autorizado + filtro contextual | Search + revogação QA |

Privacidade: dados minimizados, logs sem conteúdo integral, retenção corporativa permanece backlog. Métricas não podem ser usadas como proxy isolado de produtividade individual.
