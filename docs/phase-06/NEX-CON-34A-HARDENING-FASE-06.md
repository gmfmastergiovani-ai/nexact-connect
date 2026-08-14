# NEX-CON-34A — Hardening da Fase 06

Data: 14/08/2026
Estado: concluído localmente; commit local autorizado; publicação não autorizada nesta execução.

## Resultado

A Fase 06 foi auditada do Contexto Técnico à Central Técnica. Não foram criados novos motores, entidades de produto ou integrações futuras. A cadeia Context → Item → Response → Review/Cycle → Decision permanece modular, Project-scoped e apoiada pelos serviços existentes de Cloud, Search, Notifications, Activity, History e Audit.

P0 encontradas: **0**. P1 internas encontradas: **3**, todas corrigidas:

1. destinatários técnicos eram derivados sem revalidar expiração de membership/status da Equipe imediatamente antes da entrega;
2. disponibilidade de reviewer e Activity não consideravam uniformemente a desativação da Equipe;
3. a Central Técnica não resolvia a versão lógica atual de um Technical Item cuja referência principal era `FILE_VERSION`.

Também foi corrigida uma pendência de acessibilidade: os detalhes de Item e Review agora recebem foco programático ao abrir, fecham por `Escape` e devolvem o foco ao controle acionador.

## Evidências consolidadas

- autorização: acesso atual, IDOR/BOLA, cross-workspace, cross-project, mass assignment e confused deputy revalidados;
- respostas: autoria imutável, idempotência, optimistic concurrency, mentions e anexos Project Cloud;
- workflow: lifecycles distintos, transições inválidas bloqueadas, ciclos imutáveis e concorrência otimista;
- versões: Review original V12, versão apresentada V13, Decision específica V13 e V14 posterior sem decisão;
- Decision: authority explícita, rationale obrigatório quando aplicável, blocking issues, self-approval documentado, supersede linear e imutabilidade;
- derivados: Search, Central, Activity e Notifications filtrados por autorização atual;
- segurança: XSS, request integrity, body limits, cookies/sessão, CSP, HSTS, anti-framing, nosniff, COOP/CORP, Permissions Policy, `no-store` e rate limiting;
- acessibilidade: labels, estados vivos, foco inicial e fechamento por Escape nos diálogos técnicos;
- dependências: runtime sem vulnerabilidades conhecidas; dois advisories transitivos de desenvolvimento `image-size`/Vinext permanecem dívida upstream sem downgrade incompatível.

## Teste integrado

O gate `check:phase06` materializa a sequência histórica V12 → resposta → Review/Cycles → V13 → Decision → V14, testa numeração concorrente `TEC`, `REV` e `DEC`, optimistic concurrency, separação de History/Audit/Event e revogação direta/via Equipe para Notifications. Os gates especializados cobrem rollback, retries, reviewers, supersede, contagens autorizadas, Search e isolamento multi-tenant.

## Gate final e validação visual

- `npm run check`: aprovado integralmente;
- lint, typecheck, arquitetura, documentação, segurança, build e performance: aprovados;
- documentação: 174 arquivos com links válidos;
- testes de runtime: 22 aprovados, 0 falhas;
- Central Técnica local: p50 1,88 ms, p95 2,97 ms e p99 4,21 ms;
- health aquecido: p95 1,3 ms para orçamento de 100 ms;
- desktop 1440 × 900 e mobile 390 × 844: sem overflow horizontal;
- Central, Projeto, Search técnico e carregamento de Notifications: aprovados;
- Item e Review: foco inicial no diálogo, fechamento por `Escape` e retorno ao acionador aprovados;
- console do navegador: nenhum erro ou warning novo.

## Escopo preservado

Não foram implementados NexactCAD funcional, comentários CAD, assinatura digital/ICP-Brasil, Worklog, Live View, NEXACT Performance, IA, Empresas, Marketplace ou coautoria. A terminologia de UI permanece “aprovação registrada no NEXACT Connect”.

## Continuação e encerramento

Os itens 81–109 foram recebidos e reconciliados. Dependências, condicionantes, dívida, classificação, performance representativa, QA, documentação, Roadmap, Backlog e recomendação técnica estão consolidados no [Relatório Final](../reports/NEX-CON-34A-RELATORIO-FINAL-HARDENING-FASE-06.md). A pendência `TEC-013` foi encerrada. A ausência documental remanescente limita-se ao trecho do NEX-CON-34 registrado como `TEC-012`.
