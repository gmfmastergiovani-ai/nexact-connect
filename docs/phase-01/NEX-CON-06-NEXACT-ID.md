# NEX-CON-06 — Integração com NEXACT ID

Status: concluído  
Data: 2026-08-02

## Arquitetura

O NEXACT ID é a única autoridade de autenticação. O adapter valida JWTs por JWKS remoto, issuer, audience, expiração e algoritmos permitidos. O Connect não guarda senha, refresh token ou credencial do usuário; cria apenas uma sessão opaca local para autorização e experiência, persistindo o hash do token.

```mermaid
sequenceDiagram
  actor U as Usuário
  participant ID as NEXACT ID
  participant API as Connect API
  participant DB as D1/PostgreSQL adapter
  U->>ID: autenticação centralizada
  ID-->>U: access token curto
  U->>API: POST /api/v1/auth/session + Bearer
  API->>ID: validar assinatura via JWKS
  API->>DB: sincronizar perfil mínimo/dispositivo e sessão hash
  API-->>U: cookie HttpOnly + sessão
```

## Endpoints

- `POST /api/v1/auth/session`: valida identidade e estabelece sessão/dispositivo.
- `GET /api/v1/auth/session`: consulta e renova atividade da sessão.
- `DELETE /api/v1/auth/session`: logout atual.
- `DELETE /api/v1/auth/session?all=true`: revogação de todas as sessões.

## Desenvolvimento

Enquanto o serviço real não fornece discovery/credenciais, somente em `development` é permitido o header explícito `x-nexact-development-subject`. Esse caminho não existe em homologação/produção e não armazena credenciais. A validação de produção sempre exige Bearer JWT do NEXACT ID.

## Segurança e privacidade

- Cookie HttpOnly, SameSite=Lax e Secure fora de development.
- Token de sessão aleatório; somente SHA-256 persiste.
- Dispositivo identificado por fingerprint com hash.
- Auditoria de criação e revogação.
- Sincronização limitada a nome, e-mail, avatar, locale e sujeito.
- Localização aproximada é opcional e nunca inferida pelo servidor.

## Dependências abertas

Discovery, JWKS, claims, logout/revogação e SLA oficiais do NEXACT ID permanecem como gate externo no backlog.

## Validação

Lint, typecheck, build e testes automatizados aprovados. O fluxo local estabeleceu sessão persistente via adapter de desenvolvimento e recuperou a mesma identidade pelo cookie; o build confirmou a rota versionada. A autenticação real permanece condicionada aos endpoints oficiais do NEXACT ID.
