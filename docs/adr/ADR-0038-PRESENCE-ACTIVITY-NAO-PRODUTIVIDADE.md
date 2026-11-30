# ADR-0038 — Presence e Activity CAD não são Worklog ou produtividade

Status: Aceita em 14/08/2026.

## Contexto

NexactCAD e Connect precisam indicar colaboradores autorizados e transportar poucos eventos objetivos sem criar vigilância, ruído ou um domínio paralelo ao Cloud.

## Decisão

Presence é efêmera, contextual e agregada por usuário, com heartbeat de 30 segundos e TTL de 90 segundos. Activity do cliente usa allowlist e recibos idempotentes; publicação Cloud enriquece o evento autoritativo existente com a origem CAD. Sinais não constituem Worklog, sessão de trabalho ou produtividade.

D1 é o adapter transitório disponível, com expiração e cleanup; a porta permite futura infraestrutura distribuída. Live View, captura, telemetria de entrada, coautoria e CAD Entity Presence ficam fora do escopo.

## Consequências

O modelo protege privacidade e mantém o feed legível, mas não oferece presença instantânea abaixo do TTL nem métricas de trabalho. QA no Electron/NextCAD e calibração produtiva continuam externos.

