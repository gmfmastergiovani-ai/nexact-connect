# NEX-CON-22 — Canais, Discussões e Conteúdo

Concluído tecnicamente em 2026-08-11.

## Resultado

- canais TEXT/ANNOUNCEMENT, ordem lógica, gestão por capability e `# geral` idempotente;
- mensagens comunitárias sobre o motor da Fase 02, com edição, tombstone, resposta direta, reações e paginação incremental;
- discussões persistentes com título, corpo seguro, tags, respostas rasas, status OPEN/LOCKED/ARCHIVED/REMOVED, pin limitado e moderação auditável;
- anexos no NEXACT Cloud com autorização contextual revogada quando Membership deixa de ser ativa;
- reports de mensagem/discussão/resposta, menções validadas, notificações direcionadas e Search autorizado;
- UI desktop/mobile com loading/vazio/erro/sem acesso/bloqueada/removida, teclado, foco, modais e navegação responsiva.

## Segurança e desempenho

Autorização é recalculada em toda rota. IDs de canal/mensagem/discussão/resposta são vinculados novamente ao `communityId`, impedindo BOLA e moderação cross-community. Conteúdo ativo é rejeitado, payloads administrativos são ignorados, retries de reação não criam duplicatas e spam repetido em 30 segundos é bloqueado. Consultas possuem limites e índices por comunidade/canal/data; autores são resolvidos por JOIN e reações/anexos são agregados por página limitada.

## Fora do escopo

Voz/vídeo, ACL avançada por canal, feed social, gamificação, IA, CAD Connect completo e diretório avançado permanecem fora desta entrega. WebSocket/SSE continua evolução do transporte existente.
