# ADR-0005 — RBAC escopado com evolução para ABAC

Status: aceita · Data: 2026-08-02

## Contexto e problema

Autorização precisa ser compreensível no MVP e comportar regras corporativas futuras.

## Alternativas

ACL por recurso; ABAC completo imediato; RBAC puro; RBAC com escopo e contexto.

## Decisão

Adotar RBAC deny-by-default, atribuições por workspace/recurso e expiração. Contexto e classificação podem restringir. ABAC será adicionado por casos comprovados e políticas versionadas.

## Consequências

Modelo auditável e implementável; exige matriz de permissões e cuidado com exceções/herança.

