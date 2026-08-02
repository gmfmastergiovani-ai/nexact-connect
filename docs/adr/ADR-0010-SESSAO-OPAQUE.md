# ADR-0010 — Sessão local opaca sobre identidade NEXACT ID

Status: aceita · Data: 2026-08-02

## Contexto

O NEXACT ID autentica, mas o Connect precisa revogar dispositivos, aplicar autorização local e não deve espalhar access tokens por toda a aplicação.

## Alternativas

Bearer JWT em toda requisição; sessão local contendo tokens do IdP; sessão opaca local referenciando sujeito validado.

## Decisão

Após validar o access token do NEXACT ID, o Connect emite token de sessão opaco em cookie HttpOnly e persiste apenas seu hash, sujeito, dispositivo, validade e estado. Tokens/credenciais do IdP não são armazenados.

## Consequências

Revogação e auditoria por dispositivo ficam sob controle do Connect; requer store disponível e sincronização de eventos de revogação do ID. APIs de terceiros continuarão usando tokens de acesso, não cookies.
