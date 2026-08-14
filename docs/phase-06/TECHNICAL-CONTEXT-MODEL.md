# Modelo do Contexto Técnico

`TechnicalContext` agrupa processos de um único Projeto. `TechnicalItem` representa, sem entidades paralelas, `COMMENT`, `ISSUE`, `REQUEST` e o `REVIEW` preparado para a próxima etapa. Comentário técnico, pendência, solicitação e conversa possuem semânticas diferentes; resposta técnica pertence ao item, não ao chat.

Tabelas: `technical_contexts`, `technical_context_counters`, `technical_items`, `technical_item_history`, `technical_responses`, `technical_mentions` e `technical_attachments`.

## Lifecycle centralizado

- Comment: `OPEN → RESOLVED | CANCELLED`; `RESOLVED → REOPENED`.
- Issue: `OPEN → IN_PROGRESS → ANSWERED → RESOLVED`, com reabertura e cancelamento explícitos.
- Request: `OPEN → IN_PROGRESS → ANSWERED → CLOSED`, com reabertura e cancelamento explícitos.
- Review usa workflow próprio do NEX-CON-32, ciclos explícitos e snapshot da versão analisada; sua conclusão não representa aprovação.

Estados resolvido, fechado e cancelado não aceitam respostas/edições. Reabertura e cancelamento exigem motivo. `OVERDUE` é derivado de `dueAt`, nunca persiste como workflow. Assignee revogado permanece como referência histórica e aparece indisponível, exigindo reatribuição.

## Respostas, menções e anexos

Respostas são cronológicas, sem threading recursivo. A autoria vem da sessão e é imutável; edição altera somente o corpo, incrementa `version` e grava `editedAt`. Menções são resolvidas apenas contra acesso atual ao Projeto. Anexos referenciam arquivos lógicos ativos dentro de `cloud_spaces(scope_type='project', scope_id=projectId)`; nenhuma cópia ou ACL paralela é criada.

## Concorrência e rastreabilidade

O contador do contexto usa `UPDATE ... RETURNING`. Respostas usam chave idempotente por item/autor e fingerprint canônico. Criação, menções, anexos, histórico, auditoria e outbox são um batch D1 condicionado. Atualizações e transições usam revision token e conflito `409`. Histórico técnico, Audit Log e eventos são trilhas distintas, todas produzidas pelo servidor.

## Reviews e ciclos

`technical_reviews`, `technical_review_assignments`, `technical_review_cycles` e `technical_review_operations` estendem o mesmo domínio. O `TechnicalItem` associado recebe `reviewId/reviewCycleId`, e respostas recebem `reviewCycleId`. O objeto original versionado é um snapshot; versões apresentadas em correções pertencem ao ciclo e não herdam conclusão. Consulte `REVIEW-MODEL.md`.
## Decision

Decision reutiliza Technical Context, Review, Review Cycle e File Version. Não existe domínio paralelo de aprovação. A referência histórica inclui versão/revision/checksum, mas não duplica binários. Decision é imutável; uma correção cria uma substituta.

## Projeção da Central Técnica

A Central Técnica agrega este modelo, Review e Decision somente para leitura operacional. Ela não persiste estado próprio, não infere “aguardando resposta” por ausência de comentário e não transforma `OVERDUE` em status. Consulte `TECHNICAL-CENTER-MODEL.md`.
