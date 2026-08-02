# ADR-0009 — Stack web e runtime de fundação

Status: aceita · Data: 2026-08-02

## Contexto

O Connect precisa de múltiplas superfícies, APIs versionadas, renderização eficiente e execução horizontal com caminho de persistência e realtime.

## Alternativas

Frontend e backend separados desde o início; SPA com API isolada; aplicação full-stack modular sobre runtime serverless/edge compatível.

## Decisão

Usar Next.js 16, React 19 e TypeScript estrito com Vinext/Cloudflare Workers. D1 atende o protótipo persistente no Sites; o domínio permanece isolado para futura adoção do PostgreSQL oficial sem contaminar casos de uso.

## Consequências

Entrega vertical rápida, build único e preview integrado. A diferença D1/PostgreSQL exige repositories explícitos, testes contratuais e migrations portáveis. Recursos exclusivos de fornecedor não entram no domínio.
