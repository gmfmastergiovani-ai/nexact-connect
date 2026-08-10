# Contratos da API — NEXACT Cloud

Todos os contratos exigem sessão NEXACT, passam pelo perímetro HTTP comum e retornam `x-correlation-id`. Chaves físicas, bucket, credenciais e secrets nunca fazem parte da resposta.

| Método e rota | Finalidade | Controle principal |
|---|---|---|
| `POST /api/v1/cloud/files` | upload proxy | quota, validação, `Idempotency-Key`, compensação |
| `GET /api/v1/cloud/files` | catálogo/metadados | isolamento pelo espaço da sessão |
| `GET /api/v1/cloud/files/:id/content` | download | autorização atual, auditoria, `no-store` |
| `GET /api/v1/cloud/usage` | quota/consumo | espaço pessoal da sessão |
| `GET/POST /api/v1/cloud/files/:id/versions` | histórico/nova versão | versão esperada e objetos imutáveis |
| `POST /api/v1/cloud/sync` | mutação sincronizada | idempotência e concorrência otimista |
| `POST /api/v1/cloud/integrity` | reconciliação | `head/stat`, tamanho e checksum |
| `GET/POST /api/v1/cloud/files/:id/shares` | ACL | proprietário, validade e permissão |

O upload atual é proxy por compatibilidade e simplicidade operacional. O contrato do provider permite evoluir para acesso temporário, multipart e resumable sem mover regras de domínio para o fornecedor.
