# NEX-CON-01 — Arquitetura Geral da Plataforma

Status: aprovada como arquitetura de referência  
Versão: 1.0.0  
Data-base: 2026-08-02

## 1. Visão geral

O NEXACT Connect começa como um monólito modular implantável horizontalmente, acompanhado por workers assíncronos e adaptadores para serviços do ecossistema. Essa topologia reduz complexidade operacional inicial sem sacrificar fronteiras de domínio. Módulos não acessam tabelas de outros módulos diretamente; integram-se por contratos de aplicação e eventos. Extração para serviços independentes somente ocorrerá mediante métricas de escala, isolamento, disponibilidade ou cadência.

```mermaid
flowchart TB
  Clients["Web · Mobile · Desktop · Integrações"] --> Edge["Edge: CDN · WAF · Gateway"]
  Edge --> API["Connect API / BFF"]
  API --> Modules["Monólito modular de domínio"]
  Modules --> DB[("PostgreSQL")]
  Modules --> Cache[("Cache distribuído")]
  Modules --> Outbox[("Outbox")]
  Outbox --> Bus["Broker de eventos"]
  Bus --> Workers["Workers assíncronos"]
  Workers --> Shared["Busca · Notificações · IA · Analytics"]
  Modules --> ID["NEXACT ID"]
  Modules --> Cloud["NEXACT Cloud"]
  Modules <--> Ecosystem["NexactCAD · Partner Hub · Marketplace · Apps"]
```

## 2. Princípios arquitetônicos

- **Modularidade e domínio:** capacidades agrupadas por responsabilidade de negócio.
- **API First:** contrato documentado antes do consumidor; compatibilidade por versão.
- **Security/Privacy by Design:** autenticação, autorização, minimização e auditoria no desenho.
- **Cloud native sem lock-in desnecessário:** processos stateless e adaptadores de infraestrutura.
- **Event driven seletivo:** eventos para integração e trabalho assíncrono, não para ocultar acoplamento.
- **Escala horizontal:** nós substituíveis; estado durável fora do processo.
- **Alta coesão/baixo acoplamento:** cada módulo é dono de regras e dados.
- **Observabilidade por padrão:** correlação ponta a ponta, métricas e trilhas úteis.
- **Evolução incremental:** arquitetura distribuída apenas quando evidências justificarem.
- **Idempotência e resiliência:** retries limitados, backoff, circuit breaker e dead-letter.

## 3. Arquitetura em camadas

```mermaid
flowchart TB
  P["Apresentação: clientes e BFF"] --> A["Aplicação: casos de uso e autorização"]
  A --> D["Domínio: entidades, políticas e invariantes"]
  A --> Ports["Portas: repositórios, eventos e serviços"]
  I["Infraestrutura: adapters, filas, cache"] --> Ports
  X["Integrações: ID, Cloud e ecossistema"] --> Ports
  R["Persistência: bancos, índices e objetos"] --> I
```

| Camada | Responsabilidade | Não deve |
|---|---|---|
| Apresentação | Transporte, validação estrutural, composição da resposta | Conter regra de domínio |
| Aplicação | Orquestrar casos de uso, transações e checagem de política | Acoplar-se a SDK de fornecedor |
| Domínio | Invariantes, entidades, valores, políticas e eventos | Depender de frameworks externos |
| Portas | Contratos necessários ou oferecidos pelo domínio | Expor detalhes de persistência |
| Infraestrutura | Implementar cache, filas, telemetria e adapters | Definir política de negócio |
| Persistência | Durabilidade, índices, replicação e recuperação | Ser acessada entre módulos |
| Integrações | Anticorruption layer e tradução de contratos | Propagar modelos externos internamente |

A dependência aponta para dentro: apresentação e infraestrutura dependem de contratos de aplicação/domínio.

## 4. Módulos

```mermaid
flowchart LR
  Identity["Identidade/Profile"] --> Membership["Organizações e membros"]
  Membership --> Workspace["Workspaces"]
  Workspace --> Projects["Projetos"]
  Workspace --> Conversations["Conversas"]
  Workspace --> Files["Arquivos"]
  Workspace --> Communities["Comunidades"]
  Conversations --> Notifications["Notificações"]
  Files --> Search["Busca"]
  Conversations --> Search
  Projects --> AI["IA"]
  Audit["Auditoria"] -. observa .-> Workspace
  Admin["Administração"] -. governa .-> Membership
```

