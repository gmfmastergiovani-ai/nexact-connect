# NEX-CON-03 — Arquitetura Oficial de Segurança

Status: aprovada como baseline de segurança  
Versão: 1.0.0  
Data-base: 2026-08-02  
Classificação: pública interna; não contém segredos ou configurações operacionais

## 1. Princípios gerais

1. **Security by Design:** ameaças e controles integram requisitos e aceite.
2. **Privacy by Design:** finalidade, minimização, transparência e ciclo de vida precedem coleta.
3. **Zero Trust:** identidade, dispositivo, serviço e contexto são verificados continuamente.
4. **Least Privilege:** acesso mínimo, escopado, temporário quando possível e revisável.
5. **Defense in Depth:** identidade, edge, aplicação, dados e operação possuem controles independentes.
6. **Secure Defaults:** ausência de política ou erro resulta em negação; recursos nascem privados.
7. **Fail Secure:** degradação não ignora autorização, classificação ou inspeção.
8. **Separation of Duties:** ações críticas requerem papéis distintos e, quando aplicável, dupla aprovação.
9. **Assume Breach:** segmentação, credenciais curtas, detecção e recuperação limitam blast radius.
10. **Auditability:** decisões privilegiadas e acessos relevantes deixam evidência íntegra.

## 2. Modelo geral de segurança

```mermaid
flowchart TB
  User["Usuário / dispositivo"] --> ID["NEXACT ID\nMFA · risco · sessão"]
  User --> Edge["Edge\nTLS · WAF · rate limit"]
  ID -->|"token curto e audience"| Edge
  Edge --> App["Connect\nvalidação · autorização · regras"]
  App --> Policy["Policy decision\nRBAC + contexto"]
  App --> Data["Dados classificados\ncriptografia · tenant"]
  App --> Shared["Serviços NEXACT\nidentidade de workload"]
  App --> Audit["Auditoria imutável"]
  Edge --> Detect["SIEM / detecção"]
  App --> Detect
  Data --> Detect
  Detect --> IR["Resposta a incidentes"]
```

Fronteiras de confiança: cliente não confiável; edge; workloads Connect; plano de dados; serviços compartilhados; terceiros; plano administrativo. Toda transição exige autenticação apropriada, autorização, validação, proteção de transporte e correlação.

## 3. Gestão de identidade — NEXACT ID

NEXACT ID é a única autoridade de autenticação humana. O Connect armazena apenas o sujeito estável e perfil mínimo. Fluxos usam padrões atuais do ecossistema (OIDC/OAuth 2.1, Authorization Code + PKCE para clientes públicos). Tokens de acesso têm vida curta, audience/recurso explícito, issuer conhecido, algoritmo permitido e rotação de chaves. Refresh tokens seguem rotação e detecção de reutilização quando aplicável.

```mermaid
sequenceDiagram
  actor U as Usuário
  participant C as Cliente
  participant ID as NEXACT ID
  participant G as Gateway
  participant A as Connect
  U->>C: Iniciar acesso
  C->>ID: Authorization Code + PKCE
  ID->>U: Autenticação, MFA/risco
  ID-->>C: Code
  C->>ID: Code + verifier
  ID-->>C: Tokens curtos
  C->>G: Request + access token
  G->>G: Validar issuer, audience, exp, assinatura
  G->>A: Sujeito + contexto verificado
  A->>A: Autorizar ação/recurso
  A-->>C: Resposta segura
```

Ciclo de vida:

- Provisionamento just-in-time controlado e sincronização por eventos idempotentes.
- Recuperação de acesso pertence ao ID, com verificação forte e notificação.
- Mudanças de senha, risco, desligamento ou comprometimento revogam sessões relevantes.
- Dispositivos confiáveis têm vínculo revogável, expiração e não eliminam step-up.
- Contas de serviço usam workload identity, não usuários compartilhados ou chaves longevas.
- Break-glass é nominativo, temporário, fortemente autenticado, alertado e revisado.

## 4. Controle de acesso

O modelo inicial é RBAC com escopo. Decisão efetiva combina sujeito, membership ativa, papel, permissão, workspace/recurso, classificação, expiração, estado do recurso e contexto de risco. Evolução ABAC adicionará políticas versionadas apenas quando casos concretos exigirem.

