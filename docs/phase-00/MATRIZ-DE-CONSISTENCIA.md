# Matriz de consistência — Fase 00

Data da revisão: 2026-08-02  
Resultado: nenhum conflito arquitetônico conhecido.

| Tema | Documento Mestre | Arquitetura | Dados | Segurança | Roadmap/Backlog | Resultado |
|---|---|---|---|---|---|---|
| Produto | Camada colaborativa | Domínios colaborativos | Entidades contextuais | Controles proporcionais | Fases por valor | Consistente |
| Fronteira | Workspace central | Workspace/tenant | `workspace_id` e memberships | Isolamento e policy scope | Fases 01/05 | Consistente |
| Identidade | NEXACT ID compartilhado | Adapter OIDC/OAuth | Sujeito externo mínimo | ID autentica, Connect autoriza | IDN/SEC | Consistente |
| Arquivos | NEXACT Cloud | Cloud + metadados locais | Objeto externo/versionamento | Quarentena e URL curta | Fase 03/CLD | Consistente |
| Comunicação | Capacidade, não produto inteiro | Módulo + realtime/eventos | Conversas/mensagens/revisões | Autorização por audiência | Fase 02/COM | Consistente |
| Autorização | Security by Design | Checagem por caso de uso | roles/permissions/assignments | RBAC escopado, deny default | SEC/WKS | Consistente |
| Eventos | Interoperabilidade | Outbox, at-least-once | outbox/inbox | Payload mínimo e auditável | INF/INT | Consistente |
| IA | Contextual e governada | Gateway/adapters | request/context/usage | Mesmo escopo do usuário | Fase 10/AI | Consistente |
| Escala | Horizontal/internacional | Células e extração seletiva | Shard por home region | Residência/continuidade | Gate futuro | Consistente |
| Auditoria | Rastreabilidade | Serviço transversal | Eventos imutáveis | Separada de logs | SEC/DOC | Consistente |

## Verificação de entregáveis

| Prompt | Entregáveis obrigatórios | Evidência | Estado |
|---|---|---|---|
| NEX-CON-00 | 20 capítulos, visão, premissas, riscos, dependências e diagrama | Documento Mestre + relatório | Atendido |
| NEX-CON-01 | Camadas, módulos, serviços, integrações, 8 diagramas, ADRs | Arquitetura Geral + ADRs | Atendido |
| NEX-CON-02 | Estratégia, entidades, relações, índices, convenções e DERs | Modelo de Dados com 61 entidades/5 diagramas | Atendido |
| NEX-CON-03 | Identidade, acesso, proteção, LGPD, riscos e 9 diagramas | Arquitetura de Segurança com 10 diagramas | Atendido |
| NEX-CON-04 | Fases, dependências, backlog, releases, testes, indicadores e governança | Roadmap + Backlog | Atendido |

## Decisões abertas, sem conflito

Estas questões foram deliberadamente adiadas e têm backlog; não invalidam a baseline:

- Stack concreta, provedor de nuvem e metas numéricas de SLO/RTO/RPO.
- Contratos finais e disponibilidade de NEXACT ID/Cloud/NexactCAD.
- Fronteira equivalente para conversas pessoais fora de workspace.
- Política comercial, cotas, preços e regiões internacionais.
- Requisito futuro de E2EE e implicações para busca/moderação.
- Semântica regulatória de aprovações técnicas e assinaturas.

## Regra para futuras divergências

Qualquer mudança que altere uma linha desta matriz exige análise de impacto nos cinco documentos, novo ADR (ou substituição explícita), atualização do backlog e registro no changelog antes da implementação.

