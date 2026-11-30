# NEX-CON-36 — Projetos, DNX e NEXACT Cloud

Status: concluído localmente em 2026-08-14. Publicação não autorizada nesta execução.

## Entrega

O NexactCAD Desktop passa a negociar a capability `cloudSync` e dispõe do contrato de referência para associar um documento DNX ao Project selecionado. A associação reutiliza o Cloud Root provisionado na Fase 05, o catálogo `logical_files`, versões imutáveis, D1, R2, ACL, checksum, histórico e concorrência otimista existentes. Não foi criado um segundo armazenamento CAD.

O vínculo remoto persiste somente a identidade local aleatória, instalação, usuário autenticado, Workspace, Project, Cloud File e versão-base. Caminhos locais nunca são enviados ou persistidos. Autoria, origem, Workspace e Project são controlados pelo servidor.

## Fluxos

- associação inicial idempotente de um DNX validado por extensão, MIME e manifesto;
- estado `SYNCED`, `LOCAL_AHEAD`, `REMOTE_AHEAD` ou `CONFLICT` calculado contra a versão-base;
- salvar localmente não cria versão Cloud;
- publicar é uma ação explícita, idempotente e protegida por revision ID;
- conflito nunca aplica last-write-wins: oferece baixar cópia remota, manter cópia local ou publicar local após confirmação explícita e nova revalidação;
- download atual ou histórico revalida autorização, transmite checksum e usa nome sanitizado;
- cliente de referência verifica SHA-256, cria backup e exige substituição atômica pelo adapter do desktop;
- Project arquivado ou participação revogada bloqueiam gravação remota na operação seguinte.

## API CAD v1

- `POST /api/v1/cad/cloud/bindings`
- `GET /api/v1/cad/cloud/bindings/{bindingId}`
- `POST /api/v1/cad/cloud/bindings/{bindingId}/publish`
- `GET /api/v1/cad/cloud/bindings/{bindingId}/history`
- `GET /api/v1/cad/cloud/bindings/{bindingId}/content[?versionId=...]`

Todas exigem `NexactSession`, contexto Project atual e revalidação server-side. As mutações exigem `Idempotency-Key`; campos de tenant, autoria, origem e IDs internos não são aceitos do cliente.

## Decisões e limites

- ADR-0036 formaliza identidade, versão-base e resolução segura de conflitos.
- A integração efetiva do adapter no workspace NexactCAD/Electron permanece externa em `INT-007`; o contrato Connect e o cliente de referência estão prontos.
- Não foram antecipados Contexto Técnico completo, Reviews, coautoria, Live View, Worklog, Performance ou merge semântico CAD.
- O texto-fonte recebido termina em `## 113. TESTE PROJECT ARCHIVED` seguido de `Arqu`; o restante foi registrado em `DOC-010` e não foi inferido.

## Qualidade

O gate especializado cobre schema multi-tenant, identidade local única por instalação, DNX, estados, idempotência, concorrência, origem, download seguro, checksum, histórico e revalidação. O quality gate integral encerrou verde em 2026-08-14: build, 34 testes globais, gates de todas as fases e performance. Permanecem apenas os dois advisories transitivos já conhecidos de `image-size`/Vinext, sem correção compatível não disruptiva.
