# Painel Executivo — NEXACT Connect

Atualizado em: 2026-08-02 após NEX-CON-08

## Status geral

- Fase atual: 01 — Fundação da Plataforma
- Sprint atual: Sprint 03 — Experiência base
- Prompt atual: NEX-CON-09 — Application Shell
- Conclusão da Fase 01: 80% (4/5 prompts)
- Conclusão macro do projeto: 15% (Fase 00 + 80% da Fase 01, em 12 fases)

## Roadmap

- ✅ Fase 00 — Planejamento Estratégico
- 🔄 Fase 01 — Fundação da Plataforma
- ⏳ Fase 02 — Comunicação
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
| 03 | Experiência base | 09 | Em andamento | 0% |

## Prompts

- ✅ NEX-CON-05 — Backend Base
- ✅ NEX-CON-06 — Integração com NEXACT ID
- ✅ NEX-CON-07 — Estrutura Base de Projetos
- ✅ NEX-CON-08 — Perfil e Configurações
- 🔄 NEX-CON-09 — Application Shell

## Backlog e riscos

- Novo: validar contratos reais, JWKS, revogação/eventos e SLA do NEXACT ID.
- Novo: definir memberships de projeto como transição para workspaces completos.
- Novo: política de consistência e privacidade para presença em tempo real.
- Melhoria: integrar preferências de tema e acessibilidade ao Application Shell.
- Débito controlado: D1 no protótipo requer repositories portáveis ao PostgreSQL oficial.
- Risco: dependências transitivas do starter reportam avisos de segurança; avaliar antes da publicação.
- Melhoria: adicionar OpenTelemetry/exportadores quando o destino corporativo for definido.

## Indicadores

- Prompts concluídos no projeto: 9 (NEX-CON-00 a 08)
- Prompts conhecidos restantes até NEX-CON-14: 6
- Testes automatizados: 3 aprovados
- Erros críticos conhecidos na implementação: 0

## Próximo passo

Implementar NEX-CON-09: Application Shell responsivo, navegação, dashboard, temas, componentes reutilizáveis, estados de feedback e telas funcionais para Projetos e Configurações.
