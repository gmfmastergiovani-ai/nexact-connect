# ADR-0022 — Versões imutáveis no NEXACT Cloud

Status: aceita

## Decisão

Manter a identidade em `logical_files`, o conteúdo em `cloud_objects` e a linha do tempo em `cloud_file_versions`. `current_version_id` e `current_revision_id` identificam diretamente a revisão ativa; `content_version_number` é apenas a sequência amigável. Toda substituição cria objeto, versão e revision ID novos.

Operações de conteúdo exigem `expectedRevision`. O insert imutável e a troca dos ponteiros correntes são condicionais e atômicos no mesmo batch. Divergência retorna 409 e não promove o candidato. Restaurar reutiliza o objeto histórico autorizado, cria outra revisão corrente e registra a origem restaurada.

## Consequências

- histórico e auditoria não são sobrescritos;
- organização e compartilhamentos futuros permanecem ligados ao arquivo lógico;
- custo inclui todas as versões retidas;
- expurgo só poderá remover objetos sem referências e segundo política aprovada.
- retries são idempotentes por arquivo/chave/checksum;
- conteúdo idêntico ao atual é rejeitado, sem deduplicação global cross-tenant;
- nome e pasta continuam pertencendo ao arquivo lógico, não à versão física.
