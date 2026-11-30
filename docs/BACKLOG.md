# Backlog Oficial — NEXACT Connect

Versão: 5.5.0 · Data-base: 2026-08-14
Estados: `Proposto`, `Refinar`, `Pronto`, `Em andamento`, `Bloqueado`, `Concluído`, `Arquivado`.  
Nesta baseline, itens futuros permanecem `Refinar`; a Fase 00 está `Concluída` documentalmente.

## Classificação de prontidão após NEX-CON-14A

| Classe                    | Itens                                                                                             | Situação                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Obrigatório para beta     | contrato NEXACT ID real; política de retenção; antivírus/quarentena; teste de carga e restauração | Bloqueado por decisões/ambientes externos |
| Obrigatório para produção | cofre/KMS; telemetria e alertas; backup/PITR; plantão; SLO aprovados; auditoria imutável externa  | Bloqueado por infraestrutura corporativa  |
| Evolução futura           | WebSocket/SSE, canais externos de notificação, reações e relevância avançada                      | Seguir roadmap, sem antecipação           |
| Dívida técnica            | migração D1→PostgreSQL quando escala exigir; ESLint 10/TypeScript 7/Vinext beta                   | Monitorada, sem vulnerabilidade produtiva |
| Dependência externa       | NEXACT ID, DPO/LGPD, provedor OTel, DNS/infra de produção                                         | Owner externo a designar                  |

## Regras

- P0–P3 seguem o NEX-CON-04; prioridade não equivale a autorização para iniciar.
- Todo item deve pertencer a uma fase, ter owner antes de `Pronto` e critérios verificáveis.
- Mudança material registra data/motivo no changelog.
- IDs não são reutilizados.

## Planejamento e documentação

| ID      | Pri. | Fase | Estado    | Item / aceite resumido                                          |
| ------- | ---- | ---: | --------- | --------------------------------------------------------------- |
| DOC-001 | P1   |   00 | Concluído | Consolidar Documento Mestre e índice                            |
| DOC-002 | P1   |   00 | Concluído | Consolidar arquitetura, dados, segurança e diagramas            |
| DOC-003 | P1   |   00 | Concluído | Registrar ADRs, roadmap, backlog e relatórios                   |
| DOC-004 | P1   |   01 | Refinar   | Obter aprovação formal da baseline; registrar responsáveis/data |
| DOC-005 | P1   |   01 | Refinar   | Definir owners e CODEOWNERS por domínio/documento               |
| DOC-006 | P1   |   01 | Concluído | Validação de links e documentação no CI                         |
| DOC-007 | P2   |   01 | Refinar   | Criar templates RFC, ADR, threat model, runbook e release       |
| DOC-008 | P1   |   07 | Bloqueado | EXTERNA — obter continuação do Prompt Mestre da Fase 07 após o item 96; NEX-CON-35 permanece integral e não bloqueado |
| DOC-009 | P2   |   07 | Bloqueado | EXTERNA — obter continuação do prompt NEX-CON-35 após o início da seção 97 `RELAT`; requisitos técnicos 1–96 foram reconciliados |
| DOC-010 | P1   |   07 | Bloqueado | EXTERNA — obter continuação do prompt NEX-CON-36 após `## 113. TESTE PROJECT ARCHIVED` / `Arqu`; requisitos legíveis 1–112 foram implementados e o item 113 não foi inferido |
| DOC-011 | P1   |   07 | Bloqueado | EXTERNA — obter continuação do prompt NEX-CON-37 após `## 108. TESTE — PERFORMANCE`; requisitos legíveis 1–107 foram implementados e o item 108 não foi inferido |
| DOC-012 | P1   |   07 | Bloqueado | EXTERNA — obter continuação do prompt NEX-CON-38 após `event spoofing;` no item 114; requisitos legíveis 1–113 foram implementados e a cauda não foi inferida |
| DOC-013 | P1   |   07 | Bloqueado | EXTERNA — obter continuação do prompt NEX-CON-39 após `- edição simultânea` no item 116; requisitos legíveis 1–115 foram implementados e a cauda não foi inferida |
| DOC-014 | P1   |   07 | Bloqueado | EXTERNA — obter continuação do prompt NEX-CON-39A após `Testar arquivo DNX representativo de tamanho elevado dentro dos` no item 120; requisitos legíveis 1–119 foram auditados e a cauda não foi inferida |

## Fundação e infraestrutura

| ID      | Pri. | Fase | Estado       | Item / aceite resumido                                                              |
| ------- | ---- | ---: | ------------ | ----------------------------------------------------------------------------------- |
| INF-001 | P1   |   01 | Concluído    | Stack web registrada no ADR-0009 e validada por build/deploy                        |
| INF-002 | P1   |   01 | Concluído    | Monólito modular com fronteiras e detecção automática de ciclos                     |
| INF-003 | P1   |   01 | Em andamento | Quality gate implementado; assinatura e promoção dependem da plataforma corporativa |
| INF-004 | P1   |   01 | Refinar      | Ambientes isolados, configuração e secrets management                               |
| INF-005 | P1   |   01 | Em andamento | Correlação/redação implementadas; exportador OTel externo pendente                  |
| INF-006 | P1   |   01 | Refinar      | Estratégia de banco, migrations, backup/PITR e restore test                         |
| INF-007 | P2   |   01 | Refinar      | Feature flags com owner, escopo e expiração                                         |
| INF-008 | P2   |   01 | Refinar      | Baseline de custo e budgets por ambiente/capacidade                                 |
| INF-009 | P2   |   01 | Refinar      | Teste de filas/outbox/inbox e reconciliação                                         |
| INF-010 | P3   |   05 | Refinar      | Desenhar células multi-região e migração de workspace                               |

