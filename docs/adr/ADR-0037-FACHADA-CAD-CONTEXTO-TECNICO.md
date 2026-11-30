# ADR-0037 — Fachada CAD contextual para o domínio técnico

- Status: aceito
- Data: 2026-08-14

## Contexto

O NexactCAD precisa consumir itens, respostas, Reviews e Decisions do arquivo aberto sem se tornar um segundo backend técnico nem aceitar contexto arbitrário do Desktop.

## Decisão

Criar uma fachada CAD que deriva Project, Cloud File e File Version do vínculo autenticado e então delega as operações aos Application Services oficiais. A fachada reduz o resultado ao arquivo atual, suas versões e, quando pertinente, ao Project atual. Ela adiciona origem confiável ao Audit/evento existente e fornece deep links relativos sem credenciais.

O CAD pode criar e responder itens, inclusive apresentar a versão publicada atual como resposta a Changes Requested. A transição da Review continua atômica no serviço existente. Decision é somente leitura nesta fase: a emissão exige a experiência completa e inequívoca do Connect.

Cache e drafts são ports locais não autoritativos, segregados por usuário, com expiração e limpeza na revogação/logout. Mutações sensíveis nunca são enfileiradas.

## Consequências

Autorizações, idempotência, concorrência, History e Notifications permanecem uniformes entre Web e CAD. O painel é intencionalmente contextual e compacto; fluxos administrativos e a Central Técnica completa não são duplicados.
