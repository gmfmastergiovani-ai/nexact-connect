# Painel Executivo — NEXACT Connect

Atualizado em: 2026-08-02 após NEX-CON-07

## Status geral

- Fase atual: 01 — Fundação da Plataforma
- Sprint atual: Sprint 02 — Domínios fundamentais
- Prompt atual: NEX-CON-08 — Perfil e Configurações
- Conclusão da Fase 01: 60% (3/5 prompts)
- Conclusão macro do projeto: 13% (Fase 00 + 60% da Fase 01, em 12 fases)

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
| 02 | Domínios fundamentais | 07, 08 | Em andamento | 50% |
| 03 | Experiência base | 09 | Pendente | 0% |

## Prompts

- ✅ NEX-CON-05 — Backend Base
- ✅ NEX-CON-06 — Integração com NEXACT ID
- ✅ NEX-CON-07 — Estrutura Base de Projetos
- 🔄 NEX-CON-08 — Perfil e Configurações
- ⏳ NEX-CON-09 — Application Shell

## Backlog e riscos

- Novo: validar contratos reais, JWKS, revogação/eventos e SLA do NEXACT ID.
- Novo: definir memberships de projeto como transição para workspaces completos.
- Novo: política de consistência e privacidade para presença em tempo real.
- Débito controlado: D1 no protótipo requer repositories portáveis ao PostgreSQL oficial.
- Risco: dependências transitivas do starter reportam avisos de segurança; avaliar antes da publicação.
- Melhoria: adicionar OpenTelemetry/exportadores quando o destino corporativo for definido.

## Indicadores

- Prompts concluídos no projeto: 8 (NEX-CON-00 a 07)
- Prompts conhecidos restantes até NEX-CON-14: 7
- Testes automatizados: 3 aprovados
- Erros críticos conhecidos na implementação: 0

## Próximo passo

Implementar NEX-CON-08: perfil específico do Connect, preferências, configurações, presença, organizações e consulta segura de sessões sem duplicar identidade do NEXACT ID.