| Módulo | Responsabilidade e propriedade |
|---|---|
| Perfil/Identidade | Espelho mínimo do sujeito do NEXACT ID, perfil e preferências locais |
| Organizações | Empresas, departamentos, cargos, equipes e vínculos |
| Workspaces | Ciclo de vida, membros, papéis, políticas e limites |
| Projetos | Projetos, participantes, estados, vínculos e histórico técnico |
| Conversas | DMs, grupos, canais, mensagens, threads, reações e leitura |
| Comunidades | Identidade temática, visibilidade, lifecycle e ownership; categorias, membros e moderação evoluem dentro da mesma fronteira |
| Arquivos | Metadados, referências, versões e permissões contextuais; não binários |
| Notificações | Preferências, eventos notificáveis, entrega e histórico |
| Busca | Projeções indexáveis e consulta respeitando autorização |
| IA | Solicitações, contexto autorizado, consumo e resultados |
| Auditoria | Eventos de segurança e negócio imutáveis e consultáveis |
| Administração | Configuração global, suporte controlado e feature flags |

### Workspaces — decisão do NEX-CON-25

Workspace é a raiz da colaboração profissional e Project é uma unidade de trabalho dentro dessa fronteira. O contexto mínimo do NEX-CON-07 foi promovido sem troca de identidade. Membership ativa autoriza audiência; a preferência ativa apenas contextualiza navegação. Community continua temática e Group continua comunicação. O módulo possui Domain, Application, Infrastructure/Persistence, API, Authorization, Events e UI, reutilizando NEXACT ID, auditoria, rate limit e eventos compartilhados.

No NEX-CON-26, o módulo Project existente foi evoluído sem agregado paralelo. `ProjectPolicy` herda a audiência e as capacidades básicas do Workspace, mantendo espaço para overrides futuros; lifecycle, status history, metadata, Search e eventos permanecem server-side. Cloud Root é apenas referência lógica nesta etapa e nenhum storage ou motor de comunicação é duplicado.

No NEX-CON-27, a audiência de Project passou a ser resolvida por origem ativa: Workspace, participação direta ou Equipe. Projects `restricted` são deny-by-default; owner e papéis privilegiados permanecem protegidos. A resolução é aplicada também por Search e Files, e revogações lógicas são consultadas em cada requisição, sem cache autoritativo no cliente.

No NEX-CON-28, Project tornou-se contexto agregador de Cloud, conversa, Search e eventos. `project_resource_bindings` preserva o ownership de cada domínio; `ProjectIntegrationService` agrega projeções, mas Cloud, Conversation e Search revalidam o ator e a audiência. Não existem motores Project paralelos.

### Communities — decisão do NEX-CON-20

Comunidade é um agregado temático independente de Grupo e Workspace. O módulo possui camadas Domain, Application, Infrastructure/Persistence, API, Events e UI. Identidade, rate limit, auditoria, eventos, Search e NEXACT Cloud são reutilizados por contratos compartilhados. UUID é a identidade interna; slug é apenas rota amigável. Toda consulta aplica audience policy antes de retornar ou indexar dados.

## 5. Serviços compartilhados

```mermaid
flowchart LR
  Connect["Domínios Connect"] --> ID["NEXACT ID\nidentidade e sessão"]
  Connect --> Cloud["NEXACT Cloud\nobjetos e versões"]
  Connect --> Notify["Notificações\nentrega multicanal"]
  Connect --> Search["Busca\níndice compartilhado"]
  Connect --> AI["Gateway de IA\nmodelos e quotas"]
  Connect --> Obs["Observabilidade\nlogs, métricas, traces"]
  Connect --> Analytics["Analytics\neventos de produto"]
```

São exclusivos do Connect: políticas de workspace, conversas, comunidades, projetos, referências de arquivos, contexto técnico e experiência colaborativa. Serviços comuns não recebem autoridade implícita: o Connect envia somente contexto autorizado e mínimo.

## 6. Integração com o ecossistema

