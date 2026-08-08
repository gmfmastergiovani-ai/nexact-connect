# ADR-0016 — Grupo como contexto de conversa

Data: 2026-08-08  
Status: aceita

## Contexto

Grupos precisam de papéis, convites e administração próprios, mas mensagens, recibos e atualização realtime já possuem contratos estáveis no módulo de conversas.

## Decisão

Modelar grupo como agregado colaborativo independente ligado a exatamente uma conversa `kind='group'`. A membership de grupo e os participantes da conversa são atualizados atomicamente no mesmo batch. A listagem de conversas privadas filtra exclusivamente `kind='direct'`.

## Consequências

- mensagens e transporte são reutilizados sem duplicação;
- autorização administrativa permanece no domínio de grupos;
- vínculo exige reconciliação caso uma futura persistência distribuída substitua o batch D1;
- novos contextos colaborativos podem adotar o mesmo padrão por contrato, não por dependência direta.

