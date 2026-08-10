# ADR-0022 — Versões imutáveis no NEXACT Cloud

Status: aceita

## Decisão

Manter a identidade em `logical_files`, o conteúdo em `cloud_objects` e a linha do tempo em `cloud_file_versions`. Toda substituição cria objeto e revisão novos. Operações exigem a versão lógica observada; divergência retorna conflito. Restaurar reutiliza o objeto histórico autorizado, mas cria uma nova revisão corrente.

## Consequências

- histórico e auditoria não são sobrescritos;
- organização e compartilhamentos futuros permanecem ligados ao arquivo lógico;
- custo inclui todas as versões retidas;
- expurgo só poderá remover objetos sem referências e segundo política aprovada.
