# Client Compatibility

| Campo | NEX-CON-39 |
| --- | --- |
| API | `v1` |
| cliente mínimo | `1.0.0` |
| major aceito | `1` |
| `projectContext` | `true` |
| `cloudSync` | `true` |
| `technicalContext` | `true` |
| `reviews` | `false` |
| `activity` | `true` |
| `deepLinks` | `true` |
| deprecações | nenhuma |

Capabilities são calculadas pelo servidor e intersectadas com a solicitação do cliente. Mentir a versão ou solicitar capabilities futuras não cria privilégio. Cliente incompatível recebe código, mensagem de atualização, API e versão mínima; não há falha silenciosa.

Estados oficiais do adapter: `DISCONNECTED`, `CONNECTING`, `CONNECTED`, `DEGRADED`, `OFFLINE` e `AUTH_REQUIRED`. O documento Cloud usa `LOCAL_ONLY`, `SYNCED`, `LOCAL_AHEAD`, `REMOTE_AHEAD`, `CONFLICT`, `SYNCING` e `ERROR`. Leituras podem repetir até duas vezes com backoff de 250/750 ms. Mutações não são repetidas sem idempotency key. Timeout padrão: 8 segundos, configurável entre 1 e 30 segundos. Connectivity sugere mínimo de 30 segundos e não substitui autorização.

`activity=true` inclui Presence contextual e ingestão operacional limitada do NEX-CON-38. Heartbeat ocorre a cada 30 segundos, é interrompido offline e não deve bloquear desenho/save/sync. Não significa Worklog ou Performance.

`deepLinks=true` declara parser/handler compatível com as ações documentadas, fila serial e resolução remota autenticada. Não declara que o scheme esteja registrado no sistema operacional; isso depende do instalador e do gate externo `INT-011`.
