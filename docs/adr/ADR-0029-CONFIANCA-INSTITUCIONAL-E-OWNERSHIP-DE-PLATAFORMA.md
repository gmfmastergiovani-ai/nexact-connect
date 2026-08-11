# ADR-0029 — Confiança institucional e ownership de plataforma

Status: Aceita · Data: 2026-08-11

## Decisão

Comunidades usam um único nível mutuamente exclusivo: `normal`, `verified` ou `official`. `Verified` atesta uma organização; `Official` identifica uma comunidade administrada ou reconhecida pela Plataforma NEXACT e é o nível superior. Portanto, **Standard ≠ Verified ≠ Official** e não existem booleanos combináveis.

Alterações de confiança ficam fora dos DTOs comuns e exigem `platform_admin` para Official ou `trust_admin`/`platform_admin` para Verified. Cada concessão ou revogação preserva registro histórico, ator, razão, estado anterior/posterior e auditoria append-only.

Comunidades oficiais usam um principal técnico `nexact-platform`, sem credencial ou login especial. A identidade institucional é separada do usuário técnico por `community_institutional_identities`. Ownership oficial não pode ser transferido pelos fluxos comuns.

## Consequências

- Impersonação e slug hijacking são bloqueados antes da persistência.
- O bootstrap oficial é idempotente e não sobrescreve configuração viva.
- Status pode sinalizar apresentação/relevância somente após autorização e nunca altera visibilidade.
- Homógrafos Unicode avançados continuam risco residual e exigirão catálogo/revisão futura.
