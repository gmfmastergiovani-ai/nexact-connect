# Threat Model — Fase 03 NEXACT Cloud

Data: 2026-08-10 · Estado: consolidado

| Ameaça | Controle implementado | Evidência |
|---|---|---|
| acesso entre tenants | espaço derivado da sessão e filtro obrigatório | testes outsider/owner |
| enumeração de arquivo/share | 404 uniforme | regressão negativa API |
| arquivo disfarçado | allowlist MIME/extensão + assinatura + SHA-256 | política central e gate |
| overwrite/perda de evidência | objetos e versões imutáveis | ADR-0022 e testes restore |
| lost update | `expectedVersion` e 409 | versionamento e sync |
| retry duplicado | chave idempotente por espaço/cliente | replay testado |
| retry duplicado de upload | `Idempotency-Key` + checksum; conflito para conteúdo diferente | Cloud e Connect Files |
| divergência D1–R2 | `stat`, tamanho/checksum e registro degradado | integrity API |
| escalada por share | ACL lógica, permissão, validade e revogação | matriz view/download/revoke |
| vazamento de chave física | download mediado e provider encapsulado | CloudService/ports |
| abuso de upload | limite 20 MiB/21 MiB, quota e rate perimeter | request integrity/Cloud quota |
| path traversal e nomes hostis | normalização Unicode, nome lógico sem chave física derivada do usuário | QA de nomes e arquitetura Cloud |
| mass assignment de metadados | allowlist central de campos e limite de tamanho | testes de metadados/tags |
| ciclo ou árvore excessiva | CTE tenant-scoped, prevenção de self-parent/ciclo e limite de 12 níveis | contratos de hierarquia e QA API |
| cópia ou movimento cross-tenant | origem, destino e parent resolvidos no mesmo espaço; 404 uniforme | matriz IDOR de pasta/arquivo/cópia |
| corrida de rename/move | versão esperada e resposta 409 para estado obsoleto | teste de concorrência otimista |

## Riscos residuais externos

- antivírus/quarentena e preview isolado dependem de serviço corporativo (SEC-008/016);
- backup/PITR, restore drill, KMS e telemetria externa dependem da plataforma;
- links anônimos ficam desabilitados até aprovação DPO e controles antiabuso;
- retenção, legal hold e expurgo de versões requerem política LGPD;
- advisories `image-size` permanecem isolados no tooling Vinext (SEC-015), com produção sem vulnerabilidades.

Decisão: nenhum risco P0/P1 interno conhecido impede a continuidade técnica; beta/produção permanecem condicionados aos itens externos.
