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
| `GET/POST /api/v1/cloud/files/:id/versions` | histórico/nova versão | versão esperada e objetos imutáveis |
| `POST /api/v1/cloud/sync` | mutação sincronizada | idempotência e concorrência otimista |
| `POST /api/v1/cloud/integrity` | reconciliação | `head/stat`, tamanho e checksum |
| `GET/POST /api/v1/cloud/files/:id/shares` | ACL | proprietário, validade e permissão |

Parâmetros do catálogo: `folderId`, `q`, `trash`, `extension`, `type`, `owner`, `tag`, `from`, `to`, `sort`, `direction`, `limit` e `cursor`. `sort` aceita `name`, `createdAt`, `updatedAt`, `size` ou `type`.

O upload atual é proxy. O contrato do provider permite evoluir para acesso temporário, multipart e resumable sem mover regras de domínio para o fornecedor.
