# Modelo de Review e Review Cycle

## Agregados

`TechnicalReview` pertence a um `TechnicalContext`, deriva `projectId/workspaceId` no servidor e referencia o `TechnicalItem` usado por respostas e anexos. `ReviewAssignment` registra reviewer, papel, ator da atribuição e estado. `ReviewCycle` registra uma rodada sem reescrever rodadas concluídas.

Para arquivo versionado, o snapshot preserva `fileId`, `originalFileVersionId`, número, revision ID, checksum e nome apresentado. A versão corrente é consultada separadamente. Assim, a criação de V13 nunca transfere para V13 o resultado da revisão original de V12.

## State machine

```text
DRAFT → REQUESTED → IN_REVIEW → CHANGES_REQUESTED
                                  ↓
                              RESPONDED → IN_REVIEW → COMPLETED

COMPLETED → REOPENED → IN_REVIEW
estados não terminais → CANCELLED
```

O ciclo usa `OPEN`, `IN_REVIEW`, `WAITING_RESPONSE` e `COMPLETED`. `request`, `respond` e `reopen` criam uma nova rodada quando aplicável; uma rodada concluída permanece imutável. `OVERDUE` é derivado de `dueAt`.

## Consistência

- `expectedVersion` protege Review e transições incompatíveis; revisão obsoleta retorna `409`.
- Cada mutação relevante exige `Idempotency-Key`; a mesma chave com payload diferente retorna `409`.
- Review, Cycle, Technical History, Audit e outbox são escritos no mesmo batch D1 condicionado.

Na Central Técnica, “aguardando revisão” exige assignment ativo e status acionável; “aguardando resposta” deriva de `changes_requested` e autoria da solicitação. Nenhuma heurística por tempo ou último comentário é usada.
- A resposta do NEX-CON-31 grava `reviewCycleId`; uma versão corrigida apresentada fecha o ciclo em espera e abre o ciclo seguinte, sem significar aprovação.
- `ReviewAssignment` nunca concede acesso ao Project ou ao Cloud; somente restringe adicionalmente quem pode executar ações de reviewer.

## Eventos

Eventos: `ReviewRequested`, `ReviewCycleStarted`, `ReviewChangesRequested`, `ReviewResponded`, `ReviewCompleted`, `ReviewReopened` e `ReviewCancelled`. Activity projeta apenas request, changes requested, novo ciclo, conclusão e reabertura; Notifications usa a deduplicação do evento e destinatário.
