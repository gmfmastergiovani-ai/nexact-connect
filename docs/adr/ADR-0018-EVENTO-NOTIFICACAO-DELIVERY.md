# ADR-0018 — Separar evento, notificação e canal de entrega

Data: 2026-08-10
Status: Aceita

## Contexto

Conversas, grupos e arquivos precisam informar usuários sem depender de push, e-mail ou qualquer canal específico. Retentativas e futura execução distribuída exigem idempotência.

## Decisão

Domínios publicam envelopes `DomainEvent`. O `NotificationService` resolve destinatários, preferências e conteúdo mínimo; a persistência aplica chave idempotente por evento, destinatário e canal; um `NotificationDeliveryProvider` realiza a entrega. Nesta fase existe somente `InAppNotificationProvider`.

## Consequências

- domínios permanecem independentes dos canais;
- novos providers não reescrevem regras de geração;
- a outbox registra processamento e prepara workers/filas;
- o processamento síncrono atual deve migrar para relay assíncrono antes de alta escala;
- retenção e canais externos dependem de política e infraestrutura corporativa.
