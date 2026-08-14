# Autorização do Contexto Técnico

Membership do Workspace não revela Projeto `restricted`. A policy combina owner, administração do Workspace, participação direta, Team ativa e visibilidade do Projeto. Ausência ou revogação resulta em `404` seguro em lista, detalhe, resposta, anexo, Search e deep link.

| Papel efetivo | Ver | Criar | Responder | Editar item | Atribuir | Prioridade/prazo | Resolver/reabrir | Arquivar |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| owner/admin/project manager | sim | sim | sim | sim | sim | sim | sim | sim |
| editor | sim | sim | sim | sim | não | sim | sim | não |
| contributor | sim | sim | sim | não | não | não | não | não |
| viewer | sim | não | não | não | não | não | não | não |
| sem acesso/revogado | não | não | não | não | não | não | não | não |

Responder não concede atribuição, mudança de prioridade/prazo, resolução ou reabertura. Autoria e campos internos nunca vêm do payload. Assignee e menções exigem participação efetiva atual. Arquivos exigem Project Cloud idêntico ao do item. Projeto arquivado reduz o papel a leitura.