```mermaid
flowchart TB
  Connect["NEXACT Connect"]
  ID["NEXACT ID"] -->|"OIDC/OAuth 2.1 · eventos de conta"| Connect
  Connect -->|"objetos, versões, URLs temporárias"| Cloud["NEXACT Cloud"]
  Connect <-->|"artefatos DNX, comentários, revisões"| CAD["NexactCAD"]
  Connect <-->|"parceiros e solicitações"| Hub["Partner Hub"]
  Connect <-->|"apps, instalação e concessões"| Market["Marketplace"]
  Connect <-->|"APIs e webhooks versionados"| Apps["Apps NEXACT / terceiros"]
  Connect -->|"contexto autorizado e medição"| AI["Serviços de IA"]
```

Padrões: OIDC/OAuth para identidade; REST/JSON para comandos e consultas externos; eventos versionados para propagação; webhooks assinados para terceiros; IDs globais opacos; idempotency keys em comandos repetíveis; timeouts e degradação explícita.

## 7. Fluxos gerais

### Autenticação

```mermaid
sequenceDiagram
  participant C as Cliente
  participant ID as NEXACT ID
  participant E as Gateway
  participant A as Connect
  C->>ID: Autenticar (PKCE/MFA quando exigido)
  ID-->>C: Tokens de curta duração
  C->>E: Requisição + access token
  E->>E: Validar token, limite e contexto
  E->>A: Sujeito e claims mínimos
  A->>A: Autorizar recurso e ação
  A-->>C: Resultado + correlation_id
```

### Criação de workspace e convite

```mermaid
sequenceDiagram
  actor O as Proprietário
  participant W as Workspaces
  participant N as Notificações
  actor I as Convidado
  O->>W: Criar workspace
  W->>W: Criar política e papel owner
  O->>W: Convidar por identidade/endereço
  W->>N: WorkspaceInvitationCreated
  N-->>I: Entregar convite
  I->>W: Aceitar com identidade validada
  W->>W: Revalidar convite e adicionar membro
```

### Arquivo, mensagem e notificação

```mermaid
sequenceDiagram
  actor U as Usuário
  participant F as Arquivos
  participant C as NEXACT Cloud
  participant M as Conversas
  participant B as Eventos
  participant N as Notificações
  U->>F: Solicitar upload no contexto
  F->>F: Autorizar tipo, tamanho e destino
  F->>C: Criar upload temporário
  C-->>F: Evento objeto recebido/inspecionado
  F->>F: Disponibilizar versão segura
  U->>M: Enviar mensagem com referência
  M->>B: MessageCreated
  B->>N: Projetar destinatários/preferências
  N-->>U: Entrega nos canais permitidos
```

### Colaboração em projeto

O participante entra por vínculo válido ao workspace/projeto; consulta contexto segundo escopo; conversa ou referencia arquivo; eventos atualizam histórico, busca e notificações. Revisões e aprovações futuras serão estados explícitos, não inferidos de mensagens.

## 8. Arquitetura dos workspaces

```mermaid
flowchart TB
  OrgA["Organização A"] --> WA["Vínculos organizacionais"]
  OrgB["Organização B"] --> WA
  Users["Usuários externos"] --> Members["Membros do workspace"]
  WA --> Members
  WS["Workspace\npolíticas · cotas · região"] --> Members
  WS --> Projects["Projetos"]
  WS --> Channels["Canais e conversas"]
  WS --> Files["Referências de arquivos"]
  WS --> Teams["Equipes"]
  Projects --> Scoped["Permissões específicas"]
```

O workspace é fronteira de autorização e contexto, não necessariamente uma empresa. Pode reunir organizações e convidados. Recursos pertencem a exatamente um workspace quando colaborativos; DMs pessoais usam contexto próprio controlado. Papéis têm escopo e duração. Herança flui do workspace para recursos, mas negações, classificação e regras específicas podem restringir, nunca ampliar silenciosamente.

Papéis-base: owner, admin, manager, member, guest, viewer e service. Permissões são ações granulares; papéis customizados são evolução corporativa. Toda alteração privilegiada é auditada.

## 9. Modelo de comunicação

