# ADR-0015 — Hardening, portabilidade e controles operacionais

Status: aceito em 2026-08-02.

## Decisão

Centralizar a obtenção do D1 em um adaptador de runtime, manter repositórios atrás de portas, usar rate limiting persistente, propagar um único correlation ID, validar JWT por configuração restrita e tornar os limites arquiteturais parte do CI. O polling permanece uma implementação substituível de `RealtimeTransport`.

## Consequências

Escala horizontal não depende de memória local para controles de abuso. Uma migração futura para PostgreSQL troca conexão/repositórios, sem alterar domínio ou casos de uso. A inicialização idempotente é isolada por conexão. Integrações reais de identidade, telemetria e backup continuam externas e visíveis no backlog.
