# Client Compatibility

| Campo | NEX-CON-35 |
| --- | --- |
| API | `v1` |
| cliente mínimo | `1.0.0` |
| major aceito | `1` |
| `projectContext` | `true` |
| `cloudSync` | `false` |
| `technicalContext` | `false` |
| `reviews` | `false` |
| `activity` | `false` |
| deprecações | nenhuma |

Capabilities são calculadas pelo servidor e intersectadas com a solicitação do cliente. Mentir a versão ou solicitar capabilities futuras não cria privilégio. Cliente incompatível recebe código, mensagem de atualização, API e versão mínima; não há falha silenciosa.

Estados oficiais do adapter: `DISCONNECTED`, `CONNECTING`, `CONNECTED`, `DEGRADED`, `OFFLINE` e `AUTH_REQUIRED`. Leituras podem repetir até duas vezes com backoff de 250/750 ms. Mutações não são repetidas sem idempotency key. Timeout padrão: 8 segundos, configurável entre 1 e 30 segundos. Connectivity sugere mínimo de 30 segundos e não substitui autorização.
