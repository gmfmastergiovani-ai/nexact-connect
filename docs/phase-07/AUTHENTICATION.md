# Autenticação Desktop

O Desktop obtém identidade pelo NEXACT ID e apresenta o access token federado ao handshake. O Connect valida issuer, audience, algoritmo, idade e assinatura pelos contratos existentes e estabelece uma sessão opaca `NexactSession` de curta duração.

O cliente não pede cópia manual de tokens. Access/refresh tokens do NEXACT ID e a sessão Connect devem ficar no armazenamento seguro do sistema operacional; nunca em configuração, log, analytics ou crash report. O UUID da instalação não é segredo nem credencial e não contém serial, MAC, CPU ID ou outro fingerprint invasivo.

Logout revoga a sessão remota e remove a credencial local mesmo se a rede falhar. Expiração bloqueia novas chamadas protegidas, muda o estado para `AUTH_REQUIRED` e preserva trabalho CAD local. Revogar a instância invalida todas as sessões CAD associadas. Malware ou sistema operacional comprometido permanecem risco residual fora da capacidade de prova do servidor.
