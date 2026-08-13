# NEX-CON-29A — Hardening da Fase 05

Status: concluído localmente em 2026-08-13.

## Resultado

A Fase 05 foi consolidada mantendo `Workspace → Project → Membership/Team → Authorization → Connect + Cloud → Activity`. Workspace permanece a raiz da colaboração profissional; Project permanece a unidade de trabalho dentro de exatamente um Workspace. Community e Group continuam domínios distintos. O Group criado para comunicação de Project é recurso técnico gerenciado pelo Project e não aceita mutações pelo fluxo genérico de Groups.

Foram corrigidas três pendências P1 internas: revogação incompleta do Group/conversa contextual após remoção de acesso direto ou por Team; lifecycle incompleto de Team; e referência assíncrona inválida ao limpar formulários de convite/criação. Editar/arquivar Team, confirmações destrutivas, expiração em Search e reautorização do Group contextual foram consolidados. A remoção de uma origem preserva outra origem válida; a remoção da última origem revoga Project Home, Cloud, conversa, Group, Search, Activity e Central.

## Matriz de auditoria

| Área | Evidência | Resultado |
|---|---|---|
| Workspace pessoal | provisionamento, retry e unicidade | aprovado |
| Projects legados | migration `0026`, UUID/owner/metadados/version preservados | aprovado |
| Team | criação, edição, membros, remoção e arquivamento | aprovado |
| Autorização | deny by default, owner protegido, papéis fechados, origens independentes | aprovado |
| Connect + Cloud | um Cloud Root e uma conversa principal por Project; sem storage/motor paralelo | aprovado |
| Revogação | direta, Team, Team member, Workspace member e origem dupla | aprovado |
| Search/Activity/Central | escopo, expiração, Project restrito e pós-revogação | aprovado |
| Work Intelligence | contrato apenas; sem coleta, streaming ou NexactCAD funcional | aprovado |

## Classificação final

- P0 internas abertas: zero.
- P1 internas abertas: zero.
- P2/P3: melhorias e escala real permanecem no Backlog.
- Condicionantes externos: NEXACT ID oficial, malware scanning, KMS, backup/PITR, retenção/DPO, observabilidade corporativa e carga real.

O anexo recebido termina truncado no item 76 após a definição de P1. A classificação P0/P1/P2/P3 e os gates oficiais já versionados no projeto foram preservados; nenhum requisito técnico anterior foi descartado por essa truncagem.

## Limites mantidos

Não foram implementados Contexto Técnico, revisão/aprovação técnica, NexactCAD funcional, Live View, Worklog, Performance, Empresas, Marketplace, IA ou coautoria.
