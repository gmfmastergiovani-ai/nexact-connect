# Estratégia de migração — Project legado → Workspace

## Premissa constatada

Desde a migration `0001`, `projects.workspace_id` é obrigatório e protegido por foreign key. Portanto, a evolução não realoca projetos válidos: o Workspace já associado é a fonte de verdade. A migration `0025` garantiu membership do proprietário no Workspace; a `0026` completa o modelo profissional.

## Migration `0026_warm_betty_ross.sql`

É aditiva: acrescenta código, tipo, disciplinas, responsável, timezone, datas, conclusão e referência Cloud. Para registros existentes:

1. mantém `id`, `workspace_id`, `owner_user_id`, status, settings, versão e timestamps;
2. define o proprietário como responsável inicial;
3. herda o timezone do Workspace;
4. garante membership owner idempotente no Project;
5. cria índices para código contextual e previsão;
6. executa `PRAGMA optimize`.

O teste automatizado executa a migration em base vazia e em baseline legada, verificando UUID, Workspace, owner, responsible, timezone, versão e membership. Rollback destrutivo de colunas não é automatizado no SQLite: o retorno seguro é rollback de aplicação mantendo as colunas desconhecidas, ou cópia transacional para schema anterior após backup verificado.

