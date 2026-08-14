# NEX-CON-34 — Central Técnica, Pesquisa e Integração

Estado: **implementado localmente; quality gate e QA visual nesta execução; publicação não autorizada.**

## Entrega

- área `/technical` integrada ao Application Shell;
- escopos pessoal, Workspace e Project, seis views, filtros, ordenação e paginação;
- cards calculados por summary queries autorizadas;
- revisões e decisões recentes com versão analisada × atual inequívoca;
- Project Home e Central de Trabalho com atalhos e resumos sem duplicar a Central;
- Search existente ampliado com providers distintos de Technical Context, Item, Review e Decision;
- deep links para os detalhes existentes, revalidados no servidor;
- observabilidade sem PII para escopo, resultados, falha parcial e latências;
- migration `0034` somente com índices orientados às queries reais.

## Segurança e privacidade

O conjunto de Projects é resolvido antes da agregação por Workspace membership, participação direta, Team, owner, visibilidade e `technicalCapabilities`. Project e Workspace manipulados retornam `404` seguro. Counts, nomes, filenames, reviewers, decisores, versões e snippets são produzidos somente a partir do conjunto autorizado. Revogação é imediata porque a baseline não guarda cache transversal da Central.

## Integrações preservadas

Search reutiliza seus providers e filtro contextual. Notifications reutilizam eventos/deduplicação do NEX-CON-31. Activity permanece resumo de eventos de alto valor; Technical History conserva o processo detalhado; Audit Log conserva segurança e governança. Arquivos e versões continuam no NEXACT Cloud. Nenhum Worklog, score, Performance, ranking, Live View, entidade CAD ou assinatura certificada foi implementado.

## Evidências

O teste `check:technical-center` cobre dataset multi-workspace, filas derivadas do workflow, vencido acionável versus resolvido histórico, nova versão após Decision, counts privados, revogação, cross-workspace, IDOR/BOLA, Search hooks, índices, falha parcial contratual e orçamento local. A regressão da Fase 06 e o gate completo são executados antes do fechamento.

## Pendência da fonte

O arquivo de prompt recebido termina literalmente em `## 78. CONTROLE DE`. Nenhum requisito posterior foi inventado. Os itens 1–77, completos, são a baseline desta entrega; o trecho ausente deve ser reenviado e conciliado antes do NEX-CON-34A caso contenha critérios adicionais.