## Segurança e privacidade

| ID      | Pri. |     Fase | Estado       | Item / aceite resumido                                                                                                                           |
| ------- | ---- | -------: | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| SEC-001 | P1   |    01/05 | Concluído    | Threat model de login/perfil consolidado e extensão de Workspace com IDOR, mass assignment, XSS, lifecycle e multi-tenant validada no NEX-CON-25 |
| SEC-002 | P1   |       01 | Concluído    | Matriz deny-by-default e testes negativos transversais consolidados no threat model da Fase 02                                                   |
| SEC-003 | P1   |       01 | Em andamento | Classificação e proposta registradas; aprovação do DPO pendente                                                                                  |
| SEC-004 | P1   |       01 | Refinar      | Contrato de tokens, revogação e lifecycle com NEXACT ID                                                                                          |
| SEC-005 | P1   |       01 | Refinar      | Pipeline SAST/SCA/SBOM/secrets/IaC e SLAs de vulnerabilidade                                                                                     |
| SEC-006 | P1   |       01 | Refinar      | Auditoria imutável para ações privilegiadas e acesso restrito                                                                                    |
| SEC-007 | P1   |       02 | Concluído    | Threat model de abuso, enumeração, uploads, pesquisa e realtime documentado e testado                                                            |
| SEC-008 | P1   |       03 | Refinar      | Quarentena, scan, preview isolado e share seguro                                                                                                 |
| SEC-009 | P1   |       01 | Refinar      | Plano de incidentes, contatos, severidades e primeiro tabletop                                                                                   |
| SEC-010 | P1   |       01 | Refinar      | Definir SLO/RTO/RPO e exercício restore/failover                                                                                                 |
| SEC-011 | P2   |       01 | Refinar      | Workflow de direitos LGPD e exclusão em derivados/backups                                                                                        |
| SEC-012 | P2   |       08 | Refinar      | JIT admin, segregação de funções e access reviews                                                                                                |
| SEC-013 | P1   |       10 | Refinar      | RIPD/threat model de IA, prompt injection e fornecedor                                                                                           |
| SEC-014 | P1   |       01 | Concluído    | Árvore de produção sem vulnerabilidades; build auditado e exceção upstream isolada em SEC-015                                                    |
| SEC-015 | P2   | contínua | Bloqueado    | Dois advisories high em `image-size@2.0.2`, transitivo de `vinext@0.0.50` no tooling; runtime limpo, sem fix compatível na árvore atual; monitorar upstream e migrar em ciclo próprio |
| SEC-016 | P1   |       02 | Bloqueado    | Integrar antivírus, quarentena e política de liberação de conteúdo antes do beta; depende de serviço corporativo                                 |
| SEC-017 | P1   |       02 | Concluído    | Perímetro HTTP reforçado com proteção cross-site, limites de corpo, CSP, anti-framing, HSTS, `no-store` e regressões                             |

## Identidade, organizações e workspaces

| ID      | Pri. |  Fase | Estado       | Item / aceite resumido                                                                                                                 |
| ------- | ---- | ----: | ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| IDN-001 | P1   |    01 | Em andamento | Contrato interno e validação implementados; ambiente oficial pendente                                                                  |
| IDN-002 | P1   |    01 | Concluído    | Slice login → perfil → workspace pessoal → sessão/auditoria implementado e testado                                                     |
| IDN-003 | P1   |    01 | Refinar      | Confirmar discovery OIDC, JWKS, revogação, claims e SLA reais do NEXACT ID                                                             |
| WKS-001 | P1   | 01/05 | Concluído    | Fronteira pessoal mínima promovida ao Core: personal idempotente, TEAM, lifecycle, policy, API, switcher e Home sem trocar IDs legados |
| WKS-002 | P1   |    05 | Refinar      | Memberships, convites, expiração e remoção/reconciliação                                                                               |
| WKS-003 | P1   |    05 | Refinar      | Papéis escopados e políticas de projetos/arquivos/canais                                                                               |
| WKS-004 | P2   |    05 | Em andamento | Cota inicial, idioma, timezone e settings allowlisted entregues; home region e política comercial permanecem para refinamento externo  |
| ORG-001 | P1   |    08 | Refinar      | Organizações, domínio verificado e lifecycle de membros                                                                                |
| ORG-002 | P2   |    08 | Refinar      | Departamentos, cargos, equipes e delegação administrativa                                                                              |

## Comunicação, comunidades e UX/UI

