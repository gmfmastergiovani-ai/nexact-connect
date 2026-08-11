# Contrato de integração NEXACT ID

Data-base: 2026-08-10

## Implementado

- porta `IdentityProvider`, independente do transporte e do fornecedor;
- validação de bearer JWT por JWKS HTTPS com assinatura, `iss`, `aud`, idade máxima, tolerância de relógio e allowlist `RS256`/`ES256`;
- claims obrigatórios `sub` e `email`; claims opcionais `name`, `picture`, `locale` e `roles`;
- issuer completo preservado, inclusive quando possuir path de tenant;
- sessão opaca aleatória armazenada somente como SHA-256, cookie `HttpOnly`, `SameSite=Lax`, `Secure` fora de desenvolvimento, expiração e revogação local;
- dispositivos com fingerprint hasheado, limites de entrada e auditoria de início/revogação de sessão;
- falhas JOSE registradas somente por código, sem token ou claims.

## Adapter do ambiente privado Sites

No deploy privado, o ingresso autenticado do Sites projeta a identidade do
visitante nos headers `oai-authenticated-user-id`,
`oai-authenticated-user-email` e `oai-authenticated-user-full-name`. O
`IdentityProvider` converte essa identidade em uma sessão opaca do Connect,
mantendo o mesmo isolamento, expiração e auditoria aplicados ao adapter JWT.
Esses headers pertencem à fronteira confiável do ingresso e não são uma API
pública de autenticação do produto.

## Adapter temporário de desenvolvimento

Os headers `x-nexact-development-*` criam identidades somente quando `NEXACT_ENV=development`. Homologação e produção não aceitam esse fallback. Ele existe para testes locais e não representa login oficial, consentimento, MFA ou federação concluída.

## Dependência externa

O NEXACT ID oficial ainda deve fornecer e aprovar:

- discovery OIDC e endpoints de authorization, token, userinfo, introspection, revocation e logout;
- issuer, audience, JWKS, algoritmos, política e cadência de rotação de chaves;
- contrato final de claims, papéis, organizações, MFA, consentimento e step-up;
- credenciais/client registration segregados por ambiente e processo de rotação;
- eventos ou SLA de revogação e desativação de usuário;
- SLA/SLO, suporte, contingência e comportamento durante indisponibilidade.

## Configuração

Variáveis: `NEXACT_ID_ISSUER`, `NEXACT_ID_AUDIENCE`, `NEXACT_ID_JWKS_URI`, `NEXACT_ID_LOGOUT_URI`, `NEXACT_ID_ALGORITHMS`, `NEXACT_ID_CLOCK_TOLERANCE_SECONDS` e `NEXACT_ID_MAX_TOKEN_AGE`. Valores reais entram somente pelo cofre do ambiente.

Até o fechamento das dependências externas, o adapter JWT é tecnicamente preparado, mas a integração corporativa não deve ser declarada concluída.