```mermaid
flowchart LR
  Subject["Sujeito"] --> Membership["Membership ativa"]
  Membership --> Assignment["Papel + escopo + validade"]
  Assignment --> Permission["Permissão: recurso.ação"]
  Resource["Recurso + workspace + classificação"] --> Decision["Policy decision"]
  Permission --> Decision
  Context["Dispositivo · risco · tempo · finalidade"] --> Decision
  Decision -->|"allow explícito"| Action["Executar"]
  Decision -->|"deny / indeterminado"| Block["Negar e registrar"]
```

```mermaid
sequenceDiagram
  participant R as Request
  participant A as Aplicação
  participant P as Policy engine
  participant D as Dados
  participant L as Auditoria
  R->>A: ação + recurso
  A->>P: sujeito, tenant, ação, recurso, contexto
  P->>D: memberships/policy version
  D-->>P: atributos mínimos
  P-->>A: allow/deny + reason + obligations
  alt permitido
    A->>D: operação escopada ao tenant
    A->>L: evento quando relevante
    A-->>R: resultado
  else negado
    A->>L: tentativa conforme risco
    A-->>R: erro não enumerável
  end
```

Regras: deny by default; nenhuma autorização apenas na interface; ownership não implica acesso irrestrito; suporte não vê conteúdo por padrão; roles privilegiados têm revisão; acessos temporários expiram automaticamente; mudanças críticas invalidam caches de política.

## 5. Segurança dos workspaces

```mermaid
flowchart TB
  WS["Workspace: fronteira de política"] --> Members["Membros e convidados"]
  WS --> Projects["Projetos"]
  WS --> Channels["Canais"]
  WS --> Files["Arquivos"]
  Policy["Papel + escopo + classificação"] --> Members
  Policy --> Projects
  Policy --> Channels
  Policy --> Files
  Org["Política organizacional"] -->|"restrições, nunca grant implícito"| Policy
  Exceptions["Exceções explícitas e temporárias"] --> Policy
  Policy --> Audit["Auditoria"]
```

- Todo recurso colaborativo leva `workspace_id` e validação de pertencimento.
- Convites são únicos, expiráveis, revogáveis, resistentes a enumeração e vinculados à identidade ao aceitar.
- Convidados recebem escopo mínimo e expiração/revisão.
- Compartilhamento entre organizações é explícito e informa consequências.
- Transferência de ownership requer autenticação recente, confirmação e auditoria.
- Remoção de membro revoga sessões/autorização derivada e dispara reconciliação de shares.
- Políticas mais específicas podem restringir herança; elevação requer grant explícito.

## 6. Proteção dos dados

Classificação inicial: Público, Interno, Confidencial e Restrito. Cada classe define compartilhamento, logs permitidos, retenção, localização, backup e necessidade de step-up.

- Trânsito: TLS moderno em todos os hops; mTLS/workload identity internamente conforme plataforma.
- Repouso: criptografia gerenciada em banco, objetos, backups, filas e índices.
- Campos restritos: criptografia de aplicação ou tokenização quando ameaça/finalidade justificar.
- Chaves: KMS/HSM, separação por ambiente/classe/região, rotação, acesso auditado; envelopes para dados.
- Segredos: secret manager, credenciais curtas, rotação e scanner; nunca em Git, logs ou imagem.
- Non-production: dados sintéticos ou anonimizados; cópia de produção requer exceção formal.
- Retenção: política por categoria/finalidade; legal hold; purge verificável em primários e derivados.

## 7. Proteção das comunicações

```mermaid
sequenceDiagram
  actor S as Remetente
  participant G as Gateway
  participant M as Mensagens
  participant B as Eventos
  participant R as Realtime
  actor D as Destinatário
  S->>G: mensagem + token + idempotency key
  G->>G: limites, schema, tamanho
  G->>M: sujeito/contexto validados
  M->>M: autorizar conversa e persistir + outbox
  M->>B: MessageCreated mínimo
  B->>R: evento autorizado
  R->>R: revalidar audiência/conexão
  R-->>D: atualização sem segredo
```