| ID      | Pri. |   Fase | Estado    | Item / aceite resumido                                                                                                                      |
| ------- | ---- | -----: | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| COM-001 | P1   |     02 | Concluído | DMs, grupos, histórico e paginação revalidados no hardening final                                                                           |
| COM-002 | P2   |     02 | Refinar   | Polling adaptativo sem sobreposição/aba oculta concluído; WebSocket/SSE permanece evolução                                                  |
| COM-003 | P1   |     02 | Concluído | Replies validados por conversa, edição, tombstone e revisões concluídos                                                                     |
| COM-004 | P1   |     02 | Concluído | Notificações in-app preferenciáveis, idempotentes e com conteúdo mínimo                                                                     |
| COM-011 | P2   |     02 | Refinar   | Migrar relay de notificações para fila/worker, retries e DLQ antes de alta escala                                                           |
| COM-012 | P1   |     02 | Bloqueado | Definir retenção e expurgo de notificações com DPO/LGPD                                                                                     |
| COM-013 | P2   |     02 | Refinar   | Implementar providers Web Push, mobile, desktop e e-mail conforme estratégia corporativa                                                    |
| COM-005 | P2   |     02 | Concluído | Busca básica de mensagens limitada às conversas do participante                                                                             |
| COM-014 | P1   |     02 | Concluído | Pesquisa transversal com sete providers, incluindo Communities, autorização pré-ranking, filtros e paginação                                |
| COM-015 | P2   |     02 | Refinar   | Evoluir relevância com stemming, tolerância a erros e sinônimos quando métricas justificarem                                                |
| COM-016 | P3   | futura | Concluído | Reações simples e idempotentes entregues para conteúdo comunitário; gamificação permanece fora do escopo                                    |
| COM-007 | P1   |     02 | Concluído | Participantes, não lidas, recibos de leitura e indicador de digitação para DMs                                                              |
| COM-008 | P1   |     02 | Concluído | Grupos, memberships, convites, papéis, administração e isolamento contextual                                                                |
| COM-009 | P2   |     02 | Refinar   | Transferência de propriedade de grupo com aceite, auditoria e recuperação                                                                   |
| COM-010 | P1   |     02 | Concluído | Upload, download e exclusão de arquivos com autorização contextual e isolamento negativo                                                    |
| COM-006 | P2   |     02 | Refinar   | Testes de fan-out, hot conversation, soak e backpressure                                                                                    |
| UX-001  | P1   |     01 | Refinar   | Design system base, tokens, acessibilidade e localização                                                                                    |
| UX-002  | P1   |     01 | Refinar   | Jornada responsiva de login/onboarding/workspace                                                                                            |
| UX-003  | P2   |     02 | Refinar   | Estados offline/rede degradada e resolução de reenvio                                                                                       |
| CMT-001 | P1   |     04 | Concluído | Membership, papéis, moderação e reports entregues; evoluções de appeals e retenção permanecem separadas em CMT-009                          |
| CMT-002 | P2   |     04 | Concluído | Taxonomia administrável, diretório, filtros, autocomplete, relacionadas, atividade agregada e analytics minimizado concluídos no NEX-CON-23 |
| CMT-003 | P1   |     04 | Concluído | Core Communities: entidade, lifecycle, owner, policy, APIs, eventos, busca inicial e UX responsiva                                          |
| CMT-004 | P2   |     04 | Arquivado | Duplicado de CMT-020; transferência de ownership institucional permanece centralizada no item sucessor                                      |
| CMT-005 | P2   |     04 | Refinar   | Ativar avatar/banner via NEXACT Cloud com processamento seguro e autorização contextual                                                     |
| CMT-006 | P2   |     04 | Refinar   | Teste de carga e p95 externo para criação/listagem/leitura/edição em escala representativa                                                  |
| CMT-007 | P1   |     04 | Concluído | Trust model exclusivo, nomes/slugs reservados, registros de verificação/revogação e CAD Connect oficial implementados                       |
| CMT-008 | P1   |     04 | Concluído | Membership única, máquina de estados, capabilities, convites expiráveis, participantes paginados, moderação e reports                       |
| CMT-009 | P2   |     04 | Refinar   | Appeals, retenção/expurgo de histórico e métricas operacionais de Trust & Safety com DPO                                                    |
| CMT-010 | P2   |     04 | Refinar   | Teste externo de alta cardinalidade para participantes, convites, reports e hot communities                                                 |
| CMT-011 | P1   |     04 | Concluído | Canais e mensagens comunitárias reutilizando motor da Fase 02, com paginação, edição e tombstone                                            |
| CMT-012 | P1   |     04 | Concluído | Discussões, respostas rasas, tags, pin/lock, reações, reports e moderação contextual                                                        |
| CMT-013 | P1   |     04 | Concluído | Anexos comunitários no NEXACT Cloud com revogação por Membership e teste negativo                                                           |
| CMT-014 | P2   |     04 | Refinar   | ACL de canal restrito por papel/grupo quando requisitos do NEX-CON-23/24 justificarem                                                       |
| CMT-015 | P2   |     04 | Refinar   | Teste externo de hot channel, fan-out, soak e backpressure em escala representativa                                                         |
| CMT-016 | P2   |     04 | Refinar   | Teste externo de alta cardinalidade do diretório, categorias, autocomplete e projeções de atividade                                         |
| CMT-017 | P2   |     04 | Refinar   | Evoluir busca linguística com sinônimos/stemming após métricas, sem alterar autorização pré-ranking                                         |
| CMT-018 | P2   |     04 | Refinar   | Definir lifecycle, revisão periódica e segregação de funções para administradores da taxonomia                                              |
| CMT-019 | P1   |     04 | Refinar   | Fluxo operacional de solicitação Verified com evidências minimizadas, segregação de funções e revisão periódica                             |
| CMT-020 | P1   |     04 | Refinar   | Transferência de ownership institucional com step-up, aceite, recuperação e auditoria reforçada                                             |
| CMT-021 | P2   |     04 | Refinar   | Defesa ampliada contra homógrafos Unicode e catálogo institucional revisável                                                                |
| CMT-022 | P2   |     07 | Refinar   | Integração funcional CAD Connect ↔ NexactCAD para versão, DNX, comando, módulo e issue                                                     |

