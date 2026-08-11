# NEX-CON-17 — Versionamento e Histórico

Estado: concluído e revalidado em 2026-08-10.

## Resultado

O versionamento permanece dentro do Cloud Core. `logical_files` conserva a identidade, o nome, a pasta e os vínculos; `cloud_file_versions` registra revisões imutáveis; `cloud_objects` guarda os bytes físicos privados.

```text
logical_file A1
  current_version_id ───────────────┐
  current_revision_id = R3          │
  content_version_number = 3        │
                                     ▼
  V1/R1 ──> object 01     V2/R2 ──> object 02     V3/R3 ──> object 03
```

Cada versão possui UUID, revision ID técnico, número amigável, parent, objeto, checksum, tamanho, MIME, origem allowlisted, comentário sanitizado, autor derivado da sessão, timestamp, estado e metadados técnicos. A consulta comum usa os ponteiros correntes e não carrega o histórico.

## Concorrência e atomicidade

Criação e restauração exigem `expectedRevision`. O insert da revisão e a troca dos ponteiros usam o mesmo batch D1, ambos condicionados ao revision ID observado. Uma divergência retorna `CLOUD_VERSION_CONFLICT` 409 com a revisão e o número correntes; o candidato físico é compensado e a versão válida permanece intacta.

Retries usam `Idempotency-Key` no escopo `cloud-version:{fileId}` e checksum. O mesmo retry retorna a revisão já criada; a chave usada para conteúdo diferente retorna conflito.

## Restauração e integridade

Restaurar V1 quando V3 é atual cria V4 referenciando o objeto validado de V1. V1, V2 e V3 não são alteradas. O fluxo confirma objeto, tenant, tamanho e checksum; não aumenta quota porque reutiliza bytes já contabilizados.

Upload idêntico à versão atual é rejeitado como `CLOUD_REDUNDANT_VERSION`. Não há deduplicação global nem exposição de hashes entre tenants.

## APIs e interface

- histórico paginado, detalhe e identificação da versão atual;
- criação idempotente de versão com comentário;
- download atual ou histórico auditado e `no-store`;
- restauração confirmada e não destrutiva;
- autoria, origem, tamanho, data, comentário e revision ID na interface;
- estado de conflito com atualização explícita, sem overwrite automático.

## Eventos e observabilidade

São persistidos `FileVersionCreated`, `FileVersionRestored`, `FileVersionConflict` e `CurrentVersionChanged`, além dos eventos de auditoria. Payloads usam IDs técnicos e métricas agregáveis, sem conteúdo ou PII desnecessária.

## Limites preservados

Não foram implementados coautoria, merge, CRDT/OT, locks, comparação semântica, sync completo ou integração funcional com NexactCAD. Retenção, legal hold e expurgo aguardam política corporativa.
