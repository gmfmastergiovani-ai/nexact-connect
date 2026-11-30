# NEX-CON-38 — Presença, Atividade e Colaboração CAD

Status: concluído localmente para os requisitos legíveis 1–113; o arquivo recebido termina durante a lista do item 114 e a continuação está em `DOC-012`.

## Entregas

- Presence contextual por sessão CAD, Project e File opcional, agregada por pessoa.
- TTL de 90 s, heartbeat recomendado de 30 s e encerramento em logout, revogação, remoção/troca de Project.
- Consultas CAD e Project Home com autorização atual e contagem privada.
- Eventos `EPHEMERAL`/`OPERATIONAL` com allowlist, metadata limitada, relógio servidor e idempotência efetiva.
- `FileVersionCreated` de origem `nexactcad` apresentado como `nexactcad-desktop`, sem Activity duplicada.
- UI compacta e acessível no painel CAD e Project Home, com transparência e sem ranking.
- Migration `0037_cad_presence_activity.sql`, modelos, ADR, privacidade, API, Threat Model, Roadmap e Backlog.

## Segurança e falhas

Actor, aplicação, Workspace, Project e File são server-owned. Binding combina usuário+instância+Project e Cloud READ. Projetos/arquivos cruzados retornam deny/404; eventos privilegiados e mass assignment são rejeitados. Heartbeat/eventos recebem rate limit, presença expira sem logout e Activity é best-effort para não interromper o núcleo CAD.

## Escopo preservado

Não foram implementados Live View, captura, vídeo, Worklog, Performance, CPU/input telemetry, coautoria, edição simultânea ou CAD Entity Presence. A hierarquia futura Workspace → Project → User → Application Session → Work Events permanece apenas compatibilidade arquitetônica.

## Quality gate

O gate especializado valida migration, TTL, agregação, expiração, troca/revogação, allowlist, spoofing, cross-scope, idempotência, retenção e exclusões. Em 14/08/2026, o quality gate integral ficou verde: build de produção concluído, arquitetura validada e 42 de 42 testes aprovados. Permanecem os dois advisories transitivos conhecidos de desenvolvimento em `image-size`/Vinext.
