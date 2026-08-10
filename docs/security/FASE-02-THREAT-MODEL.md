# Threat model — Fase 02 Comunicação

Data-base: 2026-08-10
Escopo: conversas, grupos, arquivos, notificações e pesquisa.

## Ativos e fronteiras

Ativos confidenciais: corpo e revisões de mensagens, memberships, metadados/binários, notificações, perfil, sessão e auditoria. A fronteira principal é a audiência ativa: participante de conversa, membro de grupo, membro/proprietário de projeto ou destinatário da notificação.

```mermaid
flowchart LR
  U[Usuário autenticado] --> API[API versionada]
  API --> AUTH[Autorização contextual]
  AUTH --> D1[(D1: metadados)]
  AUTH --> R2[(R2: objetos privados)]
  D1 --> EVT[Evento]
  EVT --> NOTIF[Notificação]
  AUTH --> SEARCH[Providers de pesquisa]
```

## Ameaças e controles

| Ameaça | Controle atual | Estado |
|---|---|---|
| Acesso sem sessão | `requireSession` em toda rota privada e teste estático recursivo | Mitigada |
| IDOR em conversa/grupo/projeto/arquivo | autorização no repository/service; respostas 403/404; regressões negativas | Mitigada |
| Ex-membro descobre mensagens/arquivos | `archived_at`, status do contexto e autorização pré-ranking | Mitigada no hardening 14A |
| Autor removido altera mensagem histórica | participação ativa exigida em edição/exclusão | Mitigada no hardening 14A |
| Reply/read pointer cruza conversa | alvo validado no mesmo `conversation_id` | Mitigada no hardening 14A |
| Enumeração por pesquisa/diretório | sessão, limite de tamanho, rate limit, resultado mínimo e e-mail fora da busca global | Mitigada; monitorar abuso |
| Injeção SQL | statements preparados e bindings em todas as consultas dinâmicas | Mitigada |
| XSS | React escaping; sem HTML arbitrário ou `dangerouslySetInnerHTML` | Mitigada |
| CSRF | cookie `SameSite=Lax`, APIs JSON e ausência de mutações GET | Mitigada nesta arquitetura; reavaliar SSO cross-site |
| Upload malicioso/path traversal | nome normalizado, allowlist, MIME/extensão/assinatura, chave aleatória, limite e SHA-256 | Parcial; antivírus externo pendente |
| SSRF | URLs armazenadas não são buscadas pelo servidor; endpoints NEXACT ID configurados por ambiente | Mitigada |
| Spam/abuso | rate limits em login, mensagens, grupos, convites, projetos, arquivos, diretórios e pesquisas | Mitigada na baseline; tuning por telemetria pendente |
| Vazamento em logs | logging estruturado, redação recursiva e ausência de payload | Mitigada |
| Duplicidade de notificação | evento e idempotency key por destinatário/canal | Mitigada |
| Corrida/polling excessivo | transporte sem sobreposição, suspenso com aba oculta | Mitigada no hardening 14A |

## Matriz resumida deny-by-default

| Recurso | Leitura | Mutação |
|---|---|---|
| DM | participante ativo | participante ativo; mensagem apenas pelo autor |
| Grupo | membro ativo | owner/admin; papel apenas pelo owner; saída pelo próprio membro |
| Arquivo | audiência ativa do contexto | upload por audiência; exclusão pelo proprietário |
| Notificação | somente destinatário | somente destinatário |
| Pesquisa | somente registros retornados por provider autorizado | não aplicável |

## Riscos residuais

- antivírus/quarentena corporativos são dependência externa obrigatória antes de beta com uploads não confiáveis;
- retenção, direitos do titular e revisões dependem de decisão do DPO;
- regras WAF, reputação, detecção de comportamento e alertas dependem da infraestrutura de produção;
- políticas de moderação, denúncia e bloqueio pertencem às fases seguintes;
- testes de carga/soak com volume representativo permanecem P2 antes do beta.