- Conteúdo é tratado como não confiável: escaping, sanitização e proteção contra links/preview maliciosos.
- Transporte realtime autentica handshake, renova autorização e limita subscriptions por sujeito/tenant.
- Eventos não carregam corpo integral quando referência basta.
- Notificações push/e-mail evitam conteúdo sensível por padrão e respeitam preferências/classificação.
- Proteção E2EE não é prometida nesta baseline; uma futura decisão deve tratar busca, moderação, backup e múltiplos dispositivos.
- Chamadas futuras exigem modelo de ameaças separado para sinalização, mídia, gravação e consentimento.

## 8. Segurança da infraestrutura

- Ambientes e contas isolados; produção sem acesso direto rotineiro.
- Imagens mínimas, assinadas, inventário/SBOM, scan e provenance do build.
- Redes com deny default, egress controlado e serviços privados quando possível.
- Containers sem root, filesystem read-only, capabilities mínimas e quotas.
- IaC revisada, policy-as-code e detecção de drift.
- WAF/CDN protegem edge; origin aceita apenas caminhos autorizados.
- Backups isolados e imutáveis; restauração testada.
- Dependências e runners de CI usam pinning, tokens efêmeros e proteção de branch.

## 9. Segurança das APIs

- Autenticação por token com issuer/audience/expiry e escopos; autorização no objeto.
- Validação allowlist, schemas estritos, limites de tamanho/profundidade e canonicalização.
- Rate limit por IP, sujeito, token, tenant e operação; quotas distintas para custo alto.
- Proteções contra BOLA/IDOR, mass assignment, injection, SSRF, replay e enumeração.
- Idempotency keys vinculadas ao ator/rota/payload e com TTL.
- CORS restrito, headers seguros, erros sem detalhes internos e correlation ID.
- Versionamento e depreciação; inventário de endpoints e consumidores.
- Webhooks assinados, timestamped, replay-protected, egress allowlist e retries seguros.
- Eventos de negação, abuso e administração alimentam detecção sem registrar credenciais.

## 10. Segurança de arquivos

```mermaid
sequenceDiagram
  actor U as Usuário
  participant A as Connect
  participant C as NEXACT Cloud
  participant S as Scanner/Sandbox
  participant L as Auditoria
  U->>A: solicitar upload (nome, tipo, tamanho, contexto)
  A->>A: autorizar, quota e classificação
  A->>C: URL temporária, objeto em quarentena
  U->>C: upload direto com limites
  C->>S: inspeção AV, tipo real, políticas
  S-->>A: resultado assinado/correlacionado
  alt aprovado
    A->>A: disponibilizar versão
  else rejeitado
    A->>C: manter quarentena/remover por política
  end
  A->>L: resultado e ator
```

Downloads usam autorização no momento da emissão e URL assinada curta, audience/objeto limitado. Nome, MIME e extensão não são confiáveis. Previews são isolados; arquivos ativos/macros recebem tratamento específico. Shares externos têm token armazenado como hash, validade, limite, revogação e, para conteúdo restrito, autenticação/step-up. Substituição cria nova versão, nunca sobrescreve evidência.

## 11. Auditoria

```mermaid
flowchart LR
  ID["NEXACT ID"] --> Collector["Coletor de auditoria"]
  Edge["Edge/API"] --> Collector
  Domain["Domínios"] --> Collector
  Admin["Plano administrativo"] --> Collector
  Collector --> Validate["Schema · redação · correlação"]
  Validate --> Store["Armazenamento imutável"]
  Store --> Search["Consulta autorizada"]
  Store --> SIEM["Detecção e alertas"]
  Store --> Archive["Retenção / legal hold"]
```

Auditoria é append-only, resistente a adulteração, com relógio sincronizado e acesso segregado. Registra login, sessão, autorização crítica, membros/papéis, compartilhamentos, dados restritos, administração, integrações, exportações e incidentes. Conteúdo integral, tokens e segredos são proibidos. Consultas e exportações da própria auditoria também são auditadas.

## 12. Monitoramento e detecção

