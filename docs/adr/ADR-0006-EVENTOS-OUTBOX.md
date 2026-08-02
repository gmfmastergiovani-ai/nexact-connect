# ADR-0006 — Eventos via outbox e entrega ao menos uma vez

Status: aceita · Data: 2026-08-02

## Contexto e problema

Gravação no banco e publicação direta no broker podem divergir em falhas parciais.

## Alternativas

Publicação best-effort; transação distribuída; change data capture; outbox transacional.

## Decisão

Persistir mudança e evento na mesma transação; relay publica no broker. Consumidores usam inbox/idempotência. Ordem somente por agregado quando necessária.

## Consequências

Evita eventos perdidos sem 2PC; aceita duplicatas e consistência eventual, exigindo observabilidade e reconciliação.

