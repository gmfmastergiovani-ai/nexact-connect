# ADR-0032 — Autorização por origem e revogação imediata

Status: Aceita · Data: 2026-08-13 · Prompt: NEX-CON-27.

## Decisão

Workspace continua sendo a fronteira mínima de identidade profissional. O acesso ao Project é calculado no servidor a cada requisição a partir de fontes ativas: papel no Workspace, participação direta e participação por Equipe. Projetos `workspace` herdam leitura do Workspace; projetos `restricted` exigem proprietário, administração do Workspace, participação direta ou Equipe vinculada.

Papéis do Workspace: proprietário, administrador, gerente de projetos, colaborador e visualizador. Papéis do Project: gerente de projeto, editor, colaborador e visualizador. Capabilities são derivadas no servidor; o cliente não pode atribuí-las. A precedência para gestão é proprietário do Project, proprietário/administrador/gerente do Workspace e gerente direto/via Equipe. Para leitura, qualquer fonte ativa suficiente concede acesso; remover uma fonte não invalida outra fonte independente.

Membership, convite, Equipe e participação usam lifecycle explícito. Remoção é lógica e consultada imediatamente, sem cache de autorização. O proprietário não pode ser removido ou rebaixado por esses endpoints. Referências cross-workspace são rejeitadas. Negação ocorre por padrão e recursos não autorizados retornam `404` quando sua existência é sensível.

O hardening NEX-CON-29A fixa a sincronização de recursos contextuais: revogar a última origem arquiva o participante da conversa e remove sua membership do Group gerenciado; uma origem independente ainda válida preserva ambas. Expiração e lifecycle da Team são verificados em Project, Search, Activity e Group. Team pode ser editada e arquivada; o arquivamento revoga participações derivadas e reconcilia os recursos do Project.

## Consequências

- Search e Files repetem o mesmo predicado de audiência para impedir vazamento lateral.
- Eventos de domínio e Audit Log registram convite, aceitação, alteração de papel, vínculo e revogação.
- Futuras regras ABAC e negações explícitas deverão estender uma resolução central, preservando a precedência e a rastreabilidade desta decisão.