- Casos de uso: credential stuffing, impossible travel/contexto anômalo, elevação de papel, download em massa, shares incomuns, abuso de API, malware, alterações de política e uso administrativo.
- Eventos recebem severidade, confiança, tenant, correlação e runbook.
- Alertas devem ser acionáveis, deduplicados e testados; métricas de MTTD/MTTR e falso positivo.
- Telemetria tem controle de acesso, retenção e redação; não é canal paralelo para conteúdo.
- Threat intelligence e regras passam por revisão; decisões automáticas de alto impacto permitem investigação.

## 13. Continuidade do negócio

```mermaid
flowchart LR
  Critical["Classificar jornadas e dados"] --> Targets["Definir SLO · RTO · RPO"]
  Targets --> Backup["Backup criptografado e imutável"]
  Targets --> Redundancy["Redundância regional/zonal"]
  Backup --> Restore["Teste de restauração"]
  Redundancy --> Failover["Teste de failover"]
  Restore --> Exercise["Exercício de desastre"]
  Failover --> Exercise
  Exercise --> Improve["Lições e atualização de planos"]
```

Backups não bastam: catálogo de dependências, procedimentos de degradação, contatos, comunicação, restore/failback e exercícios são obrigatórios. Regiões secundárias recebem apenas dados compatíveis com residência. RTO/RPO finais são gate pré-produção.

## 14. LGPD e privacidade

- Inventário de dados, controlador/operador, finalidade, base legal, compartilhamentos e retenção.
- Consentimento somente quando base adequada; granular, revogável e comprovável.
- Direitos do titular: confirmação, acesso, correção, portabilidade, informação, oposição e eliminação aplicável por workflow verificável.
- Privacy notices claros e versionados; mudanças materiais comunicadas.
- DPIA/RIPD para IA, monitoramento, biometria futura, perfilamento ou alto risco.
- Transferência internacional e suboperadores avaliados antes de ativar região/fornecedor.
- Analytics e IA usam dados mínimos, escopo autorizado, opt-out/controles aplicáveis e limites de retenção.
- Crianças/adolescentes, dados sensíveis e setores regulados exigem avaliação específica antes de suporte.

## 15. Segurança organizacional

| Papel | Responsabilidade |
|---|---|
| Product owner | Requisitos, risco aceito e prioridade |
| Security/Privacy | Padrões, threat modeling, DPIA, incidentes e assurance |
| Engenharia | Controles, testes, correções e operação segura |
| SRE/Operações | Disponibilidade, secrets, hardening, backup e resposta |
| Administradores | Mudanças autorizadas, justificadas e auditadas |
| Suporte | Verificação, acesso mínimo e escalonamento; sem impersonação invisível |
| Auditoria/Compliance | Revisão independente, evidências e retenção |
| Usuários/organizações | Gestão de membros, classificação e uso aceitável |

Acesso privilegiado usa JIT, aprovação, MFA resistente a phishing quando possível e gravação/auditoria proporcional. Offboarding revoga acesso prontamente.

## 16. Gestão de vulnerabilidades

Inventário de ativos → varredura contínua → triagem contextual (explorabilidade/exposição/dados) → owner e SLA → correção/mitigação → reteste → evidência. Inclui SAST, SCA/SBOM, secrets scan, IaC/container scan, DAST e testes manuais por risco. Exceções têm justificativa, controle compensatório e expiração.

Metas iniciais propostas, sujeitas à política corporativa: crítico explorável exposto, ação imediata e correção emergencial; crítico não exposto até 7 dias; alto até 30; médio até 90. Dependências fora de suporte são bloqueadoras.

## 17. Gestão de incidentes

```mermaid
flowchart LR
  Detect["Detectar e validar"] --> Classify["Classificar severidade"]
  Classify --> Contain["Conter e preservar evidência"]
  Contain --> Investigate["Investigar escopo e causa"]
  Investigate --> Eradicate["Erradicar e corrigir"]
  Eradicate --> Recover["Recuperar e monitorar"]
  Recover --> Notify["Comunicar/notificar quando aplicável"]
  Notify --> Learn["Post-incident sem culpa"]
  Learn --> Controls["Atualizar controles, backlog e runbooks"]
```

Plano define comando do incidente, severidades, canais alternativos, evidência, jurídico/privacidade, comunicação e fornecedores. Credenciais comprometidas são rotacionadas; escopo por tenant é determinado; notificações legais obedecem avaliação e prazo aplicável. Exercícios tabletop antecedem produção.

