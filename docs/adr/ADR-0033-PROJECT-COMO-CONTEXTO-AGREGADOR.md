# ADR-0033 — Project como contexto agregador

Status: Aceita · Data: 2026-08-13 · Prompt: NEX-CON-28.

## Contexto

Comunicação, Cloud, Search, Notifications e eventos já possuem motores e ownership próprios. A Fase 05 precisa reuni-los sem duplicar regras nem permitir que Project Service aja como usuário privilegiado.

## Decisão

Project agrega recursos independentes por `project_resource_bindings`. A raiz Cloud e a conversa principal são provisionadas idempotentemente. Cada domínio recebe `workspaceId/projectId` como contexto, mas revalida a sessão e a audiência atual. Revogação do Project prevalece inclusive sobre autoria de arquivo ou participation residual.

## Consequências

Há uma experiência unificada e extensível, sem `ProjectChat` ou `ProjectStorage`. Queries integradoras e constraints precisam de regressão multi-tenant. Grupos existentes só poderão ser vinculados por fluxo administrativo futuro que prove mesmo Workspace/Project; migração arbitrária é proibida.
