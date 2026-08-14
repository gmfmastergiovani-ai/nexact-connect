# ADR-0037 — Review com ciclos e snapshot imutável de versão

Status: Aceita em 14/08/2026.

## Contexto

O NEX-CON-31 já fornece comentários, respostas, menções, anexos e persistência transacional. Uma revisão precisa formalizar rodadas, responsáveis e o objeto analisado sem duplicar colaboração nem confundir conclusão do processo com aprovação.

## Decisão

Modelar `TechnicalReview`, `TechnicalReviewAssignment` e `TechnicalReviewCycle` dentro do módulo de Contexto Técnico. Cada Review possui também um `TechnicalItem`, para reutilizar respostas e anexos. Revisões de arquivo registram snapshot da versão concreta. Novas versões e novos ciclos são explícitos. Transições usam idempotência, optimistic concurrency, autorização atual e outbox atômico.

## Consequências

- V12 revisada permanece distinguível de V13 apresentada como correção.
- ciclos concluídos não são silenciosamente reescritos;
- assignment não concede acesso e reviewer revogado fica somente no histórico;
- não existe segundo sistema de comentários;
- `COMPLETED` não equivale a `APPROVED`; o domínio de decisão fica reservado ao NEX-CON-33.
