# ADR-0019 — Pesquisa por providers autorizados

Data: 2026-08-10
Status: Aceita

## Contexto

A pesquisa transversal combina domínios com regras de audiência diferentes. Centralizar primeiro todos os registros em um índice sem preservar essas fronteiras criaria risco de enumeração, vazamento por snippets e inconsistência de autorização.

## Decisão

Cada domínio implementa um `SearchProvider` responsável por consultar somente registros acessíveis ao solicitante e convertê-los para um resultado mínimo comum. O `SearchService` valida a entrada, executa providers selecionados, ordena e pagina apenas os resultados já autorizados. O endpoint exige sessão e rate limit.

## Consequências

- a autorização permanece próxima da fonte e é aplicada antes do ranqueamento;
- novos domínios entram sem acoplamento ao agregador;
- a interface e o contrato HTTP não dependem do mecanismo de indexação;
- a implementação D1 atual pode evoluir para índice dedicado por provider;
- paginação por offset e relevância lexical são limites conscientes desta baseline;
- testes negativos entre participantes são obrigatórios em qualquer provider novo.
