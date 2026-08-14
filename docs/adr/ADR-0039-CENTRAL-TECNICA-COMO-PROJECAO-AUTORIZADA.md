# ADR-0039 — Central Técnica como projeção autorizada

Status: **Aceita** · Data: 14/08/2026

## Contexto

Technical Item, Response, Review, Review Cycle e Decision já possuem modelos, repositories, workflows e trilhas próprios. A experiência operacional exige uma visão transversal pessoal, por Workspace e por Project, sem criar uma segunda fonte da verdade ou permitir inferência de dados privados por contagens.

## Decisão

A Central Técnica será uma projeção de leitura. Ela consulta as tabelas existentes, calcula estados operacionais derivados e aplica `technicalCapabilities` sobre Project Participation atual antes de formar listas, cards, recortes recentes ou paginação. Search continua provider-based; Notification Center, Activity Feed, Technical History, Audit Log e NEXACT Cloud permanecem serviços distintos.

As contagens são agregadas no servidor sobre o conjunto autorizado. `OVERDUE` continua derivado de prazo e estado acionável. A fila “aguardando decisão” exige capability explícita de decisão; assignment de reviewer é obrigatório para a fila pessoal de revisão. Falha em blocos recentes pode degradar apenas o bloco secundário.

## Consequências

- revogação remove imediatamente listas, counts, Search e deep links;
- nenhuma cache compartilhada de resultados técnicos é introduzida;
- índices `0034` atendem filtros de Workspace, assignee e decider;
- a Central não mede produtividade e não antecipa Worklog, Performance, Live View ou integração CAD;
- paginação é opaca ao cliente e limitada a 100 itens por chamada.