## Arquivos, projetos e contexto técnico

| ID      | Pri. |     Fase | Estado               | Item / aceite resumido                                                                                                                                                  |
| ------- | ---- | -------: | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CLD-001 | P1   |       03 | Concluído            | Cloud Core, espaço, quota, contrato de provider e integração progressiva com Files implementados                                                                        |
| CLD-002 | P1   |       03 | Concluído            | Arquivo lógico, revisão técnica e objeto privado separados; histórico paginado, batch atômico, concorrência por revision ID e restauração não destrutiva revalidados    |
| CLD-003 | P1   |       03 | Refinar              | Lifecycle, quotas, custo, backup e restore de objetos                                                                                                                   |
| CLD-004 | P1   |       03 | Em andamento         | Share autenticado de usuário/grupo, herdável, revogável, expirável e auditado concluído; link externo bloqueado por SEC-008/DPO                                         |
| CLD-005 | P1   |       03 | Em andamento         | Reconciliação D1–provider e evidência de divergência concluídas; reparo/remoção de órfãos e alertas externos pendentes                                                  |
| CLD-006 | P1   |       03 | Concluído            | Catálogo hierárquico revalidado: profundidade/ciclo, breadcrumb, metadados/tags, filtros, paginação, cópia lógica, concorrência, lixeira/restauração e matriz IDOR      |
| CLD-007 | P1   |       03 | Concluído            | Compliance NEX-CON-15/19A: idempotência, auditoria, classificação, falha controlada do provider, rate limits e p50/p95/p99 consolidados                                 |
| CLD-008 | P1   |       03 | Concluído            | Compliance NEX-CON-17: revisão corrente explícita, autoria/origem, comentário, idempotência, IDOR, download histórico, eventos e QA responsivo                          |
| CLD-009 | P1   |       03 | Concluído            | Compliance NEX-CON-18: feed sequencial, cursor opaco tenant/user/client, estados, conflito persistido, checksum, confirmação, rate limit e matriz multi-tenant          |
| CLD-010 | P2   |   futura | Refinar              | Cliente offline com fila local durável, watcher nativo, multipart/resumable e worker de retry/DLQ                                                                       |
| CLD-011 | P2   | contínua | Refinar              | Definir retenção/compactação do feed, inventário físico reverso e reparo supervisionado com métricas reais                                                              |
| CLD-012 | P1   |    05/08 | Refinar              | Ativar principals de projeto/workspace/organização somente após contratos oficiais de membership e tenant policy                                                        |
| CLD-013 | P2   |   futura | Refinar              | Guest principal e compartilhamento externo com NEXACT ID, token hash, expiração curta, revogação, rate limit e revisão DPO                                              |
| CLD-014 | P2   | contínua | Refinar              | Validar timeout, circuit breaker e chaos tests do provider com SLO/telemetria corporativos; preservar idempotência e compensação                                        |
| PRJ-001 | P1   |       05 | Concluído            | Project profissional dentro do Workspace: identity, lifecycle, responsável, metadados, policy, audit/eventos, Search, migração legada e UI responsiva                   |
| PRJ-002 | P1   |       05 | Concluído            | Equipes, convites, papéis, lifecycle completo e participações granulares consolidados no NEX-CON-29A                                                                    |
| PRJ-005 | P2   |      05+ | Planejado            | Transferência explícita de ownership e regras ABAC `deny` por sujeito, com dupla confirmação e auditoria                                                                |
| PRJ-003 | P1   |       05 | Concluído            | Cloud Root, conversa principal, bindings, Search contextual e revogação integrada entregues no NEX-CON-28                                                               |
| PRJ-004 | P2   |       05 | Concluído            | Activity Feed projetada de eventos existentes, timeline autorizada e Central de Trabalho entregues no NEX-CON-29                                                        |
| PRJ-006 | P2   |      05+ | Refinar              | Fluxo administrativo para vincular grupo existente ao Project, exigindo mesmo Workspace e validação cross-binding                                                       |
| PRJ-007 | P2   |   futura | Refinar              | Acesso externo/guest a Project e arquivos somente após contrato NEXACT ID, política DPO, expiração e auditoria                                                          |
| PRJ-008 | P1   |       05 | Concluído            | Revogação multi-origem sincroniza Project, conversa e Group gerenciado; expiração aplicada em Search; P0/P1 internas zeradas no NEX-CON-29A                             |
| TEC-001 | P1   |       06 | Concluído localmente | Comentário, pendência e solicitação do NEX-CON-31, mais Review formal, assignments, ciclos e versão analisada/corrigida do NEX-CON-32; Approval permanece no NEX-CON-33 |
| TEC-002 | P1   |       06 | Concluído localmente | Evidência/versionamento e vínculo recurso–versão–Review–Decision, sem duplicar binários                                                                                  |
| TEC-003 | P1   |       06 | Concluído localmente | Core de Contexto Técnico, múltiplos contextos opcionais, `TEC-###`, referências tipadas, policy, histórico, Search, Activity e notificação de atribuição                |
| TEC-004 | P2   |      06+ | Refinar              | Referências múltiplas mantendo uma referência principal histórica e autorização por recurso                                                                             |
| TEC-005 | P2   | contínua | Refinar              | Política corporativa configurável de retenção/expurgo dos conteúdos técnicos com DPO e legal hold                                                                       |
| TEC-006 | P2   |       07 | Em andamento         | Referências DNX/File/File Version entregues no NEX-CON-37; CAD_ENTITY permanece bloqueado até identidade persistente de entidades entre versões                          |
| TEC-007 | P2   |      06+ | Refinar              | Preferências de notificação granulares por Projeto/Technical Context                                                                                                    |
| TEC-008 | P2   |      06+ | Refinar              | Métricas e SLOs produtivos agregados para respostas, denies e latência, sem ranking individual                                                                          |
| TEC-009 | P2   |      06+ | Refinar              | Lembretes de Review próxima do vencimento/vencida quando houver scheduler corporativo, preservando deduplicação e preferências                                          |
| TEC-010 | P2   |       07 | Concluído localmente | Integração DNX Version → Review → Response → Decision por versão concluída no NEX-CON-37, sem merge/comparação semântica antecipada                                      |
| TEC-011 | P1   |       06 | Concluído localmente | Central Técnica autorizada, summary queries, filtros/paginação, Search técnico, Project/Work Center, revogação e QA multi-tenant                                         |
| TEC-012 | P1   |      06A | Bloqueado            | EXTERNA — obter e reconciliar o conteúdo ausente após `## 78. CONTROLE DE` do prompt-fonte NEX-CON-34; ausência documental não representa defeito interno conhecido       |
| TEC-013 | P1   |      06A | Concluído            | Continuação NEX-CON-34A itens 81–109 recebida e reconciliada no relatório final; dependências, condicionantes, performance, QA e fechamento sincronizados                |

