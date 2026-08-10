# ADR-0023 — Sincronização idempotente e reconciliação explícita

Status: aceita

## Decisão

Deduplicar mutações por `cloud_space_id + client_id + idempotency_key`, exigir `expectedVersion` e persistir o resultado para replay. Verificar a integridade por metadados D1 versus `stat` do provider. Nunca reparar ou apagar automaticamente uma divergência.

## Consequências

Retries não duplicam efeitos; conflitos são observáveis; corrupção ou ausência física gera evidência auditável; filas, alertas e reparos podem evoluir sem mudar o contrato do domínio.
