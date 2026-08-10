# NEX-CON-18 — Sincronização e Integridade

Estado: concluído

## Entrega

- endpoint idempotente de sincronização por espaço, cliente e chave;
- operações de renomear, mover, descartar e restaurar com versão esperada;
- replay determinístico de operação concluída e conflito 409 para base obsoleta;
- registro de estado, resultado e falha das operações;
- reconciliação D1↔provider por existência, tamanho e checksum declarado;
- histórico auditável das verificações de integridade;
- provider R2 evoluído com `stat`, sem vazamento da API física ao domínio.

## Operação

Clientes devem gerar uma chave estável por intenção e manter `clientId`. Retry usa a mesma chave. Uma nova intenção usa nova chave e a versão lógica mais recente. Reconciliação não corrige silenciosamente divergências: registra estado degradado para tratamento seguro.

## Limites

Transporte offline em lote, fila durável e reparo automático dependem da infraestrutura corporativa; o contrato atual já preserva idempotência e detecção de conflito.
