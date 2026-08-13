# ADR-0030 — Workspace como raiz da colaboração profissional

Status: aceita · Data: 2026-08-13 · Substitui e completa a preparação do ADR-0011.

## Contexto

O NEX-CON-07 criou `workspace_contexts` como fronteira pessoal mínima para Projetos. A Fase 05 precisa promovê-la sem alterar IDs ou perder Projetos existentes e deve manter Community, Group e Workspace como agregados distintos.

## Decisão

Workspace é a entidade raiz do trabalho profissional; Project é uma unidade de trabalho pertencente a um Workspace. A tabela existente é evoluída de forma aditiva. `PERSONAL`, `TEAM` e `ORGANIZATION` são códigos internos; somente TEAM pode ser criado pelo usuário nesta etapa. Um Workspace pessoal é provisionado idempotentemente no primeiro acesso, com membership Owner e preferência ativa persistida no servidor.

UUID é identidade e autorização; slug serve apenas à navegação. Selecionar contexto não concede acesso. Toda consulta exige membership ativa e toda mutação exige policy server-side. Workspace pessoal não pode ser arquivado; TEAM usa soft archive; hard delete permanece bloqueado.

## Consequências

- Projetos e seus `workspace_id` são preservados.
- A migração `0025` adiciona lifecycle, settings, membership e preferência sem recriar a tabela.
- Membership completa, convites, equipes e overrides permanecem no NEX-CON-27.
- Integração Cloud/Connect completa permanece no NEX-CON-28.
- Activity Feed e Work Intelligence permanecem separados de Audit Log e fora deste prompt.

