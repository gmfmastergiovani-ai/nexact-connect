# ADR-0031 — Project como unidade de trabalho do Workspace

Status: aceita · Data: 2026-08-13 · Evolui ADR-0011 e complementa ADR-0030.

## Contexto

O NEX-CON-07 já criou `projects`, UUIDs, `workspace_id`, memberships, metadados, histórico e pastas. A implementação autorizava principalmente pelo proprietário e criava implicitamente no Workspace pessoal. A Fase 05 exige colaboração contextual sem criar `ProjectV2`, trocar identidade ou antecipar ACL granular.

## Decisão

`Project` permanece o agregado existente e toda nova criação exige `workspaceId` validado contra uma membership ativa. A audiência e as capacidades básicas são herdadas do Workspace: owner/administrator pode criar, editar, alterar status e arquivar; member apenas visualiza nesta etapa. `project_memberships` permanece como extensão futura e não substitui a policy do Workspace.

O lifecycle oficial é `DRAFT → ACTIVE ↔ ON_HOLD`, `ACTIVE → COMPLETED`, `COMPLETED → ACTIVE` quando reaberto e qualquer estado não arquivado → `ARCHIVED`. O archive é lógico. Código é único apenas dentro do Workspace e nunca é identidade ou credencial. Disciplina principal e disciplinas relacionadas suportam projetos multidisciplinares. Metadados profissionais usam allowlist na tabela existente; não criam CRM.

O vínculo Cloud é uma referência lógica opcional (`cloud_root_folder_id`), sem duplicar bytes ou criar estruturas obrigatórias. Eventos de domínio alimentam integrações futuras; Audit Log permanece separado da futura timeline.

## Consequências

- UUID, ownership, Workspace, versão, referências e histórico legados são preservados.
- A migration `0026` é aditiva e preenche responsável/timezone sem mover projetos entre Workspaces.
- Equipes, convites, papéis e overrides completos permanecem no NEX-CON-27.
- Integração operacional Cloud/Conversas permanece no NEX-CON-28; Activity Feed no NEX-CON-29.

