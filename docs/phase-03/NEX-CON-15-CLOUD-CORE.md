# NEX-CON-15 — NEXACT Cloud Core e Armazenamento

Estado: concluído

## Entrega

- módulo Cloud com domínio, aplicação, repository D1 e provider R2;
- espaços multi-tenant preparados para usuário, organização, workspace e projeto;
- quota configurável com incremento atômico e compensação em falha;
- separação formal entre arquivo lógico e objeto físico;
- API autenticada de uso/quota;
- migração progressiva de registros existentes sem duplicação de bytes;
- Files do Connect delega o lifecycle físico ao Cloud e preserva autorização contextual, notificações e pesquisa.
- uploads diretos e contextuais aceitam `Idempotency-Key`, fazem replay do mesmo resultado e rejeitam reutilização para conteúdo diferente;
- downloads Cloud são autorizados em cada acesso, auditados e entregues com cache privado desabilitado;
- classificação técnica inicial `internal` fica nos metadados, sem derivar identidade ou chave do nome;
- lifecycle incompleto não é publicado: falhas compensam objeto/quota e ficam disponíveis para reconciliação.

## Limites

O limite consolidado de upload permanece em **21 MiB para o envelope HTTP multipart**, reservando overhead do protocolo; o arquivo validado permanece em até **20 MiB**. Não houve aumento silencioso do perímetro. Multipart resumable, scan de malware, quota comercial e provider corporativo permanecem pendentes e explícitos.

## Contratos

- [API Cloud](CLOUD-API.md)
- [ADR do Cloud Core](../adr/ADR-0020-NEXACT-CLOUD-CORE.md)
- [Threat model da Fase 03](../security/THREAT-MODEL-FASE-03.md)

## Relação entre identidade, revisão e bytes

```text
logical_files
  ├─ organização e identidade permanentes
  ├─ current_version_id/current_revision_id
  └─ content_version_number
          │
          ▼
cloud_file_versions (append-only)
          │ object_id
          ▼
cloud_objects → provider privado
```

O catálogo e a pesquisa consultam somente o arquivo lógico atual. Histórico é carregado sob demanda e paginado; uma nova versão nunca altera pasta, nome ou vínculos contextuais.
