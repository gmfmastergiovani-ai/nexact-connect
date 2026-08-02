# Relatório — NEX-CON-10

Data: 2026-08-02  
Estado: concluído

## Documentos e artefatos

- módulo de conversas, APIs `/api/v1`, interface e migration 0003;
- NEX-CON-10 documentado e ADR-0014 registrado;
- backlog de comunicação sincronizado.

## Decisões

- DM única por chave determinística do par;
- tombstone e revisão preservam rastreabilidade;
- polling autenticado é o transporte equivalente inicial.

## Riscos

- polling não é adequado à escala final; WebSocket/SSE e fan-out exigem infraestrutura oficial;
- proteção contra abuso, anexos, reações e grupos pertencem a entregas posteriores;
- retenção legal de conteúdo ainda requer definição de produto e privacidade.

## Impacto

O Connect passa a oferecer comunicação privada funcional sem ampliar o escopo para grupos, comunidades ou arquivos.

## Gate de dependências

Next.js, React, React DOM, RSC e Vite foram atualizados; overrides compatíveis corrigiram PostCSS e Sharp. `npm audit --omit=dev` encerrou com zero vulnerabilidades conhecidas. Os avisos exclusivos de tooling/desenvolvimento permanecem em SEC-014.
