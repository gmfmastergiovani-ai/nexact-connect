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
| cross-context | Project/Workspace derivados do Project autorizado; FK composta sessão+usuário | DNX e Cloud exigirão threat model adicional no NEX-CON-36 |
| revogação durante uso | próxima operação falha; contexto remoto indisponível; local preservado | UI real precisa consumir o estado no Desktop |
| polling/abuso | rate limits por família e intervalo recomendado | métricas e thresholds devem ser calibrados com tráfego real |
| ambiente adulterado | HTTPS fora de dev e produção recusa localhost | assinatura/config de release pertence ao gate desktop |

Não há mouse/teclado/idle telemetry, captura de tela, Worklog, Live View ou produtividade. Audit registra registration, sessão, associação de Project e revogação de instância; navegação comum não alimenta Activity Feed.
