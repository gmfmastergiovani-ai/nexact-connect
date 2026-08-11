# Threat Model — Fase 03 NEXACT Cloud

Data: 2026-08-10 · Estado: consolidado

| Ameaça | Controle implementado | Evidência |
|---|---|---|
| acesso entre tenants | espaço derivado da sessão e filtro obrigatório | testes outsider/owner |
| enumeração de arquivo/share | 404 uniforme | regressão negativa API |
| arquivo disfarçado | allowlist MIME/extensão + assinatura + SHA-256 | política central e gate |
| overwrite/perda de evidência | objetos e versões imutáveis | ADR-0022 e testes restore |
| lost update de conteúdo | `expectedRevision`, batch condicional e 409 | teste R1/R2 concorrente |
| retry duplicado | chave idempotente por espaço/cliente | replay testado |
| retry duplicado de upload | `Idempotency-Key` + checksum; conflito para conteúdo diferente | Cloud e Connect Files |
| divergência D1–R2 | `stat`, tamanho/checksum e registro degradado | integrity API |
| indisponibilidade do provider vaza detalhe/corrompe estado | erro 503 normalizado, compensação e idempotência | contrato R2 e fluxo de upload |
| escalada por share | autorização central por capacidade, validade e revogação | matriz viewer/contributor/editor/manager |
| allow herdado vence exceção sensível | deny explícito precede allow direto, de grupo ou herdado | teste deny no arquivo sob pasta compartilhada |
| acesso residual após saída de grupo | membership consultada dinamicamente em cada decisão | teste join → allow → leave → deny |
| grant expirado ainda pesquisável/sincronizável | expiração avaliada em autorização, catálogo, pesquisa e sync | teste antes/depois de `expiresAt` |
| mass assignment de owner/tenant/grantedBy | payload allowlisted e contexto derivado da sessão/recurso | teste cross-tenant e campos sensíveis |
| IDOR/BOLA de grant | grant resolve recurso e exige `MANAGE_ACCESS`; 404 uniforme | patch/delete por terceiro |
| enumeração por breadcrumb ou pesquisa | breadcrumb compartilhado mínimo e autorização antes do ranking | QA de catálogo/pesquisa |
| vazamento de chave física | download mediado e provider encapsulado | CloudService/ports |
| abuso de upload | limite 20 MiB/21 MiB, quota e rate perimeter | request integrity/Cloud quota |
| abuso de download, versão, ACL ou reconciliação | buckets por usuário e operação, sem identificador público no key hash | contratos de rate limit Cloud |
| path traversal e nomes hostis | normalização Unicode, nome lógico sem chave física derivada do usuário | QA de nomes e arquitetura Cloud |
| mass assignment de metadados | allowlist central de campos e limite de tamanho | testes de metadados/tags |
| ciclo ou árvore excessiva | CTE tenant-scoped, prevenção de self-parent/ciclo e limite de 12 níveis | contratos de hierarquia e QA API |
| cópia ou movimento cross-tenant | origem, destino e parent resolvidos no mesmo espaço; 404 uniforme | matriz IDOR de pasta/arquivo/cópia |
| corrida de rename/move | versão esperada e resposta 409 para estado obsoleto | teste de concorrência otimista |
| IDOR/enumeração de revisão | join file/version/space e 404 uniforme | listar/detalhar/baixar/restaurar/criar cross-tenant |
| spoofing de autoria/origem/checksum | ator da sessão, origem definida pelo endpoint e checksum calculado | regressão mass-assignment |
| reescrita de histórico | versões append-only e objetos físicos imutáveis | ADR-0022 e teste V1→V4 |
| retry criar múltiplas versões | chave idempotente por arquivo e checksum | replay de upload de versão |
| side-channel por deduplicação | sem deduplicação global e sem hash público | decisão ADR-0022 |
| versão histórica inconsistente | validação de tenant, objeto, tamanho e checksum | download/restauração histórica |
| cursor manipulado, adivinhado ou reutilizado entre clientes | token aleatório persistido e consulta por espaço+usuário+cliente | testes tamper e multi-tenant |
| eventos fora de ordem ou reaplicados | sequência monotônica e checkpoint opaco | teste de cursor sem repetição |
| spoof de revisão/checksum no sync | revisão corrente no D1 e SHA-256 recalculado | testes `REVISION_CONFLICT` e mismatch |
| confirmação ou conflito por IDOR | arquivo/conflito/cursor resolvidos no espaço da sessão, 404 uniforme | matriz negativa NEX-CON-18 |
| abuso/payload excessivo no sync | 21 MiB, validação de arquivo e rate limits separados | request integrity e QA API |
| deleção indevida durante reconciliação | somente sinalização auditável, `repairApplied:false` | contrato e teste de integridade |

## Riscos residuais externos

- antivírus/quarentena e preview isolado dependem de serviço corporativo (SEC-008/016);
- backup/PITR, restore drill, KMS e telemetria externa dependem da plataforma;
- timeout/circuit breaker e chaos test do provider dependem do SLO e telemetria corporativos (CLD-014);
- links anônimos ficam desabilitados até aprovação DPO e controles antiabuso;
- retenção, legal hold e expurgo de versões requerem política LGPD;
- advisories `image-size` permanecem isolados no tooling Vinext (SEC-015), com produção sem vulnerabilidades.

Decisão: nenhum risco P0/P1 interno conhecido impede a continuidade técnica; beta/produção permanecem condicionados aos itens externos.
