# Contrato de integração NEXACT ID

O Connect depende apenas da porta `IdentityProvider`. O adaptador externo aceita bearer JWT e exige: assinatura por JWKS HTTPS, `iss`, `aud`, `sub`, `email`, expiração, algoritmo na allowlist, tolerância máxima configurada e idade máxima. Claims opcionais: `name`, `picture`, `locale`, `roles`.

Variáveis: `NEXACT_ID_ISSUER`, `NEXACT_ID_AUDIENCE`, `NEXACT_ID_JWKS_URI`, `NEXACT_ID_LOGOUT_URI`, `NEXACT_ID_ALGORITHMS`, `NEXACT_ID_CLOCK_TOLERANCE_SECONDS` e `NEXACT_ID_MAX_TOKEN_AGE`. O contrato oficial ainda deve confirmar discovery, authorization, token, userinfo, introspection, revocation, logout, MFA, consentimento e rotação de chaves.

O header de identidade provisório é aceito somente quando `NEXACT_ENV=development`; homologação e produção não possuem fallback. Token inválido retorna ausência de identidade e nunca é persistido ou registrado.
