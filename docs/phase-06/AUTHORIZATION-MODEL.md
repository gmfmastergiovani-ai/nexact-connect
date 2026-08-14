# Autorização do Contexto Técnico

Membership do Workspace não revela Projeto `restricted`. A policy combina owner, administração do Workspace, participação direta, Team ativa e visibilidade do Projeto. Ausência ou revogação resulta em `404` seguro em lista, detalhe, resposta, anexo, Search e deep link.

| Papel efetivo               | Ver | Criar | Responder | Editar item | Atribuir | Prioridade/prazo | Resolver/reabrir | Arquivar |
| --------------------------- | --: | ----: | --------: | ----------: | -------: | ---------------: | ---------------: | -------: |
| owner/admin/project manager | sim |   sim |       sim |         sim |      sim |              sim |              sim |      sim |
| editor                      | sim |   sim |       sim |         sim |      não |              sim |              sim |      não |
| contributor                 | sim |   sim |       sim |         não |      não |              não |              não |      não |
| viewer                      | sim |   não |       não |         não |      não |              não |              não |      não |
| sem acesso/revogado         | não |   não |       não |         não |      não |              não |              não |      não |

Responder não concede atribuição, mudança de prioridade/prazo, resolução ou reabertura. Autoria e campos internos nunca vêm do payload. Assignee e menções exigem participação efetiva atual. Arquivos exigem Project Cloud idêntico ao do item. Projeto arquivado reduz o papel a leitura.

## Capacidades de Review

| Ator efetivo                |   Ver/criar | Solicitar | Iniciar/alterações/concluir | Responder | Reabrir/cancelar | Gerenciar reviewers |
| --------------------------- | ----------: | --------: | --------------------------: | --------: | ---------------: | ------------------: |
| owner/admin/project manager |         sim |       sim | somente se assignment ativo |       sim |              sim |                 sim |
| editor                      |         sim |       sim | somente se assignment ativo |       sim |              não |                 não |
| contributor                 |   ver/criar |       não |                         não |       sim |              não |                 não |
| viewer                      | somente ver |       não |                         não |       não |              não |                 não |
| sem acesso/revogado         |         não |       não |                         não |       não |              não |                 não |

As capacidades são `VIEW_REVIEW`, `CREATE_REVIEW`, `REQUEST_REVIEW`, `START_REVIEW`, `COMMENT_REVIEW`, `REQUEST_CHANGES`, `RESPOND_REVIEW`, `COMPLETE_REVIEW`, `REOPEN_REVIEW`, `CANCEL_REVIEW` e `MANAGE_REVIEWERS`. Assignment é uma restrição adicional e nunca uma concessão de acesso. `Reviewer ≠ Approver`; nenhum papel recebe capacidade de aprovação nesta etapa.
## NEX-CON-33 — Decision

Todo participante autorizado pode visualizar decisões conforme o acesso atual ao Project. Somente owner/administrator recebem `CREATE_TECHNICAL_DECISION`, `APPROVE_TECHNICAL_ITEM`, `APPROVE_WITH_COMMENTS`, `REJECT_TECHNICAL_ITEM`, `SUPERSEDE_TECHNICAL_DECISION` e `REOPEN_AFTER_DECISION`. Reviewer, editor, contributor e project manager não recebem essas capabilities implicitamente. Self-approval é permitido apenas a esse Approver explícito e sempre auditado.

## Central Técnica

A Central não define capabilities. Primeiro resolve Projects acessíveis pelo mesmo Authorization Engine; depois calcula listas e counts. A fila pessoal de Review exige assignment ativo. A fila de Decision exige capability explícita de decisão. IDs manipulados de Workspace/Project são ocultados como inexistentes. UI reflete as filas, mas nunca é autoridade para responder, revisar, decidir, reabrir ou atribuir.

## Projeções e entregas derivadas

Activity, Search, Central e Notifications não reutilizam indefinidamente a autorização registrada no evento. O acesso é revalidado no momento da leitura ou entrega, incluindo expiração de participação direta e status da Equipe. Uma atribuição, menção, notificação antiga, History ou Audit jamais concede capability.
