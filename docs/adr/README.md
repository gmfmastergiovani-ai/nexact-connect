# Architecture Decision Records

| ADR                                                                       | Decisão                                                                                                   | Status |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------ |
| [ADR-0001](ADR-0001-MONOLITO-MODULAR.md)                                  | Iniciar como monólito modular evolutivo                                                                   | Aceita |
| [ADR-0002](ADR-0002-WORKSPACE-FRONTEIRA.md)                               | Workspace como fronteira de colaboração e autorização                                                     | Aceita |
| [ADR-0003](ADR-0003-PERSISTENCIA-POLIGLOTA.md)                            | PostgreSQL como sistema de registro e persistência complementar                                           | Aceita |
| [ADR-0004](ADR-0004-IDENTIDADE-FEDERADA.md)                               | NEXACT ID como autoridade de identidade                                                                   | Aceita |
| [ADR-0005](ADR-0005-RBAC-ABAC.md)                                         | RBAC com evolução controlada para ABAC                                                                    | Aceita |
| [ADR-0006](ADR-0006-EVENTOS-OUTBOX.md)                                    | Eventos de integração via outbox e entrega ao menos uma vez                                               | Aceita |
| [ADR-0007](ADR-0007-ARQUIVOS-CLOUD.md)                                    | Binários no NEXACT Cloud; metadados no Connect                                                            | Aceita |
| [ADR-0008](ADR-0008-REGIONALIZACAO.md)                                    | Preparação para residência e operação multi-região                                                        | Aceita |
| [ADR-0009](ADR-0009-STACK-WEB.md)                                         | Stack web e runtime da fundação                                                                           | Aceita |
| [ADR-0010](ADR-0010-SESSAO-OPAQUE.md)                                     | Sessão opaca sobre identidade NEXACT ID                                                                   | Aceita |
| [ADR-0011](ADR-0011-WORKSPACE-PESSOAL-MINIMO.md)                          | Contexto pessoal mínimo para Projetos                                                                     | Aceita |
| [ADR-0012](ADR-0012-SEPARACAO-PERFIL-IDENTIDADE.md)                       | Separação entre identidade e perfil Connect                                                               | Aceita |
| [ADR-0013](ADR-0013-DESIGN-SYSTEM-SHELL.md)                               | Design System e shell responsivo                                                                          | Aceita |
| [ADR-0014](ADR-0014-REALTIME-ADAPTATIVO.md)                               | Atualização adaptativa de conversas privadas                                                              | Aceita |
| [ADR-0015](ADR-0015-HARDENING-PORTABILIDADE-E-CONTROLES.md)               | Hardening, portabilidade e controles operacionais                                                         | Aceita |
| [ADR-0016](ADR-0016-GRUPO-COMO-CONTEXTO-DE-CONVERSA.md)                   | Grupo como contexto colaborativo ligado a conversa                                                        | Aceita |
| [ADR-0017](ADR-0017-ARQUIVO-LOGICO-E-STORAGE-PORT.md)                     | Arquivo lógico e storage privado por porta                                                                | Aceita |
| [ADR-0018](ADR-0018-EVENTO-NOTIFICACAO-DELIVERY.md)                       | Separação entre evento, notificação e canal                                                               | Aceita |
| [ADR-0019](ADR-0019-PESQUISA-POR-PROVIDERS-AUTORIZADOS.md)                | Pesquisa por providers autorizados                                                                        | Aceita |
| [ADR-0020](ADR-0020-NEXACT-CLOUD-CORE.md)                                 | Cloud Core, espaços e objetos físicos                                                                     | Aceita |
| [ADR-0021](ADR-0021-HIERARQUIA-E-LIXEIRA-CLOUD.md)                        | Hierarquia lógica e lixeira do Cloud                                                                      | Aceita |
| [ADR-0022](ADR-0022-VERSOES-IMUTAVEIS-CLOUD.md)                           | Versões imutáveis e restauração não destrutiva                                                            | Aceita |
| [ADR-0023](ADR-0023-SYNC-IDEMPOTENTE-E-RECONCILIACAO.md)                  | Sync idempotente, conflitos e reconciliação                                                               | Aceita |
| [ADR-0024](ADR-0024-ACL-NO-ARQUIVO-LOGICO.md)                             | ACL e compartilhamentos no arquivo lógico                                                                 | Aceita |
| [ADR-0025](ADR-0025-COMUNIDADE-DOMINIO-TEMATICO.md)                       | Comunidade como domínio temático independente                                                             | Aceita |
| [ADR-0026](ADR-0026-MEMBERSHIP-CAPABILITIES-E-MODERACAO.md)               | Membership, capabilities e moderação contextual                                                           | Aceita |
| [ADR-0027](ADR-0027-CANAIS-REUTILIZAM-MOTOR-DE-MENSAGENS.md)              | Canais reutilizam mensagens; discussões permanecem conteúdo persistente                                   | Aceita |
| [ADR-0028](ADR-0028-TAXONOMIA-E-RELEVANCIA-DETERMINISTICA.md)             | Taxonomia administrável, privacidade pré-ranking e relevância determinística                              | Aceita |
| [ADR-0029](ADR-0029-CONFIANCA-INSTITUCIONAL-E-OWNERSHIP-DE-PLATAFORMA.md) | Confiança institucional exclusiva e ownership técnico de plataforma                                       | Aceita |
| [ADR-0030](ADR-0030-WORKSPACE-RAIZ-DA-COLABORACAO.md)                     | Workspace como raiz da colaboração profissional; Project como unidade de trabalho                         | Aceita |
| [ADR-0031](ADR-0031-PROJECT-UNIDADE-DE-TRABALHO-DO-WORKSPACE.md)          | Project existente evolui como unidade de trabalho autorizada pelo Workspace                               | Aceita |
| [ADR-0032](ADR-0032-AUTORIZACAO-POR-ORIGEM-E-REVOGACAO.md)                | Acesso ao Project por Workspace, origem direta ou Equipe, com revogação imediata                          | Aceita |
| [ADR-0033](ADR-0033-PROJECT-COMO-CONTEXTO-AGREGADOR.md)                   | Project agrega Cloud, conversas e Search sem duplicar motores                                             | Aceita |
| [ADR-0034](ADR-0034-ACTIVITY-COMO-PROJECAO-AUTORIZADA-DE-EVENTOS.md)      | Activity projeta eventos existentes com autorização atual; Audit e Work Intelligence permanecem separados | Aceita |
| [ADR-0035](ADR-0035-CONTEXTO-TECNICO-E-NUMERACAO.md)                      | Contextos técnicos opcionais, numeração local concorrente e referência histórica tipada                   | Aceita |
| [ADR-0036](ADR-0036-RESPOSTA-TECNICA-TRANSACIONAL.md)                     | Resposta técnica transacional, autoria imutável e isolamento Project Cloud                                | Aceita |
| [ADR-0037](ADR-0037-REVIEW-CICLOS-E-VERSAO-IMUTAVEL.md)                   | Review com ciclos e snapshot imutável de versão, distinta de Approval                                     | Aceita |
| [ADR-0038](ADR-0038-DECISOES-TECNICAS-IMUTAVEIS.md)                       | Decisions técnicas imutáveis, versionadas e vinculadas à versão analisada                                 | Aceita |
| [ADR-0039](ADR-0039-CENTRAL-TECNICA-COMO-PROJECAO-AUTORIZADA.md)          | Central Técnica agrega fontes existentes após autorização atual                                           | Aceita |
| [ADR-0040](ADR-0040-REVALIDACAO-DE-ACESSO-EM-PROJECOES-DERIVADAS.md)      | Projeções derivadas revalidam acesso atual, expiração e status de Equipe                                   | Aceita |
| [ADR-0041](ADR-0041-INTEGRACAO-NEXACTCAD-COMO-CLIENTE-NAO-CONFIAVEL.md)   | NexactCAD autentica como cliente externo e permanece fora da trust boundary                                | Aceita |

ADRs são imutáveis após aceitos. Uma decisão substituída recebe novo ADR e referência explícita ao anterior.
