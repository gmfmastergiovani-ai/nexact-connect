# Threat Model — Fase 07 / NexactCAD Integration Core

## Fronteira e ativos

O Desktop, seus arquivos locais, extensões e máquina estão fora da trust boundary. Ativos protegidos: identidade, sessão, memberships, Projects privados, contexto, audit log e configuração do ambiente.

| Ameaça | Controle implementado | Risco residual / próximo gate |
| --- | --- | --- |
| token theft/replay | TLS, JWT verificado, sessão opaca hasheada, expiração, logout e revogação | malware local pode ler memória; cofre do SO pertence ao Desktop |
| token em log | logger registra código/rota, nunca headers ou corpo; cliente sem console de credenciais | crash reporter desktop deve manter redaction |
| cliente comprometido | payload não confiável, schema, limites, ator server-side e least privilege | integridade absoluta da máquina local não é demonstrável |
| version spoofing | versão usada só para compatibilidade; capability server-side | attestation não é necessária nesta fase |
| instance spoofing/IDOR | UUID não autentica; vínculo composto instância+usuário; sessão exigida; denial auditado | usuário pode reinstalar/gerar novo UUID, comportamento aceitável |
| Workspace/Project BOLA | listas e seleção usam repositórios oficiais; 404 indistinguível; revalidação por chamada | teste produtivo depende de tenants de QA |
| cross-context | Project/Workspace derivados do Project autorizado; vínculo composto usuário+instância+identidade local e arquivo autorizado no Cloud Space do Project | QA produtivo entre tenants permanece dependência de ambiente |
| DNX malicioso/tampering | extensão, MIME, manifesto DNX e SHA-256 validados; R2 verificado após upload e no download | validação semântica completa continua no serializer NexactCAD |
| overwrite/conflito | versão-base, revision ID, idempotência e conflito explícito; sem last-write-wins | merge semântico CAD está fora do escopo |
| path traversal no download | servidor não recebe caminho local; nome sanitizado, temporário, checksum, backup e substituição atômica por port | implementação concreta pertence ao adapter Electron |
| IDOR/BOLA técnico | item/response/review/decision são aceitos somente após sessão + instalação + binding + Project atual + arquivo/versão revalidados | matriz produtiva depende dos tenants de QA |
| mass assignment/spoofing | fachada aceita allowlist mínima; ator, autoria, reviewer, approver, tenant, status e versão apresentada são server-owned | cliente comprometido ainda pode enviar conteúdo em nome da sessão roubada |
| cache entre usuários | TTL, chave identidade+binding e limpeza em deny, logout e troca de usuário; secrets excluídos | storage concreto e criptografia at-rest pertencem ao Electron |
| mutação offline obsoleta | apenas drafts locais; resolve/reopen/Review/Decision nunca são enfileirados; revalidação precede envio | conflito exige intervenção do usuário |
| XSS técnico | strings renderizadas por React sem HTML bruto; backend rejeita markup ativo | links externos continuam sujeitos à política do shell desktop |
| revogação durante uso | próxima operação falha; contexto remoto indisponível; local preservado | UI real precisa consumir o estado no Desktop |
| polling/abuso | rate limits por família e intervalo recomendado | métricas e thresholds devem ser calibrados com tráfego real |
| Presence cross-project/workspace | Project e File derivados do contexto/binding; consulta revalida viewer e cada colaborador; contagem só após autorização | D1 efêmero poderá migrar para serviço distribuído |
| presença obsoleta/revogação | TTL 90 s, heartbeat 30 s, encerramento em logout/switch/revoke e filtro por membership atual | falha abrupta permanece visível no máximo até o TTL |
| event spoofing/injection | allowlist fechada, ator/aplicação/contexto server-owned, metadata 1 KiB e rate limit | cliente comprometido pode gerar eventos permitidos em nome da sessão roubada |
| replay/duplicação | recibo por sessão+idempotency key e fingerprint; publicação Cloud não cria evento CAD duplicado | retenção do recibo operacional é 30 dias |
| inferência de desempenho | sem mouse, teclado, CPU, idle, Worklog, score ou ranking; textos declaram não produtividade | governança Work Intelligence futura exige RIPD própria |
| ambiente adulterado | HTTPS fora de dev e produção recusa localhost | assinatura/config de release pertence ao gate desktop |
| URI maliciosa / parameter pollution | scheme/action/quantidade de segmentos fixos, UUID, máximo 1.024, sem query/hash/credenciais/porta/percent-encoding/controle | parser nativo deve reutilizar os mesmos vetores no gate Electron |
| command injection / protocol hijacking | URI tratada como dado; nenhum shell/comando derivado; registro por usuário, executável assinado e ownership no uninstall especificados | implementação e assinatura pertencem ao instalador externo |
| open redirect / segredo no link | retorno CAD → Connect é path relativo; builders não aceitam host; token, path local e URL assinada são proibidos | extensões futuras precisam revisão do contrato |
| deep link IDOR/BOLA | link é somente intenção; sessão, Project membership, Workspace, arquivo Cloud e referência técnica são revalidados server-side | matriz produtiva cross-tenant permanece QA de ambiente |
| versão histórica adulterada | file/version precisam pertencer ao mesmo contexto; bytes da versão exata passam por checksum e abrem temporários/read-only | lifecycle do arquivo temporário pertence ao adapter Electron |
| perda por estado local | `LOCAL_AHEAD` nunca baixa remoto; `CONFLICT`/`REMOTE_AHEAD` exigem fluxo explícito; links são serializados | merge semântico continua fora do escopo |
| contexto offline obsoleto | somente recurso local previamente confiável abre com `remoteValidated=false`; desconhecido falha fechado | UX real depende do storage identity-scoped do Desktop |
| revogação mascarada como offline | invalidação central de `401` interrompe heartbeat, limpa token/cache/contexto remoto e mantém `AUTH_REQUIRED`; painel oculta dados protegidos | rascunho/arquivo local são preservados e não são autoridade remota |
| idempotency key com conteúdo diferente | atualização da versão-base usa guarda negativa atômica por fingerprint; receipt/audit só nascem para a operação efetiva | versionamento Cloud mantém sua própria idempotência como segunda barreira |
| abuso de leitura CAD | todas as 26 rotas CAD possuem rate limit explícito por usuário/instalação conforme sensibilidade | calibração produtiva depende de observabilidade real |

Não há mouse/teclado/idle telemetry, captura de tela, Worklog, Live View ou produtividade. Audit registra registration, sessão, associação de Project e revogação de instância; presença e abertura comum não alimentam Notification ou Activity Feed. Telemetria de deep links fica limitada a rota/status/correlation ID e não persiste URI completa.
