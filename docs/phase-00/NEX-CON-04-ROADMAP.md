# NEX-CON-04 — Roadmap Oficial

Status: aprovado como plano executivo inicial  
Versão: 1.0.0  
Data-base: 2026-08-02  
Unidade de planejamento: fases por resultado; datas dependem de capacidade e discovery

## 1. Visão geral

O roadmap organiza o NEXACT Connect em doze fases, cada uma com resultado verificável e gate de saída. A sequência minimiza risco: fundação antes de comunicação; conteúdo governado antes de colaboração técnica; integrações e IA depois de contratos, autorização e observabilidade.

O roadmap não é calendário. Estimativas e datas só serão assumidas após decomposição, capacidade conhecida e validação das dependências. Entregas verticais pequenas podem atravessar componentes, mas não podem ignorar os gates arquitetônicos e de segurança.

## 2. Objetivos estratégicos

| Horizonte | Objetivos |
|---|---|
| Curto — fundação/MVP | Validar identidade, isolamento, experiência base, comunicação e arquivos confiáveis |
| Médio — colaboração contextual | Consolidar workspaces, projetos, comunidades, empresas e contexto técnico |
| Longo — ecossistema inteligente | Integrar NexactCAD/Partner Hub/Marketplace, IA governada e coautoria entre produtos |

Resultados norteadores: tempo menor para localizar decisões/artefatos; menos conflito de versão; colaboração externa segura; adoção entre produtos; confiança mensurada por disponibilidade, segurança e retenção saudável.

## 3. Roadmap oficial

### Fase 00 — Planejamento Estratégico

Resultado: visão, arquitetura, dados, segurança, roadmap, backlog e ADRs consistentes.  
Entregas: NEX-CON-00 a 04.  
Gate: documentação completa, revisão cruzada sem conflito conhecido e backlog inicial.  
Estado: **concluída documentalmente em 2026-08-02**, sujeita à aprovação formal do patrocinador.

### Fase 01 — Fundação da Plataforma

Resultado: base executável segura, observável e apta a receber capacidades.  
Inclui: monorepo, backend base, clientes/interface base, NEXACT ID por contrato, perfil, estrutura de módulos, persistência inicial, CI/CD, ambientes, telemetria, segurança e design system mínimos.  
Gate: autenticação e autorização-base testadas; isolamento de workspace demonstrado; deploy/rollback, backup/restore e SLO inicial exercitados; sem vulnerabilidade crítica aberta.

Estado em 2026-08-10: **concluída — NEX-CON-05 a 09 validados e gate técnico aprovado**.

### Fase 02 — Comunicação

Resultado: comunicação privada e em grupo confiável.  
Inclui: DMs, grupos/canais iniciais, mensagens, replies, reações, leitura, notificações, anexos controlados e pesquisa básica.  
Gate: entrega/idempotência/realtime testados sob carga; abuso e privacidade avaliados; acessibilidade; piloto interno.

Estado em 2026-08-10: **concluída tecnicamente com ressalvas externas — NEX-CON-10 a 14A validados; piloto, carga de escala, DPO, NEXACT ID e infraestrutura corporativa permanecem fora do repositório**.

### Fase 03 — NEXACT Cloud

Resultado: gestão governada de arquivos no serviço compartilhado.  
Inclui: upload, download, sincronização, versões, preview, backup/lifecycle e compartilhamento externo.  
Gate: contrato Cloud estável; scan/quarentena; reconciliação; restore; custo e quotas observáveis.

### Fase 04 — Comunidades

Resultado: comunidades descobríveis e moderáveis, incluindo CAD Connect.  
Inclui: criação, categorias, membros, moderação, denúncia e busca inteligente com escopo.  
Gate: políticas e ferramentas de moderação; proteção contra abuso; piloto controlado e métricas de saúde.

### Fase 05 — Projetos e Workspaces

Resultado: colaboração estruturada por workspace e projeto.  
Inclui: workspaces completos, projetos, equipes, papéis, permissões, convidados, histórico e administração básica.  
Gate: matriz RBAC/escopos validada; testes multi-organização; trilha administrativa; jornadas de onboarding aprovadas.