## Integrações e marketplace

| ID      | Pri. | Fase | Estado  | Item / aceite resumido                                        |
| ------- | ---- | ---: | ------- | ------------------------------------------------------------- |
| INT-001 | P1   |   07 | Concluído localmente | Sessão NEXACT ID desktop, identidade/instância server-bound, capability negotiation conservadora, discovery e Project Context revalidado no NEX-CON-35 |
| INT-002 | P1   |   07 | Concluído localmente | DNX–Project–Cloud, Comments/Issues/Requests, Responses, Reviews e Decisions por versão integrados pelos NEX-CON-36/37; adapter Electron permanece externo |
| INT-007 | P1   |   07 | Bloqueado | EXTERNA — incorporar adapter/painel do NEX-CON-35 e executar QA Electron no workspace oficial `NextCAD`; nenhuma alteração cross-repo foi presumida |
| INT-008 | P1   |   07 | Bloqueado | EXTERNA — incorporar ports de arquivo atômico, metadados locais e fila offline do NEX-CON-36 no workspace oficial `NextCAD`, com QA Electron e reconexão real |
| INT-009 | P1   |   07 | Bloqueado | EXTERNA — incorporar fachada/painel técnico, cache/drafts identity-scoped, deep links e visualizador histórico read-only do NEX-CON-37 no NextCAD; executar QA Electron |
| INT-010 | P1   |   07 | Bloqueado | EXTERNA — incorporar Presence/heartbeat/event adapter do NEX-CON-38 no NextCAD e executar QA Electron de expiry, switch, offline, revogação e não degradação do núcleo CAD |
| INT-011 | P1   |   07 | Bloqueado | EXTERNA — incorporar deep-link adapter do NEX-CON-39 no NextCAD; registrar/desregistrar scheme assinado por usuário, single-instance/IPC, cold/warm start e executar QA Electron multi-plataforma |
| INT-003 | P1   |   09 | Refinar | Modelo scopes, instalação, revogação e webhooks de apps       |
| INT-004 | P1   |   09 | Refinar | Contrato Partner Hub e responsabilidades comerciais           |
| INT-005 | P2   |   09 | Refinar | Catálogo/revisão de apps e processo de incidentes de parceiro |
| INT-006 | P2   |   01 | Refinar | Padrão de contratos REST/eventos, versionamento e depreciação |

