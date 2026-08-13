# NEX-CON-26 — Projetos e Estrutura de Trabalho

Status: concluído localmente em 2026-08-13.

## Resultado

O módulo do NEX-CON-07 foi evoluído sem entidade paralela. Project é unidade de trabalho obrigatoriamente ligada a Workspace autorizado, com UUID estável, código profissional opcional, tipo extensível, disciplina principal e relacionadas, responsável, datas, timezone, metadados allowlisted, lifecycle e archive lógico.

## Estrutura e integrações

- Domain/Application/Infrastructure/API/UI preservados no monólito modular.
- `ProjectPolicy` explicita view/create/edit/archive/manage e herda membership do Workspace.
- Search pesquisa nome, código, descrição e metadados depois de autorizar a audiência.
- Eventos `ProjectCreated`, `ProjectUpdated`, `ProjectStatusChanged` e `ProjectArchived` são auditados; notificações só existem quando houver outro destinatário autorizado.
- Cloud Root permanece referência lógica opcional. Arquivos e conversas reutilizam seus motores existentes.
- Work Intelligence e NexactCAD recebem apenas o identificador contextual futuro; nenhuma medição ou integração funcional foi criada.

## Interface

`/projects` usa o Workspace ativo, pesquisa, filtros por status/disciplina/tipo, ordenação e criação profissional. `/projects/:projectId` oferece breadcrumb, resumo, lifecycle, configurações, archive e estrutura Visão Geral/Arquivos/Conversas/Atividade/Equipe sem dados fictícios.

## Limites

NEX-CON-27 entregará equipe e papéis granulares. NEX-CON-28 completará Cloud/Comunicação. NEX-CON-29 entregará timeline. Hard delete, ACL paralela, CRM, produtividade, NexactCAD e Contexto Técnico permanecem fora do escopo.

