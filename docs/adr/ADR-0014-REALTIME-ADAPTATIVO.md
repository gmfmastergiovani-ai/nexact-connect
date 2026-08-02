# ADR-0014 — Atualização adaptativa de conversas privadas

Data: 2026-08-02  
Status: aceita

## Contexto

O primeiro corte de conversas precisa receber mensagens sem recarga, mas a infraestrutura oficial de WebSocket, Durable Objects ou broker do ecossistema ainda não foi definida.

## Decisão

Adotar polling autenticado de um segundo como transporte equivalente inicial, preservando contratos HTTP e o módulo de domínio para substituição por WebSocket/SSE sem alterar a interface. Digitação expira em cinco segundos; entrega, leitura e mensagens são persistidas.

## Consequências

- entrega funcional e degradável na infraestrutura atual;
- custo e latência superiores a um canal push;
- reconexão é inerente a cada request;
- WebSocket/SSE, backpressure e fan-out ficam explicitamente no backlog, antes de escala produtiva.