## NEXACT Work Intelligence

Os itens abaixo registram uma iniciativa futura e não autorizam implementação fora da fase indicada. Todo tratamento de dados exige finalidade, minimização, transparência, autorização contextual, auditoria e validação LGPD proporcionais ao risco.

| ID      | Pri. |  Fase | Estado       | Item / aceite resumido                                                                                                                                                                                                                           |
| ------- | ---- | ----: | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| NWI-001 | P1   | 05/07 | Em andamento | Contrato conceitual e namespaces registrados no NEX-CON-29; NEX-CON-38 adiciona somente sinais Presence/Activity compatíveis, sem Work Session; versionamento externo, licenciamento, threat model específico e RIPD seguem pendentes |
| NWI-002 | P1   |    07 | Refinar      | Projetar NEXACT Live View sob demanda, restrito à janela autorizada da aplicação; somente leitura por padrão, sem controle remoto implícito, sem transmissão coletiva permanente e sem gravação contínua por padrão                              |
| NWI-003 | P1   |    07 | Refinar      | Garantir no Live View indicador permanente, espectadores identificados, início/encerramento inequívocos, autorização contextual, revogação imediata, auditoria e controles LGPD; inicialmente compatível apenas com NexactCAD                    |
| NWI-004 | P1   | 05/07 | Refinar      | Definir NEXACT Worklog para sessões, projeto ativo, arquivo, tempo registrado, eventos relevantes, versões, entregas e histórico, com idempotência, origem, qualidade, retenção e correlação autorizada por workspace/projeto                    |
| NWI-005 | P1   |    08 | Refinar      | Modelar NEXACT Performance separando obrigatoriamente tempo de sessão, atividade relevante e produção/entregas; proibir inferência isolada por CPU, mouse, teclado ou inatividade e documentar limitações dos indicadores                        |
| NWI-006 | P1   | 08/11 | Refinar      | Projetar dashboards explicáveis para usuários e gestores, com escopos por pessoa, equipe, projeto e organização, agregação mínima necessária, acesso auditável e proteção contra ranking individual opaco                                        |
| NWI-007 | P1   |    08 | Refinar      | Projetar Central de Acompanhamento de Equipes para licenças corporativas com cards de profissional, aplicação, projeto, arquivo, sessão, atividade, última interação relevante e status; Live View somente por solicitação individual autorizada |
| NWI-008 | P2   | 08/11 | Refinar      | Definir SLOs, limites de escala, custos, observabilidade, expurgo, direitos do titular, exportação e testes de abuso para Worklog, Performance e Live View antes de piloto corporativo                                                           |

## IA e evolução futura

| ID      | Pri. | Fase | Estado  | Item / aceite resumido                                    |
| ------- | ---- | ---: | ------- | --------------------------------------------------------- |
| AI-001  | P1   |   10 | Refinar | Gateway/model aliases, quotas, metering e kill switch     |
| AI-002  | P1   |   10 | Refinar | Context retrieval respeitando autorização e versões       |
| AI-003  | P1   |   10 | Refinar | Avaliação de qualidade/safety, transparência e feedback   |
| AI-004  | P2   |   10 | Refinar | Resumos, busca e organização por experimentos controlados |
| AI-005  | P2   |   10 | Refinar | Automações com aprovação, limites e trilha de ações       |
| COL-001 | P1   |   11 | Refinar | Modelo de coautoria, conflito, presença e recuperação     |
| COL-002 | P1   |   11 | Refinar | Sincronização multi-produto e SLO ponta a ponta           |

## Performance e débitos técnicos previstos

| ID       | Pri. |     Fase | Estado    | Item / aceite resumido                                                                                            |
| -------- | ---- | -------: | --------- | ----------------------------------------------------------------------------------------------------------------- |
| PERF-001 | P1   |       02 | Concluído | Budgets locais automatizados para health e oito famílias de API, incluindo pesquisa                               |
| PERF-002 | P2   |       03 | Refinar   | Plano de particionamento baseado em métricas reais                                                                |
| PERF-003 | P2   |       05 | Refinar   | Cache tenant-aware com invalidação e testes de vazamento                                                          |
| PERF-005 | P2   |       03 | Refinar   | Teste de carga de ACL em árvores e grupos grandes, métricas agregadas de grant/deny/latência e alerta corporativo |
| PERF-004 | P2   |       02 | Arquivado | Duplicado de PERF-001/COM-006; decisão de índice permanece em COM-015                                             |
| DEBT-001 | P2   | contínua | Refinar   | Budget de manutenção, dependências e remoção de flags                                                             |
| DEBT-002 | P2   | contínua | Refinar   | Dashboard de dívida com owner, custo e prazo                                                                      |
| DEBT-003 | P2   | contínua | Refinar   | Extrair catálogo, histórico e modais de `CloudPage` em componentes testáveis sem alterar contratos ou UX          |

