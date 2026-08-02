# NEX-CON-08 — Perfil e Configurações

Status: concluído  
Data: 2026-08-02

## Separação de responsabilidades

`user_profiles` contém somente o espelho mínimo sincronizado do NEXACT ID. `connect_profiles` contém título, bio, especialidades, disponibilidade, locale e timezone específicos do Connect. Preferências, presença, organizações e sessões possuem stores separados e políticas próprias.

## APIs autenticadas

- `GET/PATCH /api/v1/me/profile`
- `GET/PATCH /api/v1/me/preferences`
- `GET/PATCH /api/v1/me/presence`
- `GET /api/v1/me/organizations`
- `GET /api/v1/me/sessions`

## Capacidades

- Tema system/light/dark, idioma, acessibilidade, notificações, privacidade, interface e página inicial.
- Presença online/away/busy/invisible/offline preparada para propagação realtime futura.
- Participação em múltiplas organizações sem gestão corporativa antecipada.
- Dispositivos e sessões visíveis sem expor token, fingerprint ou localização.
- Auditoria das alterações locais.

## Privacidade

Identidade continua pertencendo ao NEXACT ID. Localização não é inferida. Presença invisível resulta em `visible=false`. APIs de sessão retornam somente metadados necessários ao usuário.

## Validação

Lint, typecheck, build e testes aprovados. O preview confirmou atualização persistente do perfil, tema escuro, presença ocupada, listagem segura da sessão ativa e suporte a organizações ainda vazio por padrão.
