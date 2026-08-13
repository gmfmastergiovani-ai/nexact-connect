# Contrato futuro — NEXACT Work Intelligence

Status: ponto de extensão; nenhuma coleta ativa.

`WorkEventContract` contém `eventId`, `userId`, `workspaceId`, `projectId?`, `applicationId`, `sessionId?`, `eventType`, `timestamp` e metadata mínima tipada. Namespaces reservados: `work.session.started`, `work.session.ended`, `work.project.opened`, `work.project.closed`, `work.document.modified` e `work.deliverable.created`.

Aplicações futuras incluem NexactCAD Desktop, Mobile e outros produtos NEXACT; o contrato não é específico ao CAD. Antes de ingestão real serão obrigatórios autenticação da aplicação, schema versionado, idempotência, autorização contextual, limites, retenção, transparência, finalidade e RIPD/LGPD.

## Princípios

- Live View: janela autorizada, sob demanda, somente leitura por padrão, espectadores visíveis e sem gravação contínua por padrão.
- Worklog: sessões e eventos objetivos, nunca vigilância oculta.
- Performance: tempo de sessão, atividade relevante e produção/entrega são dimensões distintas.
- CPU, mouse, teclado, idle ou aplicação aberta isoladamente não representam produtividade humana.
- Relação futura: Workspace → Project → Work Session → Live View Session.
