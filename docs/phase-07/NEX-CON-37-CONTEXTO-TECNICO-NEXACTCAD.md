# NEX-CON-37 — Contexto Técnico dentro do NexactCAD

Status: concluído localmente em 2026-08-14. Publicação não autorizada nesta execução.

## Entrega

O NexactCAD passa a negociar `technicalContext` e recebe uma fachada CAD contextual sobre os domínios oficiais do Connect. Não há cópia autoritativa de Technical Context, Technical Item, Response, Review, Review Cycle, Decision, History, Search, Notifications ou Authorization no Desktop.

A fachada resolve, em toda chamada, sessão → instalação → vínculo DNX → Workspace/Project atual → Cloud File → File Version. IDs manipulados de outro usuário, Project, Workspace, arquivo ou versão retornam indisponibilidade sem revelar existência.

## Experiência

- painel compacto com Project, DNX, versão Cloud atual e aviso `LOCAL_AHEAD`;
- counts de pendências e Reviews, sem métricas de produtividade;
- criação de Comment, Issue e Request sobre arquivo ou versão publicada atual;
- responsável limitado aos participantes ativos e autorizados do Project;
- detalhe, resposta idempotente, edição otimista e transições válidas de item;
- Review com versão analisada versus versão atual, Cycle e Changes Requested;
- resposta de Review relacionando a versão publicada atual sem transformá-la em aprovação;
- Decision exibida por File Version, sem herança para versões posteriores;
- Decisions são somente leitura no CAD; emissão e ações administrativas abrem o Connect;
- navegação histórica delegada a cópia temporária somente leitura, nunca substituição silenciosa;
- pesquisa técnica utiliza Search e filtro contextual existentes.

## Offline e cache

O cache é temporário, não autoritativo, possui TTL de 60 segundos e chave composta por identidade + vínculo. Falha de autorização limpa cache e drafts; logout e troca de usuário também limpam ambos. Um cache válido pode ser exibido offline com aviso de desatualização.

Somente drafts de item/resposta podem ser preservados localmente. Resolve, reopen, Review transition e Decision não entram em fila offline. O draft não contém token e nunca aparece como enviado.

## Segurança e origem

Os payloads CAD não aceitam actor, author, reviewer, approver, Workspace, Project, status ou timestamps. Autoria, referência, Project, Workspace e `presentedFileVersionId` são derivados pelo servidor. As mutações reutilizam os Application Services existentes, seus controles de idempotência, concorrência, menções, anexos, History, Notifications e Audit.

O Audit registra `NEXACTCAD_DESKTOP`; o evento técnico já criado recebe a mesma origem antes de sua projeção, sem duplicar Activity.

## Limites

- Central Técnica completa, emissão de Decision, gestão integral de reviewers e workflows administrativos permanecem no Connect.
- `CAD_ENTITY`, pins, bubbles, markup e referências por coordenadas não foram ativados; dependem de identidade persistente de entidades no DNX.
- Worklog, Live View, Performance e telemetria de mouse/teclado continuam fora do escopo.
- A implementação concreta do cache, draft store, deep link e visualizador histórico no Electron permanece externa em `INT-009`.
- O prompt-fonte termina em `## 108. TESTE — PERFORMANCE`; a continuação ausente foi registrada em `DOC-011` e não foi inferida.

## Qualidade

O gate especializado cobre capabilities, rotas autenticadas, binding contextual, mass assignment, origem, cache/draft, versão analisada versus atual, resposta de Review, Decision read-only, Search e exclusões de escopo. Em 14/08/2026, o quality gate integral ficou verde: arquitetura modular validada, build de produção concluído e 37 de 37 testes aprovados. Permanecem apenas os dois advisories transitivos conhecidos de desenvolvimento em `image-size`/Vinext, sem correção compatível disponível.
