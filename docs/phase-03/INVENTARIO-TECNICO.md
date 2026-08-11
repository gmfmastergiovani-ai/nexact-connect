# Inventário técnico — Fase 03 NEXACT Cloud

Data da auditoria: 2026-08-10 · Baseline: NEX-CON-15 a NEX-CON-19

## Arquitetura implementada

```text
CloudPage / clientes Connect
        ↓
/api/v1/cloud/* + perímetro HTTP
        ↓
CloudService / CloudSyncService / CloudAuthorizationService
        ↓
CloudRepository / CloudSyncRepository / AuthorizationRepository / ObjectStorageProvider
        ↓
D1 (metadados, estados, ACL, auditoria) + R2 (bytes privados)
```

O domínio Cloud não importa bindings D1/R2 nem SDK do fornecedor. Containers da camada API compõem portas e adaptadores. O arquivo lógico permanece a identidade estável; versões apontam para objetos imutáveis e nomes/pastas não determinam a chave física.

## Módulos e responsabilidades

| Área | Artefatos principais | Responsabilidade auditada |
|---|---|---|
| Domínio | `cloud.ts`, `sync.ts`, `authorization.ts` | entidades, estados, capacidades, papéis e retry |
| Aplicação | `cloud-service.ts`, `sync-service.ts`, `authorization-service.ts` | casos de uso, quota, integridade, concorrência e decisão central |
| Portas | `ports.ts`, `sync-ports.ts`, `authorization-ports.ts` | contratos independentes de D1/R2 |
| Persistência | repositories D1 | catálogo, versões, feed, cursores, conflitos, grants e auditoria |
| Objetos | `r2-object-storage.ts` | put/get/head/delete, checksum metadata e falha controlada |
| Transporte | 24 rotas `/api/v1/cloud/*` | sessão, validação, rate limits e respostas uniformes |
| Interface | `CloudPage.tsx` e estilos Cloud | catálogo, lixeira, versões, sync e gerenciamento de acesso |
| Integrações | eventos, notificações, Files e Search | projeções autorizadas e anexos contextuais |

## Persistência

Migrations `0009`–`0019` cobrem Cloud Core, hierarquia, cópia lógica, versionamento, sync/integridade e ACL. Entidades principais:

- `cloud_spaces`, `cloud_objects`, `logical_files`, `cloud_folders`;
- `cloud_file_versions`, `cloud_sync_operations`, `cloud_change_feed`;
- `cloud_sync_cursors`, `cloud_sync_states`, `cloud_sync_conflicts`;
- `cloud_integrity_checks`, `cloud_shares`;
- `file_links`, `audit_events` e eventos de domínio associados.

Índices acompanham consultas de catálogo, histórico, feed sequencial, estado por cliente, recurso/principal de ACL e grants criados. Foreign keys protegem relações estruturais; enums polimórficos são validados na aplicação e monitorados como dívida de portabilidade até uma futura reconstrução controlada das tabelas D1.

## APIs inventariadas

- catálogo/uso: arquivos, pastas, detalhes, quota, cópia, lixeira e restauração;
- conteúdo: upload, download atual e histórico;
- versões: lista, detalhe, criação e restauração não destrutiva;
- sync: mutação, conteúdo, changes, state, confirm e conflitos;
- integridade: reconciliação somente sinalizadora;
- acesso: grants genéricos, aliases compatíveis de arquivo/pasta e visões compartilhadas.

Todas passam pelo perímetro comum de correlação, integridade de requisição, proteção cross-site, headers defensivos e erro seguro. Uploads, versões, downloads, sync, ACL, metadados e reconciliação possuem limites por usuário proporcionais ao risco.

## Matriz de cobertura

| Prompt | Implementação real | Evidência de hardening |
|---|---|---|
| NEX-CON-15 | espaços, quota, objetos, provider e Files | compensação, checksum, MIME/magic bytes, limites e falha 503 controlada |
| NEX-CON-16 | árvore, catálogo, cópia e lixeira | profundidade 12, ciclo/self-parent, tenant, concorrência e breadcrumb |
| NEX-CON-17 | versões imutáveis e restauração | revision ID, idempotência, V1→V4 e conflito otimista |
| NEX-CON-18 | feed, cursor, estado, conflito e reconciliação | cursor opaco scoped, checksum, replay e ausência de reparo automático |
| NEX-CON-19 | ACL de arquivo/pasta | grupo dinâmico, herança, deny, expiração, revogação e pesquisa autorizada |

## Documentação e testes

ADRs 0020–0024 registram Core, hierarquia, versões, sync e ACL. A suíte cobre contratos estáticos, API integrada, renderização, segurança, arquitetura, documentação e performance. O QA visual valida desktop 1440×900 e mobile 390×844, incluindo overflow, console, labels, foco inicial e fechamento por teclado dos modais.

