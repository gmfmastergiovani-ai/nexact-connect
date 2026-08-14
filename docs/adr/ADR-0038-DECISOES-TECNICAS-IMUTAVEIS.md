# ADR-0038 — Decisões técnicas imutáveis e versionadas

Status: aceita em 2026-08-14.

## Decisão

Modelar Decision dentro do domínio Technical Context, vinculada a uma Review e ao Cycle concluído, preservando o snapshot da versão analisada. Correções usam cadeia `supersedes`, nunca edição destrutiva. A Review mantém `currentDecisionId` para concorrência e leitura eficiente.

Capabilities de aprovação são atribuídas explicitamente apenas a owner/administrator no workflow simples. Self-approval é permitido e auditado para esses papéis; os demais papéis não recebem autoridade por inferência.

Blocking Issue é sinal explícito e independente de priority. Qualquer blocking issue válido impede resultados de aprovação.

## Consequências

Há rastreabilidade forte, isolamento multi-tenant e leitura clara de versão decidida versus versão atual. O modelo não representa assinatura digital certificada nem antecipa a Central Técnica do NEX-CON-34.
