# API de confiança institucional

Base: `/api/v1`. Todas as rotas exigem sessão NEXACT ID e autorização no servidor.

| Método | Rota | Autorização |
|---|---|---|
| `PATCH` | `/admin/communities/{id}/trust` | `platform_admin` para Official; `trust_admin` ou superior para Verified |
| `PATCH` | `/admin/communities/{id}/institutional-identity` | `platform_admin` |
| `GET` | `/communities/{id}/trust-history` | mesma visibilidade autorizada da comunidade |

`action`: `grant_verified`, `revoke_verified`, `grant_official` ou `revoke_official`. `reason` é obrigatório e `internalReference` é opcional. Operações administrativas registram antes/depois, ator, correlação, resultado e latência. DTOs comuns descartam `official`, `verified`, `trustStatus`, `ownerUserId` e `platformManaged`.

A identidade institucional aceita `institutionType`, `institutionId`, `legalName`, `displayName` e, quando aplicável, `productCode`, `productName` e `supportUrl`. Somente `platform_admin` pode alterar também `name`, `slug`, `lifecycleStatus` ou transferir `ownerUserId`; o novo owner deve ser um principal de serviço ativo emitido por `nexact-platform`. Slugs institucionais continuam sujeitos à unicidade e à proteção anti-impersonação.

Revogar confiança não arquiva nem apaga a comunidade. `Official` e `Verified` não atravessam tenant, membership, banimento ou privacidade.
