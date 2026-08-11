# Relatório — NEX-CON-23

Data: 2026-08-11 · Estado: concluído tecnicamente

## Entregas

Diretório técnico, taxonomia hierárquica, tags controladas, filtros, autocomplete, seções, paginação, relevância explicável, relacionadas, estatísticas agregadas, analytics minimizado, administração confiável e UX desktop/mobile. O ADR-0028 formaliza a separação entre curadoria oficial, ranking orgânico e Search transversal.

Migration `0023_robust_shadowcat.sql`: categorias, associações, tags, estatísticas, métricas, assignments administrativos, `is_featured`, índices, catálogo inicial, backfill, triggers e `PRAGMA optimize`.

## Evidências

- testes da árvore: parent, self-parent, parent inexistente, ciclo e profundidade;
- API integrada: nome exato/parcial, descrição, tag, categoria, idioma, ordenação, cursor, autocomplete, relacionadas e mass assignment;
- teste P0 “Projeto Ultrassecreto”: zero exposição por nome, termo parcial, categoria, contagem, slug, autocomplete e Search Service;
- usuário comum recebe `403` ao tentar criar categoria global;
- regressão de Communities 20–22, Search, Authorization, grupos, notificações e Cloud;
- p95 local da família Communities: 203 ms, orçamento 1.500 ms; Search: 183 ms, orçamento 1.500 ms.

## Riscos e pendências

Escala externa de alta cardinalidade, busca linguística avançada, cache distribuído e observabilidade corporativa permanecem evolutivos. `SEC-015` continua bloqueado por correção upstream do tooling Vinext; malware scanning, KMS, backup/PITR e decisões DPO permanecem dependências externas. Não há P0/P1 interno conhecido introduzido pelo NEX-CON-23.

Próximo prompt: NEX-CON-24 — CAD Connect e Comunidades Oficiais. Não iniciado neste documento.
