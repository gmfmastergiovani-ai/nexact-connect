# NEX-CON-18 — Sincronização e Integridade

Estado: concluído e revalidado em 2026-08-10

## Resultado

O NEXACT Cloud possui agora um protocolo incremental baseado em revisão, checksum e sequência monotônica. Data/hora não decide a verdade do conteúdo. O arquivo lógico e o versionamento imutável do NEX-CON-17 permanecem como fontes canônicas; sincronização apenas coordena clientes, não cria uma linha paralela de versões.

## Arquitetura

```mermaid
flowchart LR
  Client["Cliente identificado"] --> API["API sync autenticada"]
  API --> Application["CloudSyncService"]
  Application --> State["Máquina de estados"]
  Application --> Version["CloudService / NEX-CON-17"]
  State --> D1["D1: cursores, estados e conflitos"]
  Version --> D1
  Version --> R2["R2: objetos imutáveis"]
  D1 --> Feed["Feed sequencial por espaço"]
  Feed --> Client
  Reconcile["Reconciliação segura"] --> D1
  Reconcile --> R2
```

Separações: domínio define estados e retry; aplicação orquestra casos de uso; protocolo HTTP expõe recursos; infraestrutura persiste D1/R2; auditoria e logs recebem correlation ID. O domínio não conhece bucket, chave física ou binding Cloudflare.

## Modelo persistente

- `cloud_change_feed`: sequência autoincremental, espaço, arquivo, tipo, revisão, versão lógica, checksum, payload mínimo e instante;
- `cloud_sync_cursors`: token aleatório opaco vinculado a espaço, usuário e `clientId`;
- `cloud_sync_states`: estado por espaço/usuário/cliente/arquivo, checkpoint, erro, tentativa e próximo retry;
- `cloud_sync_conflicts`: divergência explícita entre revisão esperada e corrente;
- `cloud_sync_operations`: idempotência das mutações e uploads;
- `cloud_integrity_checks`: evidência append-only da reconciliação.

Gatilhos D1 capturam criação e alterações do arquivo lógico no mesmo fluxo de persistência. Isso abrange conteúdo, rename, move, metadados, lixeira e restauração. Move/rename não reenviam bytes nem criam versão de conteúdo.

## Máquina de estados

`UNKNOWN`, `SYNCED`, `LOCAL_CHANGED`, `REMOTE_CHANGED`, `UPLOADING`, `DOWNLOADING`, `CONFLICT`, `FAILED`, `RETRYING` e `DELETED`. Transições inválidas são recusadas com `CLOUD_SYNC_INVALID_TRANSITION`. A interface traduz os estados operacionais para Sincronizado, Enviando, Baixando, Conflito e Falha.

## Detecção e resolução

- mudanças remotas: `sequence > checkpoint`, em ordem ascendente e páginas de até 100;
- mudança local: intenção autenticada contendo `clientId`, chave idempotente e revisão observada;
- conteúdo: SHA-256 declarado é comparado ao cálculo servidor; após commit, revisão e checksum canônicos retornam ao cliente;
- concorrência: `expectedRevision` divergiu → conflito persistido e `REVISION_CONFLICT` 409;
- falha transitória: backoff exponencial limitado a cinco minutos com jitter; autenticação, validação, quota, checksum e conflito não são repetidos automaticamente;
- confirmação: somente a revisão/checksum ainda correntes podem avançar o checkpoint para `SYNCED`.

Conflito não é falha genérica. Nenhuma estratégia `last write wins` é aplicada. A versão concorrente válida e seu objeto permanecem intactos.

## Idempotência, interrupção e offline

Retries reutilizam a mesma chave. Uma intenção nova usa nova chave. Repetição com a mesma chave e conteúdo devolve resultado consistente e não cria outra versão. Operações `processing` antigas são sinalizadas como `stuck_sync_state` após 15 minutos; o protocolo mantém `attemptCount` e `nextRetryAt` para um futuro worker. `clientId`, cursor e estado por arquivo formam a base para fila local durável e sessão de sync, mas o cliente offline nativo e transferências multipart/resumable não foram implementados nesta fase.

## Reconciliação

`POST /api/v1/cloud/integrity` compara catálogo e provider por existência, tamanho e checksum; também detecta objeto de metadados sem versão e sync travado. O resultado informa `repairApplied: false`. Órfãos nunca são removidos automaticamente. Inventário físico reverso completo do bucket, alertas externos e reparos supervisionados permanecem no backlog de infraestrutura.

## Segurança

- sessão NEXACT e espaço derivados no servidor;
- cursor opaco vinculado simultaneamente a espaço, usuário e cliente;
- 404 uniforme para cursor, arquivo e conflito fora do escopo;
- checksum sempre recalculado; autoria/origem controladas pelo endpoint;
- limite de payload 21 MiB e arquivo validado de até 20 MiB;
- rate limits: leitura 180/min, mutação 60/min e conteúdo 30/h por usuário;
- defesa cross-site, `no-store`, correlation ID e auditoria de conflitos;
- paginação obrigatória e payload mínimo no feed.

## Escopo futuro preservado

O protocolo aceita `clientId`, origem e revisões independentes para NexactCAD, sincronização de pastas e aplicativos do ecossistema. CRDT, OT, locks distribuídos, coautoria em tempo real, watchers nativos e merge binário não foram antecipados.

## Evidências de aceite

- duas alterações desde a mesma revisão: primeira aceita, segunda `REVISION_CONFLICT`, R2 intacto;
- replay com a mesma chave: uma alteração lógica e uma versão;
- checksum divergente: versão rejeitada e versão corrente preservada;
- cursor: somente sequências posteriores, sem repetição ao avançar checkpoint;
- multi-tenant: cursor, mudança, arquivo, conflito e confirmação de outro tenant retornam 404;
- quality gate, regressão API e QA visual desktop/mobile obrigatórios antes de publicação.

Contrato detalhado: [SYNC-PROTOCOL.md](SYNC-PROTOCOL.md).
