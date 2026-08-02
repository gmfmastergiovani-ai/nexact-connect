# ADR-0002 — Workspace como fronteira colaborativa

Status: aceita · Data: 2026-08-02

## Contexto e problema

Projetos podem reunir múltiplas organizações, logo organização isolada não representa o contexto efetivo de autorização.

## Alternativas

Tenant por organização; tenant por usuário; workspace como fronteira primária com vínculo organizacional.

## Decisão

Workspace é a fronteira de contexto, política e residência para recursos colaborativos. Organizações e convidados participam por memberships explícitas.

## Consequências

Suporta colaboração multiempresa; aumenta a importância de testes de isolamento e requer regra própria para DMs pessoais.

