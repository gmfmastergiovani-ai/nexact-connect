# Painel Executivo — NEXACT Connect

Atualizado em: 2026-08-02 após NEX-CON-10A

## Status geral

- Fase atual: 02 — Comunicação
- Sprint atual: Sprint 04 — Comunicação privada
- Prompt atual: NEX-CON-10A — Hardening da Plataforma (concluído)
- Conclusão da Fase 01: 100% (5/5 prompts)
- Conclusão macro do projeto: 18% (Fases 00 e 01 + primeiro corte da Fase 02)

## Roadmap

- ✅ Fase 00 — Planejamento Estratégico
- ✅ Fase 01 — Fundação da Plataforma
- 🔄 Fase 02 — Comunicação
- ⏳ Fase 03 — NEXACT Cloud
- ⏳ Fase 04 — Comunidades
- ⏳ Fase 05 — Projetos e Workspaces
- ⏳ Fase 06 — Contexto Técnico
- ⏳ Fase 07 — NexactCAD
- ⏳ Fase 08 — Empresas
- ⏳ Fase 09 — Marketplace
- ⏳ Fase 10 — Inteligência Artificial
- ⏳ Fase 11 — Workspace Colaborativo

## Sprints da Fase 01

| Sprint | Objetivo | Prompts | Estado | Progresso |
|---|---|---|---|---:|
| 01 | Backend e identidade | 05, 06 | Concluída | 100% |
| 02 | Domínios fundamentais | 07, 08 | Concluída | 100% |
| 03 | Experiência base | 09 | Concluída | 100% |

## Sprint atual — Fase 02

| Sprint | Objetivo | Prompts | Estado | Progresso |
|---|---|---|---|---:|
| 04 | Comunicação privada e fundação realtime | 10 | Concluída | 100% |
| 05 | Colaboração em grupos e arquivos | 11, 12 | Pendente | 0% |
| 06 | Notificações e pesquisa transversal | 13, 14 | Pendente | 0% |

## Prompts

- ✅ NEX-CON-05 — Backend Base
- ✅ NEX-CON-06 — Integração com NEXACT ID
- ✅ NEX-CON-07 — Estrutura Base de Projetos
- ✅ NEX-CON-08 — Perfil e Configurações
- ✅ NEX-CON-09 — Application Shell
- ✅ NEX-CON-10 — Conversas Privadas
- ✅ NEX-CON-10A — Hardening da Plataforma
- ⏳ NEX-CON-11 — Grupos
- ⏳ NEX-CON-12 — Compartilhamento de Arquivos
- ⏳ NEX-CON-13 — Notificações
- ⏳ NEX-CON-14 — Pesquisa

## Backlog e riscos

- Novo: validar contratos reais, JWKS, revogação/eventos e SLA do NEXACT ID.
- Novo: definir memberships de projeto como transição para workspaces completos.
- Novo: política de consistência e privacidade para presença em tempo real.
- Melhoria: integrar preferências de tema e acessibilidade ao Application Shell.
- Débito controlado: D1 no protótipo requer repositories portáveis ao PostgreSQL oficial.
- Débito controlado: polling de um segundo deve migrar para transporte push antes de escala produtiva.
- Risco: mensagens privadas exigem política de retenção, abuso e resposta a incidentes antes de beta.
- Resolvido: auditoria npm completa, inclusive tooling, sem vulnerabilidades conhecidas.
- Melhoria: adicionar OpenTelemetry/exportadores quando o destino corporativo for definido.

## Indicadores

- Prompts concluídos no projeto: 12 (NEX-CON-00 a 10 + 10A)
- Prompts conhecidos restantes até NEX-CON-14: 4
- Quality gate: lint, tipagem, arquitetura, documentação, segurança, build, testes e performance
- Erros críticos conhecidos na implementação: 0

## Próximo passo

Preparar NEX-CON-11 — Grupos: participantes, papéis, convites, lifecycle e autorização contextual, sem iniciá-lo até o prompt oficial ser fornecido.