### Fase 06 — Contexto Técnico

Resultado: decisões e conteúdo ligados a artefatos e fluxos técnicos.  
Inclui: conversas vinculadas, comentários técnicos, revisões, aprovações e histórico técnico.  
Gate: estados e evidências inequívocos; versionamento; retenção e assinatura/aceite conforme necessidade descoberta.

### Fase 07 — Integração com NexactCAD

Resultado: colaboração fluida entre Connect e CAD.  
Inclui: projetos, arquivos DNX, comentários em desenhos, revisões e workspace.  
Gate: contrato bidirecional versionado; autorização consistente; compatibilidade de versões; degradação segura e telemetria ponta a ponta.

### Fase 08 — Empresas

Resultado: gestão corporativa e governança organizacional.  
Inclui: perfis, domínios, departamentos, cargos, equipes, administração, auditoria e políticas corporativas.  
Gate: lifecycle de membros; delegação; exportação/auditoria; segregação de funções e requisitos empresariais pilotos.

### Fase 09 — Marketplace

Resultado: descoberta e contratação governada de serviços/extensões.  
Inclui: catálogo, solicitações, contratações, instalação/concessões e Partner Hub.  
Gate: modelo comercial/legal; revisão de apps; scopes; revogação; webhooks; disputas e suporte.

### Fase 10 — Inteligência Artificial

Resultado: IA contextual, útil, mensurável e governada.  
Inclui: assistente, resumos, organização, busca inteligente e automações.  
Gate: avaliação de fornecedores/modelos, prompt injection, contexto autorizado, qualidade, custo, privacidade, transparência e kill switch.

### Fase 11 — Workspace Colaborativo

Resultado: colaboração integrada e coautoria entre produtos NEXACT.  
Inclui: compartilhamento inteligente, sincronização entre aplicações, infraestrutura de coautoria e evolução do workspace.  
Gate: modelo de conflitos, consistência, presença, recuperação, interoperabilidade e SLOs multi-produto validados.

## 4. Dependências

```mermaid
flowchart LR
  F00["00 Estratégia"] --> F01["01 Fundação"]
  F01 --> F02["02 Comunicação"]
  F01 --> F03["03 Cloud"]
  F01 --> F05["05 Projetos/Workspaces"]
  F02 --> F04["04 Comunidades"]
  F02 --> F06["06 Contexto Técnico"]
  F03 --> F06
  F05 --> F06
  F06 --> F07["07 NexactCAD"]
  F05 --> F08["08 Empresas"]
  F03 --> F09["09 Marketplace"]
  F08 --> F09
  F02 --> F10["10 IA"]
  F03 --> F10
  F05 --> F10
  F07 --> F11["11 Workspace Colaborativo"]
  F09 --> F11
  F10 --> F11
```

| Fase | Dependências duras | Dependências externas/gates |
|---|---|---|
| 01 | 00 | Contratos NEXACT ID; decisão de stack/nuvem |
| 02 | 01 | Realtime, notificações e política de abuso |
| 03 | 01 | Contrato e ambientes NEXACT Cloud |
| 04 | 02 | Política/moderação e discovery CAD Connect |
| 05 | 01 | Matriz RBAC e modelo multi-organização |
| 06 | 02, 03, 05 | Semântica de revisão/aprovação |
| 07 | 06 | Contratos e ciclos de versão do NexactCAD |
| 08 | 05 | Requisitos de clientes corporativos |
| 09 | 03, 08 | Partner Hub, jurídico, pagamentos/contratos futuros |
| 10 | 02, 03, 05 | Gateway IA, avaliação de privacidade e custo |
| 11 | 07, 09, 10 | Protocolos de coautoria e SLOs multi-produto |

Fases podem ter discovery antecipado, mas implementação dependente não atravessa gate sem exceção registrada em ADR e risco aceito.

## 5. Critérios oficiais de priorização

