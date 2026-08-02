# NEX-CON-05 — Backend Base

Status: concluído  
Data: 2026-08-02

## Resultado

A fundação adota Next.js 16 + Vinext sobre Cloudflare Workers, mantendo contratos de aplicação e domínio independentes de transporte e infraestrutura. O backend é API First, versionado em `/api/v1` e preparado para D1/PostgreSQL compatível por portas.

## Componentes

- Configuração central validada para development, homologation e production.
- Erros tipados e envelope de resposta consistente.
- Logs JSON estruturados com redação de campos sensíveis.
- Correlation ID e medição de duração por requisição.
- Portas para autenticação, autorização, persistência e health probes.
- Endpoints `/api/v1/health` e `/api/v1/ready`.

```mermaid
flowchart LR
  API["API v1"] --> Handler["Tratamento global"]
  Handler --> Application["Aplicação / portas"]
  Application --> Domain["Domínio"]
  Infra["Infraestrutura / adapters"] --> Application
  Handler --> Logs["Logs e correlação"]
```

## Configuração

Variáveis documentadas em `.env.example`. Nenhuma credencial é incluída. A inicialização falha para ambiente, nível de log ou issuer inválidos.

## Validação prática

- `GET /api/v1/health`: versão, ambiente e status.
- `GET /api/v1/ready`: prontidão da configuração.
- Scripts: lint, typecheck, build e test.

Validação concluída: lint, typecheck, build e 3 testes automatizados aprovados.

## Decisões

- ADR-0009 registra a plataforma de execução.
- A persistência funcional e entidades permanecem fora do NEX-CON-05.
- NEXACT ID será integrado por adapter no NEX-CON-06.
