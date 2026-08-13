# NEX-CON-27 — Equipes, Participantes e Permissões

Status: concluído localmente em 2026-08-13.

## Entrega

- Convites de Workspace idempotentes, expiráveis, canceláveis, aceitos ou recusados pelo destinatário NEXACT ID.
- Memberships com papéis derivados, owner protegido, histórico lógico e revogação imediata.
- Equipes reutilizáveis dentro do Workspace, com participantes que obrigatoriamente possuem membership ativa no mesmo contexto.
- Lifecycle completo de Equipe: criação, edição de nome/descrição e arquivamento confirmado, auditado e com revogação derivada.
- Participações diretas e por Equipe no Project, com origem exibida na interface.
- Visibilidade `workspace` e `restricted`; dados legados `private` migram para `restricted` para preservar menor privilégio.
- Enforcement em detalhe/lista de Projects, Search e Files vinculados.
- Interfaces responsivas para gestão do Workspace, convites recebidos e acesso do Project.

## Matriz resumida

| Papel/origem | Ler Workspace | Criar Project | Editar Project | Gerir acesso |
|---|---:|---:|---:|---:|
| Proprietário Workspace | sim | sim | sim | sim |
| Administrador Workspace | sim | sim | sim | sim, sem alterar owner |
| Gerente de projetos Workspace | sim | sim | sim | Projects |
| Colaborador Workspace | sim | leitura de Projects `workspace` | não | não |
| Visualizador Workspace | sim | não | não | não |
| Gerente direto/via Equipe | sim | — | sim | Project |
| Editor direto/via Equipe | sim | — | sim | não |
| Colaborador direto/via Equipe | sim | — | conteúdo futuro | não |
| Visualizador direto/via Equipe | sim | — | não | não |

Todos os endpoints exigem sessão, validação de contexto e autorização server-side. Convites e criação de Equipes possuem rate limit. Cross-workspace, IDOR, mass assignment de capabilities, remoção de owner e escalada por visualizador são negados. A migration `0027_left_scarlet_spider.sql` foi validada sobre base legada em memória.

O NEX-CON-29A consolidou a revogação multi-origem: retirar acesso direto preserva Team válida; retirar Team preserva participação direta válida; retirar a última origem remove imediatamente conversa e Group gerenciados do Project. Ações destrutivas e alteração privilegiada exigem confirmação na interface.

Fora de escopo: Feed completo, central de trabalho, empresas e integração colaborativa ampliada permanecem nos próximos prompts. Transferência explícita de ownership e um mecanismo ABAC de `deny` por sujeito permanecem evoluções controladas.
