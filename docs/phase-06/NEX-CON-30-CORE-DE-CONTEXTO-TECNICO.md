# NEX-CON-30 — Core de Contexto Técnico

## Resultado

O NEXACT Connect passa a representar processos profissionais estruturados no fluxo `Workspace → Project → Technical Context → Technical Item`, sem confundir processo com conversa cotidiana.

Foram entregues múltiplos contextos opcionais por Projeto, itens `COMMENT`, `ISSUE`, `REQUEST` e `REVIEW`, prioridades, lifecycle mínimo, responsável autorizado, prazo, referência tipada, histórico profissional, auditoria, Activity, Search e notificação de atribuição.

## Decisões

- nenhum contexto é criado automaticamente;
- a sequência `TEC-001` pertence a cada Technical Context;
- UUID permanece identidade interna;
- referência principal é tipada e imutável como fotografia histórica;
- autorização deriva do acesso efetivo ao Projeto e nega por padrão;
- projeto arquivado permite apenas leitura histórica;
- idempotência usa `Idempotency-Key` por contexto e autor;
- atualização/transição usa versão otimista.

## Fora do escopo

Comentários encadeados, workflow completo de pendências, revisão/aprovação, assinatura, Central Técnica e tipos CAD/DNX permanecem para os próximos prompts.

## Evidências

Migration `0030_technical_context_core.sql`, gate `check:technical`, QA A/B/outsider em `qa-api.mjs`, interface responsiva em Project Home e relatório `docs/reports/NEX-CON-30-RELATORIO.md`.
