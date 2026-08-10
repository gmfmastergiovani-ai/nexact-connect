# NEXACT Connect

Camada colaborativa da Plataforma NEXACT para conectar pessoas, organizações, projetos, documentos e aplicações com contexto, segurança e rastreabilidade.

## Estado

- Fase 00 — Planejamento Estratégico: concluída
- Fase 01 — Fundação da Plataforma: concluída
- Fase 02 — Comunicação: concluída com ressalvas externas registradas
- Fase 03 — NEXACT Cloud: concluída com ressalvas externas registradas
- Implementação atual: Cloud Core consolidado com catálogo, versões, sync, integridade e ACL

## Desenvolvimento local

Requisitos: Node.js 22.13 ou superior.

```bash
npm ci
npm run dev
```

O preview local é servido em `http://localhost:3000`.

## Qualidade

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm run test:api
npm run check
```

## Documentação

- [Índice da Fase 00](docs/phase-00/INDEX.md)
- [Índice da Fase 01](docs/phase-01/INDEX.md)
- [Índice da Fase 02](docs/phase-02/INDEX.md)
- [Índice da Fase 03](docs/phase-03/INDEX.md)
- [Relatório final do hardening da Fase 02](docs/reports/NEX-CON-14A-RELATORIO-FINAL.md)
- [Relatório final da Fase 03](docs/reports/NEX-CON-19A-RELATORIO-FINAL.md)
- [Roadmap oficial](docs/phase-00/NEX-CON-04-ROADMAP.md)
- [Backlog oficial](docs/BACKLOG.md)
- [Decisões arquitetônicas](docs/adr/README.md)

## Arquitetura

A aplicação usa Next.js/Vinext sobre Cloudflare Workers, organizada como monólito modular. Casos de uso e domínio não dependem de transporte ou persistência; integrações externas ficam atrás de portas e adaptadores.
