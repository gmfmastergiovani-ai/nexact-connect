# Protocolo de Sincronização Cloud v1

## Identidade e ordem

Toda chamada exige sessão. `clientId` identifica uma instalação lógica e aceita 1–64 caracteres seguros. A ordem é `cloud_change_feed.sequence`, monotônica no banco; timestamps servem apenas para observabilidade. Cursor é um UUID opaco armazenado no servidor e escopado por `cloud_space_id + user_id + client_id`.

## Fluxo de download

1. `GET /sync/changes?clientId=X&cursor=C&limit=50`.
2. Aplicar itens na ordem recebida.
3. Baixar bytes pela rota privada quando `content_changed` exigir.
4. Verificar tamanho e SHA-256.
5. `POST /sync/confirm` com cursor, revisão e checksum.
6. Persistir o novo cursor local somente após confirmação.

Uma consulta sem cursor inicia em zero. `nextCursor` representa a última sequência devolvida; `hasMore` indica nova página. Reutilizar cursor de leitura é determinístico, mas o avanço do checkpoint evita reaplicar eventos. Cursor adulterado, inexistente ou de outro usuário/espaço/cliente retorna `CLOUD_SYNC_CURSOR_INVALID` 404.

## Fluxo de upload

`POST /sync/content` é multipart com `clientId`, `idempotencyKey`, `fileId`, `expectedRevision`, `checksumSha256`, `comment` opcional e `file`. A API recalcula SHA-256, usa o caso de uso canônico de nova versão e devolve a nova revisão. Nunca sobrescreve o objeto corrente.

Mutações de metadados usam `POST /sync` com `rename|move|trash|restore`. `expectedRevision` é o contrato atual; `expectedVersion` permanece aceito temporariamente para clientes web legados. Rename/move alteram somente metadados. Trash gera tombstone lógico e restore não recria os bytes.

## Confirmação e estado

`POST /sync/confirm` recebe `clientId`, `fileId`, `revisionId`, `checksumSha256` e cursor opcional. Se a revisão/checksum já não forem correntes, retorna 409 e cria conflito. `GET /sync/state` devolve no máximo 100 estados do cliente, opcionalmente filtrados por arquivo.

## Conflitos

O registro contém `id`, arquivo, cliente, revisão esperada, revisão corrente, estado, estratégia e datas. `GET /sync/conflicts/:id` aplica 404 tenant-scoped. Nesta fase, resolução é explícita no cliente; o servidor não executa merge nem last-write-wins.

## Códigos de erro

| Código | HTTP | Retry | Significado |
|---|---:|---|---|
| `VALIDATION_ERROR` | 400 | não | campo, limite ou formato inválido |
| `UNAUTHORIZED` | 401 | após autenticar | sessão ausente/inválida |
| `NOT_FOUND` | 404 | não | recurso ausente ou fora do escopo |
| `CLOUD_SYNC_CURSOR_INVALID` | 404 | reiniciar discovery | cursor ausente, adulterado ou fora do escopo |
| `REVISION_CONFLICT` | 409 | não automático | base local obsoleta |
| `CLOUD_SYNC_CONFIRMATION_CONFLICT` | 409 | não automático | confirmação não corresponde ao estado corrente |
| `CLOUD_CHECKSUM_MISMATCH` | 409 | não automático | bytes diferem do hash declarado |
| `CLOUD_SYNC_IN_PROGRESS` | 409 | sim | mesma intenção ainda processando |
| `CLOUD_SYNC_INVALID_TRANSITION` | 409 | não | transição de estado proibida |
| `CLOUD_QUOTA_EXCEEDED` | 409 | não | quota insuficiente |
| `PAYLOAD_TOO_LARGE` | 413 | não | envelope acima de 21 MiB |
| `RATE_LIMITED` | 429 | após `retryAfterSeconds` | limite por usuário excedido |
| `INTERNAL_ERROR` / `CLOUD_PROVIDER_UNAVAILABLE` | 500/503 | sim | falha transitória classificada |

Retries transitórios usam backoff exponencial com jitter, teto de cinco minutos e mesma chave idempotente.
