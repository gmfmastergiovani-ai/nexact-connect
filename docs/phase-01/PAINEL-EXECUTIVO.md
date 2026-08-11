# Painel Executivo — NEXACT Connect

Atualizado em: 2026-08-10 após NEX-CON-19A

## Status geral

- Fase atual: 03 — NEXACT Cloud (concluída)
- Sprint atual: Sprint 08 — NEXACT Cloud (concluída)
- Prompt atual: NEX-CON-19A — Consolidação (concluído e revalidado)
- Conclusão da Fase 01: 100% (5/5 prompts)
- Conclusão da Fase 02: 100% (7/7 prompts, incluindo hardening)
- Conclusão da Fase 03: 100% (6/6 prompts)
- Conclusão macro estimada do projeto: 37%

## Roadmap

- ✅ Fase 00 — Planejamento Estratégico
- ✅ Fase 01 — Fundação da Plataforma
- ✅ Fase 02 — Comunicação
- ✅ Fase 03 — NEXACT Cloud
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
| 05 | Colaboração em grupos e arquivos | 11, 12 | Concluída | 100% |
| 06 | Notificações e pesquisa transversal | 13, 14 | Concluída | 100% |
| 07 | Consolidação e hardening da comunicação | 14A | Concluída | 100% |

## Prompts

- ✅ NEX-CON-05 — Backend Base
- ✅ NEX-CON-06 — Integração com NEXACT ID
- ✅ NEX-CON-07 — Estrutura Base de Projetos
- ✅ NEX-CON-08 — Perfil e Configurações
- ✅ NEX-CON-09 — Application Shell
- ✅ NEX-CON-10 — Conversas Privadas
- ✅ NEX-CON-10A — Hardening da Plataforma
- ✅ NEX-CON-11 — Grupos
- ✅ NEX-CON-12 — Compartilhamento de Arquivos
- ✅ NEX-CON-13 — Notificações
- ✅ NEX-CON-14 — Pesquisa
- ✅ NEX-CON-14A — Sprint de Consolidação
- ✅ NEX-CON-15 — NEXACT Cloud Core e Armazenamento
- ✅ NEX-CON-16 — Organização de Arquivos e Pastas
- ✅ NEX-CON-17 — Versionamento e Histórico
- ✅ NEX-CON-18 — Sincronização e Integridade
- ✅ NEX-CON-19 — Compartilhamento e Controle de Acesso
- ✅ NEX-CON-19A — Sprint de Consolidação

## Backlog e riscos

- Novo: validar contratos reais, JWKS, revogação/eventos e SLA do NEXACT ID.
- Novo: definir memberships de projeto como transição para workspaces completos.
- Novo: política de consistência e privacidade para presença em tempo real.
- Melhoria: integrar preferências de tema e acessibilidade ao Application Shell.
- Débito controlado: D1 no protótipo requer repositories portáveis ao PostgreSQL oficial.
- Débito controlado: polling de um segundo deve migrar para transporte push antes de escala produtiva.
- Risco: mensagens privadas exigem política de retenção, abuso e resposta a incidentes antes de beta.
- Risco: relay síncrono de notificações deverá migrar para fila/worker antes de alta escala.
- Dependência externa: retenção de notificações e canais push/e-mail dependem de DPO e infraestrutura corporativa.
- Melhoria: medir pesquisa com dataset representativo e avaliar índice dedicado somente por evidência.
- Resolvido: árvore produtiva sem vulnerabilidades; dois advisories do tooling Vinext permanecem isolados em SEC-015.
- Resolvido: isolamento de ex-membro e contexto arquivado coberto por regressões P0.
- Melhoria: adicionar OpenTelemetry/exportadores quando o destino corporativo for definido.
- Resolvido: provider Cloud retorna falha controlada, e upload/versão/download/ACL/sync/integridade possuem rate limits proporcionais.
- Dependência externa: malware scanning, KMS, backup/PITR, chaos/SLO do provider e retenção Cloud permanecem gates corporativos.

## Indicadores

- Prompts concluídos no projeto: 23
- Prompts restantes na Fase 03: 0
- Quality gate: lint, tipagem, arquitetura, documentação, segurança, build, testes e performance
- Erros críticos conhecidos na implementação: 0

## Próximo passo

Aguardar autorização específica para a Fase 04 — Comunidades.