```mermaid
flowchart LR
  Client["Cliente"] -->|"HTTPS REST"| Gateway["Gateway/BFF"]
  Client <-->|"WebSocket/SSE"| Realtime["Gateway realtime"]
  Gateway --> App["Casos de uso"]
  App -->|"transação + outbox"| DB[("Banco")]
  DB --> Relay["Outbox relay"]
  Relay -->|"evento versionado"| Broker["Broker"]
  Broker --> Consumers["Busca · notificações · auditoria · integrações"]
  Consumers -->|"idempotente"| Projections[("Projeções")]
  App -->|"adapter síncrono"| Shared["Serviços compartilhados"]
```

- REST é padrão público inicial; comandos usam idempotency key onde duplicação é perigosa.
- WebSocket é canal principal de tempo real, com SSE/polling como degradação conforme cliente.
- Eventos carregam ID, tipo, versão, instante, produtor, correlation/causation ID e referências mínimas.
- Entrega é ao menos uma vez; consumidores deduplicam. Ordem só é garantida por agregado/partição quando exigida.
- Falhas vão para retry com backoff e depois dead-letter com alerta e replay controlado.
- Notificações são derivadas de eventos, preferências e políticas; não fazem parte da transação de origem.

## 10. Escalabilidade e resiliência

- Serviços stateless atrás de balanceamento; afinidade apenas para transporte realtime quando inevitável.
- CDN para recursos públicos/autorizados por URL curta; nunca tornar objeto privado público.
- Cache distribuído com chaves contendo tenant e política de invalidação documentada.
- PostgreSQL com pool, réplicas de leitura e particionamento por volume/tempo; sharding somente após evidência.
- Objetos no NEXACT Cloud, busca em índice derivado e filas para processamento pesado.
- Multi-região em células: região de origem por workspace, roteamento global e replicação compatível com residência.
- Bulkheads, timeouts e circuit breakers impedem cascatas. Features não críticas degradam separadamente.
- SLOs serão definidos por jornada; RTO/RPO por classe de dados antes do go-live.

## 11. Segurança arquitetural

NEXACT ID autentica; o Connect autoriza. O gateway aplica controles comuns, mas cada caso de uso verifica ação, recurso, workspace, vínculo, classificação e contexto. Credenciais de serviço são curtas e com audiência restrita. Dados e eventos carregam tenant. Arquivos usam upload direto temporário, inspeção e quarentena. Detalhes completos estão no NEX-CON-03.

## 12. Observabilidade

- Logs estruturados com timestamp, severity, service, environment, trace/correlation ID e códigos; sem tokens/conteúdo sensível.
- Métricas RED para serviços, USE para recursos e métricas de domínio/filas.
- Traces distribuídos com propagação W3C e amostragem baseada em risco.
- Auditoria separada de logs operacionais, imutável e com acesso restrito.
- Dashboards por jornada e tenant agregado; alertas acionáveis ligados a runbooks e SLOs.
- Analytics de produto minimizado, consentido quando aplicável e dissociado da auditoria.

## 13. Organização dos repositórios

Começar em monorepo para mudanças atômicas e contratos compartilhados:

```text
apps/
  web/  mobile/  desktop/  api/  workers/
packages/
  domain-*/  contracts/  design-system/  observability/  testing/
infra/
  environments/  modules/  policies/
docs/
  phase-00/  adr/  api/  runbooks/  reports/
tools/
```

Separação física futura não altera ownership lógico. Segredos e estado de infraestrutura ficam fora do Git.

## 14. Organização dos pacotes

- Pacotes de domínio exportam API pública mínima; imports internos são proibidos.
- `contracts` contém schemas interoperáveis, não entidades do ORM.
- Dependências permitidas: apps → aplicação → domínio; adapters → portas; nunca domínio → infraestrutura.
- Nomes de módulos seguem linguagem ubíqua em inglês no código e documentação pode permanecer em português.
- Linters de fronteira e grafo impedirão ciclos.
- Mudanças incompatíveis exigem nova versão e janela de depreciação.

## 15. ADRs iniciais

As decisões normativas estão em `docs/adr`: monólito modular, workspace como fronteira, persistência poliglota, NEXACT ID, RBAC evolutivo, outbox, arquivos no Cloud e regionalização. Alternativas e consequências constam em cada ADR.

