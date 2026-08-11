# Contratos da API — NEXACT Cloud

Todos os contratos exigem sessão NEXACT, passam pelo perímetro HTTP comum e retornam `x-correlation-id`. Chaves físicas, bucket, credenciais e secrets nunca fazem parte da resposta.

| Método e rota | Finalidade | Controle principal |
|---|---|---|
| `GET /api/v1/cloud/files` | catálogo, breadcrumb, filtros e paginação | espaço da sessão, limite 1–100 e enums de ordenação |
| `POST /api/v1/cloud/files` | upload proxy | quota, assinatura, `Idempotency-Key` e compensação |
| `PATCH /api/v1/cloud/files/:id` | rename, move, metadados, trash/restore | tenant, allowlist e `expectedVersion` |
| `POST /api/v1/cloud/files/:id/copy` | cópia lógica no mesmo espaço | origem/destino tenant-scoped e auditoria |
| `GET /api/v1/cloud/files/:id/content` | download | autorização atual, auditoria e `no-store` |
| `GET /api/v1/cloud/folders` | listar conteúdo de pasta | parent tenant-scoped |
| `POST /api/v1/cloud/folders` | criar pasta | normalização, parent válido e profundidade máxima |
| `GET /api/v1/cloud/folders/:id` | metadados e breadcrumb | 404 uniforme por espaço |
| `PATCH /api/v1/cloud/folders/:id` | rename, move, metadata, trash/restore | ciclo, profundidade, versão e subárvore |
| `GET /api/v1/cloud/usage` | quota/consumo | espaço pessoal da sessão |
| `GET /api/v1/cloud/files/:id` | arquivo e revisão correntes | espaço da sessão e 404 uniforme |
| `GET /api/v1/cloud/files/:id/versions` | histórico paginado | tenant, `limit` 1–100 e cursor validado |
| `POST /api/v1/cloud/files/:id/versions` | nova revisão imutável | `expectedRevision`, `Idempotency-Key`, quota e compensação |
| `GET /api/v1/cloud/files/:id/versions/:versionId` | detalhe histórico | file/version/tenant vinculados |
| `GET /api/v1/cloud/files/:id/versions/:versionId/content` | download histórico | integridade, auditoria e `no-store` |
| `POST /api/v1/cloud/files/:id/versions/:versionId/restore` | restauração não destrutiva | confirmação do cliente e `expectedRevision` |
| `POST /api/v1/cloud/sync` | mutação sincronizada | idempotência e concorrência otimista |
| `GET /api/v1/cloud/sync/changes` | feed incremental ordenado | cursor opaco por espaço/usuário/cliente, limite 1–100 |
| `GET /api/v1/cloud/sync/state` | estado por cliente/arquivo | sessão, tenant e paginação limitada |
| `POST /api/v1/cloud/sync/content` | nova revisão via protocolo | SHA-256, `expectedRevision`, idempotência e quota |
| `POST /api/v1/cloud/sync/confirm` | confirmar aplicação local | cursor, revisão e checksum ainda correntes |
| `GET /api/v1/cloud/sync/conflicts/:id` | consultar conflito | 404 uniforme e escopo da sessão |
| `POST /api/v1/cloud/integrity` | reconciliação | `head/stat`, tamanho e checksum |
| `GET/POST /api/v1/cloud/files/:id/shares` | ACL | proprietário, validade e permissão |

Parâmetros do catálogo: `folderId`, `q`, `trash`, `extension`, `type`, `owner`, `tag`, `from`, `to`, `sort`, `direction`, `limit` e `cursor`. `sort` aceita `name`, `createdAt`, `updatedAt`, `size` ou `type`.

O upload atual é proxy. O contrato do provider permite evoluir para acesso temporário, multipart e resumable sem mover regras de domínio para o fornecedor.

### Contrato de revisão

`versionNumber` é amigável; `revisionId` é o token técnico de concorrência. Criação e restauração exigem a revisão observada, nunca autoria/checksum fornecidos pelo cliente. Conflito responde `CLOUD_VERSION_CONFLICT` 409 com `currentRevisionId`, `currentVersionId` e `contentVersionNumber`. Conteúdo idêntico responde `CLOUD_REDUNDANT_VERSION` 409.

O protocolo completo, semântica de cursor, estados, retries e catálogo de erros está em [SYNC-PROTOCOL.md](SYNC-PROTOCOL.md).
