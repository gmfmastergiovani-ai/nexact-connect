# Inventário Técnico — Fase 07

Data da auditoria: 14/08/2026 · Escopo: NEX-CON-35 a NEX-CON-39A.

## Baseline real

| Superfície | Estado auditado |
| --- | --- |
| Connect branch | `codex/nex-con-23-publish` |
| Connect HEAD | `39ac1ecfc60f5e5e8f4b78f4a5f92639446cb081` — NEX-CON-35 |
| Alterações 36–39A | locais, ainda sem commit/push/deploy |
| Baseline privada vigente | versão 32, commit `3801fc3e0d5c68d93ad2a8addff3cb3360f890eb` |
| D1 | migrations `0035_cad_integration_core.sql`, `0036_cad_cloud_integration.sql`, `0037_cad_presence_activity.sql` |
| R2 | binding lógico `FILES`; bytes e versões permanecem no Cloud oficial |
| NextCAD branch | `codex/e02-07-release-gate-fixes` |
| NextCAD HEAD | `ee32c1b350cb5a7e94c0d26d54cd535ad99d317c` |
| NextCAD workspace | extensamente sujo por trabalho preexistente; inspecionado somente leitura |
| Integração no NextCAD | registrada como `EPIC-008` futura; adapters, painel, cofre, scheme e QA Electron do Connect ainda não incorporados |

## Componentes e responsabilidades

| Componente | Implementação Connect | Autoridade / condicionante |
| --- | --- | --- |
| CAD Integration Core | `/api/v1/cad`, sessão opaca, instalação, version/capability negotiation | Desktop nunca é autoridade |
| Desktop API Client | `NexactCadConnectClient`, estados, timeout, retry de leitura, fila e ports | implementação Electron concreta externa |
| autenticação | NEXACT ID → `NexactSession`, expiração, logout e revogação server-side | armazenamento seguro depende de Credential Manager/Keychain/libsecret |
| application identity | `nexactcad.desktop` server-owned; versão e UUID aleatório de instalação | não concede acesso isoladamente; sem fingerprint invasivo |
| Workspace/Project | discovery e Project Context por membership/capability atual | revalidado a cada operação |
| DNX binding | identidade local UUID → Project/Workspace/Cloud File/version-base | filename/path não são identidade |
| Cloud/sync/publish | D1 metadata + R2 bytes, checksum, revision, idempotência e conflito explícito | Save local continua independente |
| Technical Context | fachada sobre Items, Responses, Reviews, Cycles, Decisions, Search e Notifications oficiais | sem segundo workflow no CAD |
| Presence/Activity | heartbeat 30 s, TTL 90 s, agregação autorizada, allowlist e recibos | sem produtividade, input telemetry ou feed paralelo |
| Deep Links | scheme mínimo, parser/builders, resolução autenticada, histórico read-only e fila serial | handler/single-instance externos |
| UI | botões Connect → CAD, Project Presence e painel CAD de referência | QA Electron e cofre externo pendentes |
| testes | gates 35–39, hardening 39A, regressão global e QA visual Connect | testes E2E reais Desktop/R2 dependem de ambiente |

## Fronteiras confirmadas

- NexactCAD continua sendo aplicação de autoria e proprietária do arquivo local.
- Connect continua responsável por colaboração, contexto, governança e autorização.
- Cloud continua responsável por armazenamento, integridade e versões imutáveis.
- Falha remota nunca autoriza apagar, substituir ou considerar publicado o trabalho CAD local.
- Não existem Live View, Worklog, Performance, captura, controle remoto, coautoria, locking, IA, Empresas ou Marketplace nesta entrega.

## Condicionantes operacionais verdadeiros

Malware scanning, KMS gerenciado, backup/PITR, carga real, observabilidade produtiva, assinatura do instalador, protocol registration, single-instance e cofre do SO não foram falsamente declarados como resolvidos. Permanecem no Backlog e nos gates de infraestrutura/NextCAD.