## 18. Avaliação de riscos

Escala: probabilidade P (1–5), impacto I (1–5), score P×I. 15–25 crítico, 8–14 alto, 4–7 médio, 1–3 baixo. Aceite de risco requer owner, prazo e aprovação proporcional.

| ID | Risco | P | I | Nível | Mitigação principal |
|---|---|---:|---:|---|---|
| SEC-01 | BOLA/IDOR entre workspaces | 4 | 5 | Crítico | Autorização por objeto, tenant constraints, testes negativos |
| SEC-02 | Comprometimento de conta/sessão | 4 | 5 | Crítico | MFA, tokens curtos, rotação, risco e revogação |
| SEC-03 | Arquivo malicioso | 4 | 4 | Crítico | Quarentena, scan, sandbox e previews isolados |
| SEC-04 | Exposição via share/notificação | 3 | 5 | Crítico | Defaults privados, expiração, conteúdo mínimo e auditoria |
| SEC-05 | Abuso de privilégio administrativo | 3 | 5 | Crítico | JIT, dupla aprovação, segregação e alertas |
| SEC-06 | Vazamento por logs/IA/analytics | 3 | 5 | Crítico | Redação, minimização, DLP, escopo e retenção |
| SEC-07 | Supply-chain compromise | 3 | 5 | Crítico | Pinning, SBOM, assinatura, runners e revisão |
| SEC-08 | Indisponibilidade de ID/Cloud | 4 | 4 | Crítico | Degradação segura, circuit breaker e continuidade conjunta |
| SEC-09 | Webhook/integração comprometida | 3 | 4 | Alto | Scopes, secret rotation, assinatura e egress control |
| SEC-10 | Falha de residência/retention | 3 | 5 | Crítico | Catálogo, home-region, lifecycle e auditoria |

## 19. Recomendações obrigatórias

- Threat model por jornada e matriz de autorização antes do código correspondente.

NEX-CON-28: contexto não concede acesso. Cloud, Conversation e Search consultam a audiência atual do Project; autoria de arquivo e participant residual não contornam revogação. Constraints de binding e testes A/B/outsider tratam IDOR/BOLA, confused deputy, cross-project e cross-workspace.
- Contratos de segurança formais com NEXACT ID/Cloud, incluindo incidentes e disponibilidade.
- Inventário de dados, retenção e RIPD iniciados na Fase 01.
- Pipeline com SBOM, scans, assinatura e gates proporcionais ao risco.
- Testes automatizados de isolamento multi-tenant e de autorização negativa.
- SLO, RTO/RPO, runbooks e exercícios antes do primeiro beta externo.
- IA só após controles de contexto, fornecedores, retenção, prompt injection e consumo.
- Nenhum segredo real, dado de produção ou acesso administrativo permanente em desenvolvimento.

## Changelog

- 1.0.0 — Baseline arquitetural inicial de segurança e privacidade.
- 1.1.0 — Fase 03 consolidada: autorização Cloud central deny-by-default, capacidades por papel, herança calculada, deny explícito, revogação/expiração por requisição, downloads mediados, rate limits por operação e matriz IDOR/cross-tenant.
- 1.2.0 — NEX-CON-20: Communities privado por padrão, owner/contexto server-side, DTO allowlist, trust status confiável, anti-impersonação normalizada, UUID/slug não enumeráveis, rate limits e Search autorizado.
- 1.3.0 — NEX-CON-29: timelines reautorizam Workspace, Project e recurso na leitura; Activity é somente leitura, minimizada e separada de Audit/Work Intelligence. Recentes não registram duração ou produtividade.
> Atualização Fase 05/NEX-CON-29A: revogação da última origem sincroniza Project, Cloud, conversa, Group, Search, Activity e Central; origem independente válida é preservada. P0/P1 internas conhecidas: zero.
> Atualização Fase 06/NEX-CON-30: Contexto Técnico revalida acesso efetivo ao Project em toda leitura/escrita. Membership de Workspace isolada não revela Project restrito; referências e assignees cross-project/cross-workspace são negados; payloads usam allowlist e concorrência usa versionamento otimista.
