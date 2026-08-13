# Modelo do Contexto Técnico

## Agregados

`TechnicalContext` agrupa processos de um único Projeto. Um Projeto pode ter zero ou vários contextos. `TechnicalItem` contém número humano, tipo, conteúdo seguro, prioridade, estado, responsável, prazo e uma referência principal.

Tabelas: `technical_contexts`, `technical_context_counters`, `technical_items` e `technical_item_history`.

## Numeração e concorrência

Cada contexto mantém contador próprio. A alocação é feita por `UPDATE ... RETURNING`, protegida também por índices únicos de sequência e número. A identidade canônica é UUID; o número é somente apresentação.

## Lifecycle

`OPEN → IN_PROGRESS | CLOSED | CANCELLED`; `IN_PROGRESS → OPEN | CLOSED | CANCELLED`. Estados terminais não reabrem nesta fundação. Cancelamento exige motivo. Arquivamento é soft delete e só ocorre em item fechado/cancelado; contexto só arquiva sem itens ativos.

## Referências

Tipos iniciais: `PROJECT`, `FILE`, `FILE_VERSION`, `FOLDER`. Existência, pertença ao Projeto e acesso são validados no servidor. `resourceLabel` e `resourceVersion` preservam a fotografia histórica; V13 nunca substitui silenciosamente uma referência criada sobre V12. Arquivos não são copiados.

## Histórico e auditoria

`technical_item_history` atende a experiência profissional. `audit_events` atende segurança e governança. São trilhas distintas. Eventos de domínio alimentam Activity; atribuições relevantes alimentam Notification Service.