Cada item recebe pontuação comparável:

`Prioridade = (Valor do usuário 1–5 + Impacto ecossistema 1–5 + Redução de risco 1–5 + Urgência 1–5) × Confiança 0,5–1,0 ÷ Esforço 1–8`

Restrições: segurança/legal bloqueadora prevalece sobre score; dependência não pronta reduz prioridade executável; manutenção de serviço e incidentes podem interromper o plano. Reutilização e acessibilidade integram valor, não são bônus opcionais.

Classes:

- **P0:** incidente/bloqueio crítico; atendimento imediato.
- **P1:** necessário para gate/fase ou risco alto.
- **P2:** importante, planejável após P1.
- **P3:** oportunidade validável, sem compromisso.

## 6. Backlog oficial

O inventário inicial está em [`../BACKLOG.md`](../BACKLOG.md). Ele é a única lista normativa de trabalho futuro. Itens abrangem produto, integrações, infraestrutura, segurança, performance, IA, UX, documentação e débitos técnicos; nenhum item autoriza implementação fora da fase aprovada.

## 7. Critérios de entrada no backlog

Um item entra quando possui: problema/oportunidade e beneficiário; evidência ou hipótese explícita; resultado esperado; categoria e owner sugerido; dependências/riscos conhecidos; critérios de aceite iniciais; ausência de segredo/dado pessoal; e verificação de duplicidade. Ideias imaturas entram como discovery, não como feature prometida.

## 8. Repriorização

Revisão ocorre no planejamento da fase, após incidentes, mudança regulatória/contratual ou evidência material. Toda mudança de P1/P0 registra autor, motivo, data e impacto nos itens deslocados. Itens não revisados em dois ciclos retornam para triagem; itens obsoletos são arquivados, não apagados.

## 9. Critérios de conclusão

Definition of Done global:

- Critérios funcionais e não funcionais atendidos e demonstrados.
- Revisão de código/arquitetura e atualização de ADR quando aplicável.
- Testes unitários, integração, contrato, segurança, acessibilidade e E2E proporcionais ao risco.
- Migração, compatibilidade, rollout e rollback validados.
- Logs, métricas, traces, alertas, SLO e runbook atualizados.
- Documentação de usuário, API, operação e dados atualizada.
- Threat model/privacy review e evidências de conformidade quando aplicáveis.
- Telemetria de resultado e custo definida.
- Sem defeito/vulnerabilidade impeditiva; roadmap/backlog/release notes sincronizados.

## 10. Gestão de releases

| Canal | Objetivo | Audiência | Gate |
|---|---|---|---|
| Dev/preview | Feedback rápido e integração | Equipe | Checks automatizados e dados sintéticos |
| Alpha | Validar fluxos e arquitetura | Interno/design partners restritos | Segurança básica, telemetria, rollback |
| Beta fechado | Validar valor e escala controlada | Pilotos convidados | SLO, suporte, privacidade e incident response |
| Beta aberto | Ampliar diversidade e carga | Público elegível | Capacidade, abuso, docs e termos |
| RC | Congelamento de escopo e correções | Candidata à produção | Zero blocker, regressão e restore/rollback |
| Estável | Uso geral suportado | Clientes | Aprovação de release e monitoramento |
| LTS | Estabilidade prolongada quando necessária | Corporações | Política de suporte, patches e compatibilidade |

Versionamento semântico para APIs/pacotes; produto usa release train com changelog. Feature flags desacoplam deploy de release e têm owner/expiração. Rollout progressivo por coortes, região e tenant; rollback é obrigatório para mudanças de alto risco.

## 11. Estratégia de testes

- Pirâmide: unitários de domínio; integração com persistência; contratos com serviços; E2E de jornadas críticas.
- Segurança: SAST/SCA/secrets/IaC, testes de autorização negativa, DAST e pentest por gate.
- Resiliência: timeout, retry, duplicação, indisponibilidade, fila, restore, failover e chaos controlado.
- Performance: budgets, carga, pico, soak e grandes workspaces/conversas.
- UX: acessibilidade WCAG alvo a formalizar, localização, dispositivos e redes degradadas.
- Dados: migrations, integridade, retenção, exportação/exclusão e reconciliação.
- Pilotos: internos → design partners → beta, com critérios de entrada/saída e canal de suporte.
- Homologação é baseada em evidência automatizada e aceite do owner, não apenas execução manual.