## Changelog

- 5.5.0 — NEX-CON-39A: hardening integral da Fase 07 com cinco P1 internas corrigidas, perda-zero, revogação, idempotência, 26 rotas limitadas, teste DNX 16 MiB, inventário e decisão de encerramento; P0/P1 internas zeradas e homologação NextCAD mantida em INT-007–011.
- 5.4.0 — NEX-CON-39: navegação Connect ↔ NexactCAD com protocolo mínimo, builders centralizados, resolução autenticada, versão histórica read-only, preservação local e fallbacks seguros concluída localmente; cauda ausente registrada em DOC-013 e gate do instalador em INT-011.
- 5.3.0 — NEX-CON-38: Presence efêmera, TTL/heartbeat, agregação, eventos CAD idempotentes, origem no Activity, privacidade e UI contextual concluídos localmente; cauda ausente registrada em DOC-012 e QA Desktop em INT-010.
- 5.2.0 — NEX-CON-37: Contexto Técnico contextual no CAD com Items, Responses, Reviews, Decisions por versão, Search, cache/drafts seguros, origem confiável e painel compacto concluído localmente; cauda ausente registrada em DOC-011.
- 5.1.0 — NEX-CON-36: vínculo DNX–Project–Cloud, associação/publicação idempotentes, versão-base, conflitos sem last-write-wins, histórico e download seguro concluídos localmente; cauda ausente registrada em DOC-010.
- 5.0.0 — NEX-CON-35: boundary CAD v1, sessão NEXACT ID, instância mínima sem fingerprint invasivo, capabilities, discovery, Project Context, cliente/painel de referência, Threat Model e gate especializado consolidados; incorporação no repositório desktop registrada em INT-007.

