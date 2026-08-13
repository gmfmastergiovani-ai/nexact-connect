# NEX-CON-29 — Atividades, Histórico e Central de Trabalho

Status: concluído localmente em 2026-08-13.

## Resultado

A página inicial evoluiu para Central de Trabalho contextual ao Workspace ativo. Ela agrega, em uma única requisição, Projetos recentes e ativos, arquivos autorizados do NEXACT Cloud, conversas de Projetos, Activity Feed e resumo da Notification Center. Cada seção possui estado independente; falha secundária não derruba toda a Central.

Workspaces e Projects possuem timeline paginada por cursor com filtros Tudo, Arquivos, Projetos, Pessoas e Comunicação. A leitura recalcula membership e acesso atual ao Project. Revogação remove timeline, itens da Central e deep links protegidos.

## Decisões

- `domain_events` continua sendo a fonte operacional; não há tabela duplicada de Activity Items.
- Audit Log permanece separado e nunca é projetado na Central.
- eventos repetidos de conversa são agregados por ator, conversa e hora apenas na apresentação;
- `user_recent_resources` registra somente abertura de Project, com Workspace e horário, sem duração ou inferência de importância;
- não existe endpoint público de ingestão de Activity Item;
- metadados apresentados usam whitelist mínima;
- Work Intelligence permanece `contract-only`, sem coleta.

## Escopo futuro preservado

`NEXACT Work Intelligence = Live View + Worklog + Performance`. O contrato aceita `applicationId`, `sessionId`, Workspace e Project, mas nenhum evento de sessão é emitido. Live View não transmite nem grava vídeo. Tempo de sessão, atividade relevante e produção/entrega são dimensões distintas e não formam, isoladamente, uma medida de produtividade humana.

## Validação

Migração `0029`, contratos estáticos e QA A/B/outsider cobrem cursor, filtros, evento confiável, cross-workspace, revogação, IDOR/BOLA, ausência de ingestion, Central agregada e falha parcial. Desktop e mobile são verificados no gate visual.
