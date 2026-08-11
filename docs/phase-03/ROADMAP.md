# Roadmap — Fase 03

| Prompt | Objetivo | Estado |
|---|---|---|
| NEX-CON-15 | Core, providers, objetos, quotas e integração Connect | Concluído |
| NEX-CON-16 | Pastas, organização, pesquisa e lixeira | Concluído e revalidado em 2026-08-10 |
| NEX-CON-17 | Versões, histórico e restauração | Concluído e revalidado em 2026-08-10 |
| NEX-CON-18 | Sincronização, conflitos e reconciliação | Concluído e revalidado em 2026-08-10 |
| NEX-CON-19 | ACL e compartilhamento controlado | Concluído e revalidado em 2026-08-10 |
| NEX-CON-19A | Hardening e encerramento | Concluído e revalidado em 2026-08-10 |

Fase encerrada em 2026-08-10. Próxima fase não iniciada.

O hardening do NEX-CON-16 preservou os contratos posteriores de versionamento, sincronização e ACL. Não houve ampliação de escopo para a Fase 04.

O hardening do NEX-CON-17 separou a revisão técnica da versão lógica geral, preservando compatibilidade com NEX-CON-18/19. Sync avançado, NexactCAD e coautoria não foram antecipados.

O hardening do NEX-CON-18 consolidou feed incremental sequencial, cursor opaco tenant/user/client-scoped, estados, conflitos persistidos, checksum e reconciliação sem reparo automático. Clientes offline nativos, multipart e coautoria permanecem evoluções, sem antecipar a Fase 04.

O hardening do NEX-CON-19 consolidou autorização central por capacidade, grants de usuário/grupo, herança calculada, deny explícito, expiração/revogação, pesquisa e sync autorizados, além da matriz IDOR/cross-tenant. Links externos, guests e principals de domínios futuros permanecem no backlog.

O NEX-CON-19A reauditou toda a Fase 03 após a evolução da ACL, corrigiu rate limits e tratamento de falha do provider, ampliou o fluxo integrado, revalidou UI/acessibilidade e sincronizou a documentação até a migration `0019`.
