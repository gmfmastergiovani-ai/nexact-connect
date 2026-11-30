# Activity Event Model — NexactCAD

`Presence ≠ Activity ≠ Worklog ≠ Productivity`.

O endpoint Desktop aceita somente `cad.project.opened`, `cad.file.opened`, `cad.file.synced` e `cad.sync.conflict.detected`. Os três primeiros são `EPHEMERAL`; conflito é `OPERATIONAL` e permanece dirigido ao fluxo envolvido. Nenhum deles cria Notification ou entrada ruidosa no Activity Feed.

`cad.file.linked` e `cad.version.published` são eventos derivados pelo servidor. A associação/publicação Cloud já registra Audit e `FileVersionCreated` com `origin=nexactcad`; o feed apenas apresenta essa origem como NexactCAD Desktop, sem duplicar o evento.

Cada ingestão usa idempotency key, fingerprint do payload contextual e recibo com retenção operacional de 30 dias. Retry idêntico retorna o recibo; reutilização da chave com outro conteúdo retorna conflito. Actor, Workspace, Project, File e aplicação são derivados da sessão/contexto/binding. Metadata possui allowlist, limite de 1 KiB e timestamp do cliente apenas informativo, limitado a ±24 horas.

Eventos privilegiados (`decision.approved`, `user.promoted`, `project.deleted`) e telemetria de baixo valor são rejeitados. O envio é assíncrono do ponto de vista do núcleo CAD e sua falha nunca deve bloquear desenho, save ou sync.