- 1.0.0 — Backlog inicial derivado dos documentos NEX-CON-00 a 04.
- 1.1.0 — NEX-CON-10A: hardening concluído e pendências reclassificadas por prontidão.
- 1.2.0 — NEX-CON-11: grupos concluídos; transferência de propriedade registrada para evolução.
- 1.2.1 — Dependências Cloudflare, `undici` e `nanoid` atualizadas; advisories sem correção de `image-size` classificados em SEC-015.
- 1.3.0 — NEX-CON-12: arquivos contextuais concluídos; scan corporativo e reconciliação registrados.
- 1.4.0 — NEX-CON-13: eventos, preferências e Central de Notificações in-app concluídos; relay assíncrono e retenção registrados.
- 1.5.0 — NEX-CON-14: pesquisa transversal autorizada, responsiva e paginada concluída; evolução de relevância e carga registradas.
- 1.6.0 — NEX-CON-14A: isolamento pós-membership, lifecycle de conversas, paginação, rate limits, realtime adaptativo, threat model e dependências consolidados.
- 1.7.0 — Hardening contínuo: integridade de mutações, limites de payload, cabeçalhos defensivos, rate limit de login e disclosure de falhas reforçados.
- 1.8.0 — NEX-CON-15: Cloud Core, espaços, quotas, objetos físicos, provider R2 e migração do fluxo Files concluídos.
- 1.9.0 — NEX-CON-16: catálogo hierárquico, pesquisa, movimentação, lixeira e restauração do NEXACT Cloud concluídos.
- 2.0.0 — NEX-CON-17: versões imutáveis, concorrência otimista, histórico e restauração não destrutiva concluídos.
- 2.1.0 — NEX-CON-18: sync idempotente, conflitos otimistas e reconciliação D1–R2 concluídos.
- 2.2.0 — NEX-CON-19: ACL lógica e compartilhamento direto revogável/expirável concluídos.
- 2.3.0 — NEX-CON-19A: threat model, matriz negativa, gate e documentação final da Fase 03 consolidados.
- 2.4.0 — Revisão integral NEX-CON-15: evidências e controles de upload/download/observabilidade complementados.
- 2.5.0 — Revisão integral NEX-CON-16: profundidade e ciclos, breadcrumb, metadados/tags, catálogo paginado, cópia lógica, concorrência, lixeira/restauração, IDOR e QA responsivo consolidados.
- 2.6.0 — Revisão integral NEX-CON-17: revision IDs, atomicidade, histórico paginado, idempotência, restauração não destrutiva, matriz IDOR e interface de conflito consolidados.
- 2.7.0 — Revisão integral NEX-CON-18: protocolo incremental, cursor opaco, estados, conflito persistido, checksum, confirmação, reconciliação segura e QA multi-tenant consolidados.
- 2.8.0 — Revisão integral NEX-CON-19: autorização central, capacidades, grupos, herança, deny, expiração/revogação, pesquisa/sync e matriz IDOR/cross-tenant consolidados.
- 2.9.0 — NEX-CON-19A revalidado: inventário, provider 503 seguro, rate limits completos, fluxo integrado A/B/revogação, métricas por autorização/sync, acessibilidade e documentação até `0019`.
- 3.0.0 — NEX-CON-20: Core Communities, migration `0020`, política central, privacidade por UUID/slug/lista/Search, anti-impersonação, mass assignment e UI responsiva concluídos.
- 3.1.0 — NEX-CON-21: Membership, capabilities, convites, moderação, reports, migration `0021`, testes de privilege escalation/IDOR/ban e UX de governança concluídos.
- 3.2.0 — NEX-CON-22: canais, mensagens reutilizadas, discussões, respostas, reações, anexos Cloud, Search, reports, migration `0022` e QA desktop/mobile concluídos.
- 3.3.0 — NEX-CON-23: taxonomia, diretório, tags, filtros, autocomplete, relacionadas, relevância determinística, privacidade P0, migration `0023` e QA responsivo concluídos.
- 3.4.0 — NEX-CON-24: confiança institucional, CAD Connect oficial, ownership técnico, registros de verificação/revogação, migration `0024` e QA responsivo concluídos.
- 3.5.0 — NEXACT Work Intelligence registrada para evolução futura: Live View, Worklog, Performance e Central de Acompanhamento de Equipes distribuídos entre as fases 05–11, com limites de privacidade, transparência e não vigilância explícitos.
- 3.6.0 — NEX-CON-24A: Fase 04 consolidada; CMT-001 concluído, CMT-004 arquivado como duplicado de CMT-020, pendências classificadas e gate final registrado sem P0/P1 internas.
- 3.7.0 — NEX-CON-25: contexto mínimo promovido ao Core de Workspaces, com migration aditiva, personal idempotente, TEAM, lifecycle, policy, API, switcher, Home e testes negativos.
- 3.8.0 — NEX-CON-26: Projects do NEX-CON-07 evoluídos dentro do Workspace com migration `0026`, policy herdada, lifecycle, classificação multidisciplinar, Search, Project Home e testes de legado/cross-workspace/IDOR/mass assignment.
- 3.9.0 — NEX-CON-27: convites, papéis, Equipes, participações diretas/via Equipe, visibilidade restrita, revogação imediata e enforcement em Project/Search/Files concluídos.
- 4.0.0 — NEX-CON-28: Project agregador, Cloud Root e conversa principal idempotentes, Search contextual, recentes, atividade básica e revogação ponta a ponta concluídos localmente.
- 4.1.0 — NEX-CON-29: Activity Feed como projeção autorizada, timelines, Central de Trabalho, recentes mínimos, migration `0029` e contrato futuro Work Intelligence concluídos localmente.
- 4.2.0 — NEX-CON-29A: Fase 05 consolidada com lifecycle de Team, confirmação destrutiva, revogação multi-origem, Group de Project gerenciado, expiração em Search, inventário e gate sem P0/P1 internas.
- 4.3.0 — NEX-CON-30: Core de Contexto Técnico concluído localmente, com migration `0030`, numeração concorrente, idempotência, referência histórica, autorização Project-scoped e integrações transversais.
- 4.4.0 — NEX-CON-31: colaboração técnica concluída localmente, com migration `0031`, respostas idempotentes, edição otimista, menções autorizadas, anexos Project Cloud e lifecycle por tipo.
- 4.5.0 — NEX-CON-32: Review formal concluída localmente, com migration `0032`, snapshot imutável de versão, múltiplos reviewers, ciclos, workflow concorrente/idempotente, Search, Notifications, Activity e UI responsiva.
- 4.6.0 — NEX-CON-33: Decisions imutáveis e versionadas, authority/capabilities, supersede, reabertura, Search, Notifications, Activity e divergência de versão concluídos localmente.
- 4.7.0 — NEX-CON-34: Central Técnica como projeção autorizada, filtros, summary queries, paginação, Search por providers técnicos, Central de Trabalho, migration `0034`, segurança e observabilidade concluídos localmente.
- 4.8.0 — NEX-CON-34A: Fase 06 consolidada; revalidação de notificações e acesso via Equipe, versão posterior em `FILE_VERSION`, inventário, gate integrado e QA final sem P0/P1 internas abertas.
- 4.9.0 — Continuação NEX-CON-34A: itens 81–109 reconciliados; performance de 13 famílias, dependências produção/tooling, condicionantes externos, classificação de dívida, relatório final e encerramento local da Fase 06 consolidados.
- 5.0.0 — NEX-CON-35: CAD Integration Core com sessão desktop NEXACT ID, identidade NexactCAD server-owned, capability negotiation, compatibilidade e Project Context autorizado concluído localmente; truncatura do Prompt Mestre registrada em DOC-008.
- **F06-N34-DECISION-CENTER** — Concluído no NEX-CON-34 com filtros e visão transversal sem criar Decision Store paralelo.
- **FUT-CAD-DECISION** — Integrar futuramente DNX Version → Review → Decision sem antecipar NexactCAD.
- **FUT-DECISION-POLICY** — Permitir políticas configuráveis de segregação Author/Reviewer/Approver e self-approval por Workspace.
- **FUT-DIGITAL-SIGNATURE** — Avaliar assinatura digital certificada como iniciativa jurídica/criptográfica separada; não confundir com Decision.
