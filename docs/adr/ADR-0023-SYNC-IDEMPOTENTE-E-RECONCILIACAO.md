# ADR-0023 — Feed sequencial, cursor opaco e reconciliação explícita

Status: aceita e ampliada em 2026-08-10

## Contexto

A baseline anterior deduplicava quatro mutações por versão numérica, mas não oferecia change feed, checkpoint seguro, estado por cliente, conflito persistido nem confirmação de integridade. Timestamps não são base confiável para ordem distribuída.

## Decisão

1. Usar a revisão imutável do NEX-CON-17 para concorrência de conteúdo.
2. Produzir feed por sequência D1 autoincremental, capturado quando o arquivo lógico muda.
3. Representar checkpoint por token aleatório persistido e vinculado a espaço, usuário e cliente.
4. Persistir máquina de estados e conflitos como entidades próprias.
5. Recalcular checksum no servidor e reutilizar exclusivamente o serviço canônico de versões.
6. Deduplicar intenção por espaço, cliente e chave; classificar retries com backoff e jitter.
7. Reconciliação apenas sinaliza divergência, órfão e operação travada; nunca corrige ou remove automaticamente.

## Consequências

Clientes recebem deltas ordenados e podem retomar de checkpoints sem depender do relógio. IDOR de cursor/conflito é bloqueado pela própria consulta. O custo é persistência adicional e crescimento do feed; retenção/compactação será definida por métricas. Listagem física reversa de objetos, workers, sync local nativo e transferências resumíveis continuam dependências futuras.

## Alternativas rejeitadas

- timestamp como cursor: sujeito a empate e clock skew;
- cursor autoassinado sem segredo corporativo: aumenta risco operacional;
- last-write-wins: perde intenção e evidência;
- segundo versionador dentro do sync: viola a identidade lógica do NEX-CON-17;
- exclusão automática de órfão: risco direto de perda de dados.
