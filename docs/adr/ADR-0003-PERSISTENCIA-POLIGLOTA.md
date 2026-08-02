# ADR-0003 — Persistência poliglota controlada

Status: aceita · Data: 2026-08-02

## Contexto e problema

Transações, objetos binários, busca, cache e analytics possuem requisitos diferentes.

## Alternativas

Um banco para tudo; bancos por módulo desde o início; sistema transacional central com stores especializados derivados.

## Decisão

PostgreSQL é o sistema de registro transacional. NEXACT Cloud guarda binários; busca, cache e analytics são especializados e reconstruíveis; broker transporta eventos.

## Consequências

Boa integridade e ferramentas adequadas; requer reconciliação, outbox e governança de lifecycle entre stores.

