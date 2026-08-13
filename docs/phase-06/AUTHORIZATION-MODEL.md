# Autorização do Contexto Técnico

## Regra

Membership do Workspace não revela Projeto `restricted`. O servidor combina owner, papel administrativo, participação direta, Team ativa e visibilidade do Projeto. Ausência de acesso resulta em `404` seguro.

| Papel efetivo | Ver | Criar | Editar | Atribuir | Mudar estado | Arquivar |
|---|---:|---:|---:|---:|---:|---:|
| owner/admin/project manager | sim | sim | sim | sim | sim | sim |
| editor | sim | sim | sim | não | sim | não |
| contributor | sim | sim | não | não | não | não |
| viewer | sim | não | não | não | não | não |
| sem acesso/revogado | não | não | não | não | não | não |

Projeto arquivado reduz qualquer papel autorizado a leitura. Assignee precisa manter acesso efetivo ao Projeto. Revogação remove imediatamente listagem, detalhe, Search e deep link.
