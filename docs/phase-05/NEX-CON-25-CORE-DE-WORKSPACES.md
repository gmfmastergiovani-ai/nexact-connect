# NEX-CON-25 — Core de Workspaces

## Resultado

O contexto mínimo do NEX-CON-07 foi promovido ao módulo modular `workspaces`, com Domain, Application, Infrastructure/Persistence, API, Authorization, Events e UI. Não há `WorkspaceV2` nem migração destrutiva.

## Modelo entregue

- `workspace_contexts`: identidade, tipo, lifecycle, slug, descrição, avatar, idioma, timezone, settings, versão e timestamps;
- `workspace_memberships`: infraestrutura mínima Owner/Administrator/Member/Viewer e capabilities explícitas;
- `workspace_preferences`: contexto ativo persistido no backend;
- Projects existentes continuam apontando para o mesmo UUID de Workspace;
- auditoria append-only e `domain_events` registram Create, Update e Archive.

O provisionamento pessoal é idempotente por índice parcial único de owner. TEAM pode ser criado dentro da cota inicial configurada em aplicação. ORGANIZATION é reservado à evolução corporativa. Archived permanece legível e bloqueia escrita; personal não pode ser arquivado.

## Segurança

Audience query exige membership ativa. UUID, slug, rota, preferência e estado React não concedem acesso. DTO rejeita owner, tenant, organization, status, role e capabilities. Mutações usam rate limit e integridade HTTP existente. Textos rejeitam active content e são normalizados em Unicode NFKC.

## UI

O Application Shell possui switcher acessível e responsivo. `/workspaces` oferece lista e criação TEAM; `/workspaces/:id` apresenta Home, resumo, pontos de extensão e configurações básicas. Cards de Projetos, Cloud e Atividade permanecem estruturais conforme o escopo dos próximos prompts.

