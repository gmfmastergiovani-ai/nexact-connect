# Inventário técnico — encerramento da Fase 05

Inventário em 2026-08-13: 13 módulos, 69 entidades SQLite, 30 migrations (`0000`–`0029`), 107 rotas de API, 27 componentes TSX, 12 verificadores contratuais e 146 documentos antes deste encerramento.

## Cadeia principal

| Camada | Implementação principal |
|---|---|
| Workspace | `workspace_contexts`, memberships, invitations, preferences, Teams; repository/service/policy e APIs `/workspaces` |
| Project | `projects`, memberships, Team participations, metadata/status history; repository/service/policy e APIs `/projects` |
| Authorization | `AccessPolicy`, `ProjectPolicy`, `WorkspacePolicy`, `AccessService`; papéis e capabilities fechados |
| Connect + Cloud | `project_resource_bindings`, Cloud Space/Root, Files/R2 e conversa/group existentes |
| Activity | projeção autorizada de `domain_events`; API `/activity` e timelines |
| Central | agregação parcial tolerante a falhas em `/work-center`; recentes mínimos por usuário |
| Work Intelligence | somente `WorkEventContract` e namespaces reservados; `collecting=false` |

## Boundaries

- Workspace, Project, Community e Group não compartilham lifecycle ou membership.
- Team pertence ao Workspace; Group não substitui Team.
- Project pertence a um Workspace e agrega referências, não cópias, de Cloud e comunicação.
- Activity não é Audit Log; eventos de segurança não são expostos na timeline.
- D1 mantém estado estruturado; R2 mantém bytes; nenhuma autoridade usa storage do navegador.

## Testes e operações

`check-workspaces`, `check-projects`, `check-access`, `check-integration`, `check-activity` e `check-phase05` cobrem contratos locais. `qa-api` cobre a jornada A/B/outsider, multi-tenancy, IDOR/BOLA, mass assignment, Project restrito, origem dupla, revogação, arquivos/versionamento, Search, Activity, Central e Group gerenciado. O gate inclui lint, tipos, boundaries, documentação, segurança, dependências, build, testes e performance.

