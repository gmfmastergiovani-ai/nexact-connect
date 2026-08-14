# Modelo da Central Técnica

A Central Técnica é uma projeção operacional autorizada dos domínios dos NEX-CON-30 a 33. Não possui tabelas de negócio próprias e não substitui Technical History, Audit Log, Activity Feed, Search ou Notification Center.

## Escopos e visões

- `personal`: somente projetos atualmente acessíveis e ações pertinentes ao ator;
- `workspace`: projetos autorizados de um Workspace com membership ativa;
- `project`: um Project autorizado, resolvido de forma não enumerável.

Visões: Todos, Meus, Pendências, Solicitações, Revisões e Decisões. Filtros aceitos: tipo, status, prioridade, responsável, reviewer, decisor, faixa de prazo e vencidos. Ordenações: prioridade, prazo, atualização e criação. A paginação usa cursor opaco/offset validado e limite máximo de 100.

## Derivações operacionais

| Indicador | Regra |
| --- | --- |
| Minhas Pendências | Technical Item atribuído ao ator e não terminal |
| Aguardando Resposta | Review em `changes_requested` solicitada pelo ator |
| Aguardando Revisão | Review acionável com assignment ativo do ator |
| Aguardando Decisão | Review concluída sem Decision vigente e ator com capability de decidir |
| Vencidos | `dueAt < now` e workflow ainda acionável |
| Prioritários | HIGH/CRITICAL ainda acionáveis |

`OVERDUE` não é persistido. A versão decidida e a versão atual são retornadas separadamente; se V12 foi aprovada e V13 é atual, a UI informa que V13 ainda não possui decisão.

## Consistência e falha parcial

Autorização e agregação são medidas separadamente. Cards usam `SUM/COUNT` no servidor, não carregamento integral no frontend. Revisões e decisões recentes usam blocos independentes; falha secundária apresenta estado localizado sem ocultar a fila principal. Nenhum cache de dados técnicos foi adicionado, eliminando risco de invalidação tardia após revogação nesta baseline.

## Desempenho

Metodologia local: D1/SQLite em memória, dataset controlado multi-workspace, 120 leituras consecutivas após aquecimento, mesma consulta pessoal com agregações e listas. O gate mais recente registra os percentis no output de `check:technical-center`, com orçamento p95 local inferior a 250 ms. O `check:phase06:performance` adiciona 80 amostras após 10 aquecimentos para Context, Item, Response, Review, Decision, History, Search e Authorization. A variação da máquina local impede tratar estes valores como SLO produtivo; detalhes e limitações constam no relatório final. Medição produtiva distribuída permanece `TEC-008`.
