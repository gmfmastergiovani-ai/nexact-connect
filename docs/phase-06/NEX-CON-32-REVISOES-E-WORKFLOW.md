# NEX-CON-32 — Revisões, Respostas e Workflow Técnico

Estado: implementação local concluída em 14/08/2026; commit, push e deploy aguardam autorização explícita.

## Entrega

- revisão técnica integrada ao `TechnicalContext` e representada também por um `TechnicalItem` do tipo `review`;
- numeração concorrente `REV-###` por contexto, UUID interno e criação idempotente com fingerprint;
- snapshot imutável do arquivo e da versão originalmente analisada, sem duplicar o binário;
- múltiplos reviewers, lead opcional, assignments históricos e reatribuição;
- ciclos sucessivos e imutáveis, com versão corrigida apresentada associada ao ciclo;
- máquina de estados explícita, transições idempotentes e optimistic concurrency;
- respostas, menções e anexos reutilizando integralmente o mecanismo transacional do NEX-CON-31;
- History, Audit, outbox, Notifications, Activity de alto valor e Search autorizado;
- lista, filtros, criação, detalhe, versões analisada/atual, ciclos, respostas e histórico em Desktop/Mobile;
- resumo de revisões no Project Home.

## Regra semântica

`Review ≠ Comment`, `Review ≠ Decision` e `Review ≠ Approval`.

`COMPLETED` encerra o workflow de análise. Não representa aprovação, assinatura, certificação ou aceite jurídico. Decisões e aprovações pertencem ao NEX-CON-33 e não foram antecipadas.

## Segurança

O tenant e os atores vêm da sessão e do encadeamento `Review → Technical Context → Project → Workspace`. Reviewer precisa manter acesso atual ao Project, capability adequada e assignment ativo. A versão Cloud deve pertencer ao Project da revisão. Payloads com ator, tenant, status, ciclo, timestamps ou campos futuros de aprovação são rejeitados. Revogação bloqueia imediatamente novas ações sem apagar a participação histórica.

## Evidência de qualidade

O teste `npm run check:technical-reviews` cobre modelo e migration, snapshot V12/V13, máquina de estados, idempotência, concorrência, assignment revogado, índices e rollback atômico. O gate completo inclui ainda os testes de NEX-CON-30/31, lint, typecheck, build, regressão, auditoria de dependências e QA responsivo.

## Limites preservados

Não foram implementados aprovação final, consenso/maioria, assinatura digital, comparação semântica CAD, integração funcional NexactCAD, score de produtividade ou Central Técnica do NEX-CON-34.
