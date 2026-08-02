# ADR-0012 — Separar identidade de perfil do Connect

Status: aceita · Data: 2026-08-02

## Contexto

Nome, e-mail, foto e sujeito pertencem ao NEXACT ID, enquanto preferências profissionais e de interface pertencem ao Connect.

## Decisão

Manter espelho mínimo sincronizado em `user_profiles` e dados exclusivos em `connect_profiles`, `user_preferences` e `user_presence`. Nenhuma credencial ou preferência global do ecossistema é duplicada.

## Consequências

Ownership e retenção ficam claros; telas precisam compor dados do ID e Connect, e eventos de lifecycle do ID devem reconciliar o espelho.