## 12. Estratégia de documentação

- Docs-as-code no mesmo ciclo da mudança.
- Documento Mestre define intenção; arquitetura/dados/segurança definem constraints; ADR registra decisão; API/schema define contrato; runbook define operação.
- Cada documento tem owner, versão, data e changelog; links são relativos e validados em CI.
- Diagramas Mermaid permanecem junto do texto e são revisados na mesma PR.
- Revisão obrigatória ao fim de cada fase e trimestral durante operação.
- Documentação substituída é marcada como tal e aponta sucessora; não é apagada.

## 13. Gestão de riscos

O registro de riscos começa nas matrizes NEX-CON-00/01/02/03 e no backlog. Cada risco possui owner, probabilidade, impacto, mitigação, gatilho e estado. Top risks são revistos a cada gate; risco aceito tem autoridade e validade. Reservas de capacidade contemplam segurança, confiabilidade e dívida técnica.

Riscos de cronograma dominantes: dependência de ID/Cloud/CAD; escopo; autorização multi-organização; custo de realtime/arquivos/IA; exigências legais; capacidade da equipe; migrações e suporte operacional.

## 14. Indicadores

| Dimensão | Indicadores iniciais |
|---|---|
| Entrega | Gate/fases concluídas; lead time; throughput; previsibilidade; itens bloqueados |
| Qualidade | Change failure rate; defeitos escapados; cobertura por risco; regressões |
| Confiabilidade | SLO/SLI por jornada; disponibilidade; latência; backlog de filas; MTTR |
| Segurança | Vulnerabilidades por SLA; incidentes; tempo de revogação; cobertura de threat models |
| Produto | Ativação; colaboração semanal; tempo para encontrar artefato; retenção por coorte |
| Dados/Cloud | Crescimento; custo por workspace ativo; restore tests; divergências/reconciliação |
| IA futura | Qualidade avaliada; custo por tarefa; taxa de rejeição/safety; opt-out |
| Documentação | ADRs atualizados; docs stale; links quebrados; runbooks exercitados |

Métricas evitam ranking individual e não coletam conteúdo desnecessário. Baselines e metas serão definidas com dados reais.

## 15. Governança

- **Product Council:** visão, prioridade, resultado e aceite de fase.
- **Architecture/Security Review:** ADRs, threat models, exceções e riscos.
- **Data/Privacy:** catálogo, finalidade, retenção, RIPD e direitos.
- **Release owner:** evidências, go/no-go, rollout e comunicação.
- **Service owner:** SLO, custo, runbook e lifecycle.

Mudanças relevantes usam proposta → análise de impacto → ADR/RFC → aprovação → execução → verificação → atualização documental. Aprovação formal da Fase 00 e de cada gate deve ser registrada com data e responsáveis. Emergências permitem ação imediata segura, seguida de registro retrospectivo.

## 16. Recomendações para iniciar a Fase 01

1. Confirmar patrocinador, owners e capacidade; aprovar formalmente esta baseline.
2. Executar discovery técnico dos contratos NEXACT ID e Cloud.
3. Decidir stack e nuvem por ADRs com protótipos limitados.
4. Criar threat model de autenticação/workspace e matriz RBAC antes de endpoints.
5. Definir SLOs iniciais, RTO/RPO, ambientes e estratégia de entrega.
6. Implantar esqueleto do monorepo, CI seguro, documentação e observabilidade antes das features.
7. Entregar primeiro slice vertical: login → perfil mínimo → workspace privado → auditoria.
8. Manter comunicação, arquivos e IA fora do slice até seus gates correspondentes.

## Changelog

- 1.0.0 — Roadmap oficial inicial da Fase 00.
