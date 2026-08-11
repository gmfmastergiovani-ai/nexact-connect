# Relatório — NEX-CON-22

Data: 2026-08-11 · Estado: concluído tecnicamente

## Entregas e decisões

Foram entregues canais, mensagens comunitárias, discussões, respostas, reações, anexos Cloud, menções/notificações, reports, moderação, Search e UX responsiva. O ADR-0027 registra a reutilização de `messages` por conversa técnica do canal e a separação semântica de discussões.

Migration `0022_old_ikaris.sql`: `community_channels`, `community_discussions`, `community_discussion_replies`, `community_content_reactions`, índices, backfill idempotente de `# geral` e `PRAGMA optimize`.

## Evidências

- lint, typecheck, build, arquitetura, links documentais, segurança, Cloud, Communities, testes Node e performance integrados ao gate;
- QA de API: mensagem/discussão/resposta, edição, reação, upload/download, pin/lock, report, Search privado, ban, XSS, IDOR/BOLA e regressão das fases anteriores;
- QA visual: desktop 1440×900 e mobile 390×844; foco automático, Escape, zero overflow horizontal e console sem erro após correção do compositor;
- p95 local da família Communities abaixo do budget de 1.500 ms durante a suíte integrada.

## Riscos e pendências

Permanecem externos: antivírus/quarentena, KMS, backup/PITR, retenção/DPO e observabilidade corporativa. Permanecem evolutivos: WebSocket/SSE, teste de hot community em escala externa, ACL restrita por papel/grupo e moderação Trust & Safety/appeals. Não há P0/P1 interno conhecido introduzido pelo NEX-CON-22.

Próximo prompt autorizado pela sequência: NEX-CON-23 — Descoberta, Categorias e Diretório. Nenhuma funcionalidade dele foi antecipada.
