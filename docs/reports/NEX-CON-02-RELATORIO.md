# Relatório de conclusão — NEX-CON-02

Status: concluído em 2026-08-02.

## Resultado

Foram modeladas **61 entidades lógicas** em 12 agrupamentos. O sistema de registro recomendado é PostgreSQL; binários permanecem no NEXACT Cloud; busca, cache, analytics e eventos são persistências complementares e derivadas.

## Relacionamentos e decisões de destaque

- Usuários participam de organizações e workspaces por associações N:M.
- Projetos, conversas e arquivos pertencem ao contexto do workspace.
- Mensagens possuem sequência por conversa, revisões e anexos por referência.
- Arquivos têm identidade lógica e versões imutáveis ligadas ao Cloud.
- Papéis, permissões e atribuições escopadas formam o núcleo de autorização.
- Outbox/inbox garantem propagação rastreável e idempotente.

## Riscos e encaminhamentos

Hot partitions, integridade de referências polimórficas, retenção, divergência de busca e residência de dados foram documentados. O modelo é coerente com as fronteiras do NEX-CON-01 e está preparado para o detalhamento de segurança do NEX-CON-03.
