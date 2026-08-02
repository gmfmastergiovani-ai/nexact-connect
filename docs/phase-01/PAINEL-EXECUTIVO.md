# Painel Executivo — NEXACT Connect

Atualizado em: 2026-08-02 após NEX-CON-05

## Status geral

- Fase atual: 01 — Fundação da Plataforma
- Sprint atual: Sprint 01 — Backend e Identidade
- Prompt atual: NEX-CON-06 — Integração com NEXACT ID
- Conclusão da Fase 01: 20% (1/5 prompts)
- Conclusão macro do projeto: 10% (Fase 00 + 20% da Fase 01, em 12 fases)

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
| 01 | Backend e identidade | 05, 06 | Em andamento | 50% |
| 02 | Domínios fundamentais | 07, 08 | Pendente | 0% |
| 03 | Experiência base | 09 | Pendente | 0% |

## Prompts

- ✅ NEX-CON-05 — Backend Base
- 🔄 NEX-CON-06 — Integração com NEXACT ID
- ⏳ NEX-CON-07 — Estrutura Base de Projetos
- ⏳ NEX-CON-08 — Perfil e Configurações
- ⏳ NEX-CON-09 — Application Shell

## Backlog e riscos

- Novo: validar contratos reais, JWKS, revogação e SLA do NEXACT ID.
- Débito controlado: D1 no protótipo requer repositories portáveis ao PostgreSQL oficial.
- Risco: dependências transitivas do starter reportam avisos de segurança; avaliar antes da publicação.
- Melhoria: adicionar OpenTelemetry/exportadores quando o destino corporativo for definido.

## Indicadores

- Prompts concluídos no projeto: 6 (NEX-CON-00 a 05)
- Prompts conhecidos restantes até NEX-CON-14: 9
- Testes automatizados: 3 aprovados
- Erros críticos conhecidos na implementação: 0

## Próximo passo

Implementar NEX-CON-06: adapter NEXACT ID, sessão segura, dispositivos, middleware de autenticação/autorização e auditoria, mantendo modo de desenvolvimento explicitamente isolado até existirem credenciais e endpoint oficiais.

