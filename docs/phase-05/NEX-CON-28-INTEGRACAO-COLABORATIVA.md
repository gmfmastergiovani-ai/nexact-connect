# NEX-CON-28 — Integração Colaborativa: Connect + Cloud

Status: concluído localmente em 2026-08-13.

## Decisão central

**Project é contexto agregador; os serviços permanecem pertencendo aos seus domínios originais.** Não existem `ProjectChat`, `ProjectStorage`, `ProjectSearchEngine` ou `ProjectNotificationEngine`.

O `ProjectIntegrationService` autentica o usuário, revalida sua audiência no Project e agrega, em paralelo, arquivos recentes, mensagens recentes, equipe e eventos de trabalho. Falha de um provider é apresentada como estado controlado e não converte o serviço em autoridade delegada.

## Vínculos e persistência

`project_resource_bindings` relaciona um Project a recursos independentes por `resource_type`: `cloud_space`, `cloud_root`, `group`, `conversation` e, futuramente, `application`. Há unicidade por `(project_id, resource_type)` e por `(resource_type, resource_id)`, bloqueando retries duplicados e vínculos cross-project/cross-workspace.

Cada Project recebe um `cloud_spaces.scope_type = project`, uma pasta lógica `project_root` e uma conversa/grupo principal `direct_key = project:{projectId}`. Projetos legados são provisionados sob demanda, preservando UUIDs e arquivos existentes; não há path físico no contrato.

## Autorização e herança

Precedência: Workspace ativo → audiência do Project → Cloud Space do Project → Cloud Root → pasta → arquivo. Owner/administrador gerenciam; project manager gerencia; editor edita; contributor envia conteúdo e versões; viewer lê e baixa. Deny/revogação do Project prevalece sobre autoria do arquivo, URL antiga, Search, Sync, histórico, versão e participação de conversa.

O Cloud Authorization Engine identifica o scope Project e recalcula o papel em cada operação. O motor de conversas confirma participant + acesso atual ao Project. Search contextual primeiro valida Workspace/Project e só então filtra providers. Links profundos não carregam autoridade.

## Experiência

Project Home oferece Visão geral, Arquivos, Conversas, Equipe e Atividade; raiz Cloud, conversa principal, arquivos/mensagens recentes, pesquisa “neste Projeto” e estados vazios/degradados. Contexto técnico aparece apenas como extensão futura, sem NexactCAD funcional, Worklog, Live View, Performance ou monitoramento.

Hardening NEX-CON-29A: o Group da conversa principal é `systemManaged` e reautorizado pelo Project. Mutação genérica de Group não pode convidar, remover ou alterar participantes do contexto, evitando confused deputy e divergência com Team/Project Participation.

## Eventos e histórico

Eventos de domínio existentes alimentam a atividade básica sem copiar Audit Log. Relações Cloud/conversa são auditadas. A timeline completa permanece no NEX-CON-29. URLs temporárias continuam limitadas pela expiração já emitida; revogação impede novas emissões e todo acesso mediado pela API.

## Evidências

Migration `0028`, gate de contratos `check:integration` e QA API cobrem idempotência, A/B/outsider, mensagem/notificação, upload, nova versão, Search contextual/global, cross-binding por constraints e revogação de Home/arquivo/versão/conversa/Search. No gate final, Projects p95 foi 110 ms, Files 136 ms, Search 96 ms, Authorization 115 ms e Notifications 85 ms.

Compartilhamento externo, guests, Contexto Técnico, NexactCAD funcional, coautoria e timeline completa permanecem fora do escopo.
