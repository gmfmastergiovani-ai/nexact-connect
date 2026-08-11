# Communities API — NEX-CON-20

Base: `/api/v1/communities`. Todas as respostas são privadas (`no-store`), correlacionadas e exigem sessão. Erros de UUID/slug privado usam `404` para reduzir enumeração.

| Método | Rota | Capacidade | Limite inicial |
|---|---|---|---|
| `POST` | `/communities` | criar como proprietário | 8/h por usuário |
| `GET` | `/communities?scope=mine\|accessible&limit=…&cursor=…` | listar audiência autorizada | 120/min |
| `GET` | `/communities/{uuid}` | visualizar por UUID | 180/min |
| `GET` | `/communities/by-slug/{slug}` | visualizar por slug | 180/min |
| `PATCH` | `/communities/{uuid}` | editar campos básicos como owner | 60/h |
| `DELETE` | `/communities/{uuid}` | arquivar como owner | 10/dia |
| `GET` | `/communities/{uuid}/settings` | consultar configuração/capabilities como owner | leitura protegida |

## DTO público

Campos de criação/edição: `name`, `description`, `categoryId`, `language`, `visibility`, `rulesSummary`.

Campos como `ownerUserId`, `tenantId`, `contextId`, `trustStatus`, `official`, `verified`, `platformManaged`, `lifecycleStatus`, `createdAt` e `archivedAt` não são vinculados pelo DTO. O servidor deriva identidade/contexto e inicia confiança/lifecycle com valores seguros.

## Visibilidade

- `private`: apenas o owner no Core; não aparece para outro usuário por UUID, slug, listagem ou Search.
- `restricted`: descoberta e leitura autenticada; participação com aprovação será adicionada no NEX-CON-21.
- `public`: descoberta e leitura autenticada conforme a política atual do ambiente privado.

Comunidades arquivadas permanecem consultáveis pelo owner para auditoria, mas deixam de ser descobertas por terceiros.

## Confiança institucional

O contrato público distingue `normal` (Standard), `verified` e `official`; os estados são mutuamente exclusivos e não concedem privilégios de acesso. Alterações de confiança, identidade institucional, ownership técnico ou ciclo de vida de comunidades geridas pela plataforma usam exclusivamente as rotas administrativas descritas em [COMMUNITY-TRUST-API.md](./COMMUNITY-TRUST-API.md).