## 16. Riscos arquitetônicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Monólito perder modularidade | Média | Alto | Testes de fronteira, ownership e revisão |
| Fan-out de mensagens/notificações | Alta | Alto | Filas, projeções, lotes e backpressure |
| Realtime custoso ou instável | Média | Alto | Gateway dedicado e degradação |
| Contratos do ecossistema mudarem | Alta | Alto | Anticorruption layers e testes contratuais |
| Consistência entre banco, busca e eventos | Média | Alto | Outbox, idempotência, reconciliação |
| Cache vazar dados entre tenants | Baixa | Crítico | Namespaces, policy-aware caching e testes |
| Multi-região ampliar complexidade | Média | Alto | Células e adoção por gate |

## 17. Premissas

- Serviços compartilhados exporão contratos autenticados e versionados.
- O tráfego inicial cabe em uma região e escala horizontal.
- Consistência eventual é aceitável para busca, notificações e analytics.
- Autorização e gravações primárias exigem consistência transacional local.
- Não há requisito de criptografia ponta a ponta nesta fase; sua adoção alteraria busca, moderação e recuperação.

## 18. Recomendações para NEX-CON-02

- Refletir ownership modular e `workspace_id` nas entidades colaborativas.
- Separar entidades transacionais, outbox, auditoria e projeções.
- Não armazenar binários no banco relacional.
- Definir índices e particionamento para mensagens, eventos e auditoria.
- Modelar versões, memberships temporárias e referências externas explicitamente.

## Changelog

- 1.8.0 — NEX-CON-23: o módulo Communities recebeu taxonomia administrável, projeção de diretório e métricas agregadas; Search continua transversal e autorizado antes do ranking. Curadoria oficial permanece separada da atividade e IA não participa da descoberta.
- 1.9.0 — NEX-CON-24: confiança institucional usa estado exclusivo `normal|verified|official`; operações globais são separadas dos DTOs comuns, auditadas e rate limited. Comunidades oficiais usam principal técnico de plataforma e provisionamento idempotente (ADR-0029).

- 1.0.0 — Arquitetura de referência inicial.
- 1.1.0 — NEX-CON-21: o módulo Communities passou a concentrar Membership, convites, capabilities e moderação por portas próprias, reutilizando NEXACT ID, Notification Service, eventos, auditoria, rate limiting e Search. A decisão está no ADR-0026; não foi criado serviço paralelo de identidade/autorização.
- 1.2.0 — NEX-CON-22: `CommunityChannel` referencia uma conversa técnica do motor de mensagens; discussões/respostas permanecem conhecimento persistente próprio. Cloud, Search, Notifications e Reports são estendidos por contexto, sem motores paralelos (ADR-0027).
- 1.3.0 — NEX-CON-29: Activity projeta `domain_events` com autorização atual; Audit Log permanece governança separada. A Central agrega serviços existentes com falha parcial, e Work Intelligence permanece contrato sem coleta (ADR-0034).
> Atualização Fase 05/NEX-CON-29A: `Workspace → Project → Membership/Team → Authorization → Connect + Cloud → Activity` foi auditado sem ciclos. Group contextual é adapter gerenciado pelo Project e não uma fronteira paralela de autorização.
> Atualização Fase 06/NEX-CON-30: `Technical Context` é módulo do Project e agrupa `Technical Item`; não substitui Conversation, Cloud, Search, Notification, Activity ou Audit. As integrações reutilizam serviços existentes por adapters autorizados.
# Evolução arquitetural — Central Técnica

Na Fase 06, a Central Técnica adota o padrão de read projection autorizada: Technical Context, Items, Reviews/Cycles e Decisions permanecem fontes da verdade; Search, Notifications, Activity, Audit e NEXACT Cloud são integrados por contratos existentes. A projeção é stateless, multi-tenant, paginada e degradável por seção secundária, conforme ADR-0039.

> Encerramento NEX-CON-34A: todas as projeções derivadas revalidam acesso atual, inclusive expiração de participação e status da Equipe. Nenhum cache de autorização ou domínio paralelo foi introduzido.

> Atualização NEX-CON-35: o NexactCAD Desktop integra-se como cliente autenticado externo à trust boundary. O boundary `/api/v1/cad` reutiliza NEXACT ID, Workspace, Project e Authorization; somente Project Context está habilitado, e o núcleo CAD local permanece disponível offline.
