# NEX-CON-00 — Documento Mestre do Projeto

Status: aprovado para orientar a Fase 00  
Versão: 1.0.0  
Data-base: 2026-08-02  
Proprietário: Governança do Produto NEXACT Connect

## Sumário

1. Apresentação
2. Missão
3. Visão de longo prazo
4. Valores
5. Posicionamento
6. Público-alvo
7. Problemas resolvidos
8. Diferenciais
9. Arquitetura conceitual
10. Estrutura funcional
11. Estratégia de evolução
12. Roadmap macro
13. Modelo de negócio
14. Integração com o ecossistema
15. Segurança
16. Escalabilidade
17. Princípios arquitetônicos
18. Critérios de qualidade
19. Critérios de aceitação
20. Visão de futuro

## 1. Apresentação do projeto

O NEXACT Connect é a camada colaborativa da Plataforma NEXACT. Seu propósito é unir pessoas, organizações, projetos, documentos, conversas e aplicações em um contexto profissional rastreável. Mensagens são uma capacidade do produto, não sua definição.

O projeto nasce da fragmentação do trabalho técnico entre mensageiros genéricos, e-mail, discos pessoais, ferramentas CAD e sistemas corporativos desconectados. Essa fragmentação dispersa decisões, enfraquece a governança documental e torna difícil reconstruir o contexto de um projeto.

O Connect cria um espaço comum no qual uma conversa pode estar ligada a um projeto, arquivo, revisão ou ação; a identidade é compartilhada pelo ecossistema; e os artefatos permanecem governados por organização, workspace e política.

## 2. Missão

Conectar profissionais, equipes e aplicações do ecossistema NEXACT em ambientes seguros e contextualizados, transformando comunicação e conteúdo técnico em colaboração rastreável e acionável.

## 3. Visão de longo prazo

Ser a experiência colaborativa central do ecossistema NEXACT, disponível globalmente em web, desktop e mobile, capaz de acompanhar todo o ciclo de vida de projetos técnicos e de integrar trabalho humano, automações e inteligência artificial com governança.

Horizontes:

- **Curto prazo:** fundação, identidade, conversas, arquivos e workspaces confiáveis.
- **Médio prazo:** contexto técnico, empresas, NexactCAD, comunidades e automações.
- **Longo prazo:** coautoria entre produtos, marketplace, colaboração multiempresa e IA contextual governada.

## 4. Valores

- Contexto antes de volume: cada interação deve ser encontrável e compreensível.
- Confiança por padrão: privacidade, segurança e transparência são requisitos de produto.
- Interoperabilidade: capacidades comuns pertencem ao ecossistema, não a silos.
- Simplicidade progressiva: uso imediato, recursos avançados quando necessários.
- Rastreabilidade proporcional: ações relevantes deixam evidência sem vigilância excessiva.
- Inclusão e alcance global: acessibilidade, localização e diversidade de dispositivos.
- Evolução responsável: decisões reversíveis quando possível e documentadas quando estruturais.

## 5. Posicionamento

O Connect se posiciona entre colaboração empresarial, gestão contextual de projetos e integração de aplicações técnicas. Diferencia-se de mensageiros ao tratar workspace, projeto, documento, revisão, identidade e auditoria como elementos nativos. Não pretende substituir ferramentas especializadas; funciona como tecido colaborativo que as conecta.

## 6. Público-alvo

| Segmento | Necessidade principal |
|---|---|
| Engenheiros, arquitetos, projetistas e técnicos | Contexto técnico, arquivos, revisões e decisões |
| Topógrafos e equipes de campo | Mobilidade, sincronização e evidências |
| Construtoras, escritórios e empresas privadas | Governança, equipes e colaboração externa |
| Universidades e estudantes | Comunidades, projetos e aprendizagem |
| Órgãos públicos | Rastreabilidade, retenção e segregação |
| Parceiros e prestadores | Participação controlada entre organizações |
| Administradores e segurança | Políticas, auditoria e resposta operacional |
| Desenvolvedores do ecossistema | APIs, eventos e extensibilidade |

## 7. Problemas que a plataforma resolve

- Comunicação espalhada e sem ligação ao trabalho que a originou.
- Arquivos duplicados, versões conflitantes e compartilhamento inseguro.
- Perda de histórico com mudanças de pessoas ou ferramentas.
- Dificuldade para colaborar entre empresas sem perder controle de acesso.
- Busca limitada por ausência de contexto técnico e metadados comuns.
- Retrabalho em revisões, aprovações e comunicação de alterações.
- Identidades, notificações e integrações duplicadas entre produtos.
- Falta de trilha confiável para decisões e eventos críticos.

## 8. Diferenciais competitivos

- Integração nativa com NEXACT ID, Cloud e NexactCAD.
- Workspaces multi-organização com autorização contextual.
- Conversas e documentos vinculáveis a projetos e artefatos técnicos.
- Versionamento e rastreabilidade como capacidades fundamentais.
- IA contextual com escopo, consentimento, auditoria e medição de consumo.
- Arquitetura API First e eventos para aplicações e parceiros.
- Serviços compartilhados para busca, notificações e observabilidade.

## 9. Arquitetura conceitual

```mermaid
flowchart LR
  People["Pessoas e equipes"] --> Connect["NEXACT Connect"]
  Connect --> ID["NEXACT ID"]
  Connect --> Cloud["NEXACT Cloud"]
  Connect <--> CAD["NexactCAD"]
  Connect <--> Partner["Partner Hub"]
  Connect <--> Market["Marketplace"]
  Connect <--> Apps["Aplicativos NEXACT"]
  Connect --> AI["Serviços de IA"]
  Connect --> API["APIs oficiais"]
```

O Connect mantém o domínio colaborativo; identidade, objetos binários e capacidades comuns são consumidos de serviços compartilhados por contratos versionados. Integrações não podem contornar autorização, auditoria ou classificação de dados.

## 10. Estrutura funcional

| Categoria | Macrocapacidades |
|---|---|
| Identidade e perfil | Perfil, preferências, sessões e dispositivos via NEXACT ID |
| Organização | Empresas, departamentos, equipes e administração |
| Colaboração | Workspaces, membros, papéis, convidados e presença futura |
| Projetos | Projetos, participantes, estados, contexto e histórico |
| Comunicação | Conversas privadas, grupos, canais, mensagens, reações e menções |
| Conteúdo | Arquivos, versões, referências, comentários, revisões e aprovações |
| Comunidades | Categorias, membros, moderação e descoberta |
| Descoberta | Busca, filtros, indexação e conhecimento contextual |
| Engajamento | Notificações, preferências, caixas de entrada e resumos |
| Inteligência | Assistência, síntese, organização, busca semântica e automações |
| Plataforma | APIs, webhooks, eventos, marketplace e integrações |
| Governança | Auditoria, retenção, privacidade, administração e analytics |

## 11. Estratégia de evolução

O produto evoluirá por capacidades verticais pequenas, começando por fundações compartilhadas. O MVP valida identidade, isolamento, comunicação e arquivos. A expansão adiciona comunidades, projetos e contexto técnico. Integrações profundas, marketplace, IA e coautoria entram somente após contratos, observabilidade e governança estarem maduros.

Cada incremento deve preservar compatibilidade, usar feature flags quando necessário, medir resultados e permitir rollback.

## 12. Roadmap macro

| Horizonte | Fases | Resultado |
|---|---|---|
| Estratégia | 00 | Base documental e decisões |
| Fundação/MVP | 01–03 | Plataforma base, comunicação e Cloud |
| Expansão | 04–06 | Comunidades, workspaces e contexto técnico |
| Ecossistema | 07–09 | NexactCAD, empresas e marketplace |
| Inteligência | 10 | IA governada e automações |
| Convergência | 11 | Workspace colaborativo entre produtos |

O detalhamento normativo está no NEX-CON-04.

## 13. Modelo de negócio

- **Gratuito:** perfil, colaboração essencial com limites transparentes e participação em workspaces.
- **Premium individual:** maior armazenamento/uso, produtividade avançada e IA opcional.
- **Corporativo:** administração, políticas, auditoria, retenção, integrações, suporte e controles avançados.
- **Marketplace:** comissão ou taxa sobre serviços e extensões, sem condicionar interoperabilidade básica.
- **Serviços adicionais:** armazenamento, processamento de IA, suporte, onboarding e serviços profissionais.

Preços, cotas e empacotamento exigem pesquisa e validação futura; não são definidos nesta fase. Direitos essenciais e exportação de dados não devem ser artificialmente bloqueados.

## 14. Integração com o ecossistema

| Serviço | Responsabilidade compartilhada | Limite do Connect |
|---|---|---|
| NEXACT ID | Identidade, autenticação, MFA, sessões | Perfil colaborativo e vínculos locais |
| NEXACT Cloud | Objetos, versões, distribuição e backup | Metadados, referências e permissões contextuais |
| NexactCAD | Artefatos, visualização e eventos técnicos | Conversas, revisões e contexto colaborativo |
| Partner Hub | Parceiros e capacidades comerciais | Participação e fluxos no workspace |
| Marketplace | Catálogo e ciclo comercial | Instalação, concessões e atividade colaborativa |
| IA | Modelos, gateway, segurança e medição | Contexto autorizado, experiência e histórico |
| Notificações/Busca | Entrega e indexação comuns | Preferências e documentos do domínio |

Contratos devem ser versionados, idempotentes, observáveis e tolerantes a indisponibilidade. Dados são minimizados e compartilhados por finalidade explícita.

## 15. Segurança

Aplicam-se Security by Design, Privacy by Design, Zero Trust, menor privilégio, defesa em profundidade e padrões seguros. Toda solicitação é autenticada quando necessário, autorizada no recurso e no contexto, limitada, observável e auditada proporcionalmente. Segredos ficam fora do código; dados usam criptografia em trânsito e repouso; exclusão e retenção seguem finalidade e obrigação legal.

## 16. Escalabilidade

A arquitetura separa domínios e contratos para permitir escala horizontal e extração seletiva de serviços. Operações síncronas atendem a experiência imediata; processamento pesado usa filas e eventos. Cache, CDN, particionamento, réplicas, armazenamento de objetos e implantação multi-região serão adotados por métricas, não prematuramente.

## 17. Princípios arquitetônicos

1. Monólito modular evolutivo como ponto de partida.
2. API First e contratos versionados.
3. Alta coesão dentro dos domínios e baixo acoplamento entre eles.
4. Dependências orientadas ao domínio, sem ciclos.
5. Eventos para propagação assíncrona; consistência forte somente onde necessária.
6. Serviços compartilhados antes de duplicação, sem acoplamento a detalhes internos.
7. Observabilidade e auditoria como requisitos funcionais.
8. Portabilidade e isolamento de fornecedores em adaptadores.
9. Internacionalização, acessibilidade e múltiplos clientes desde a fundação.
10. Evolução guiada por evidência, limites e SLOs.

## 18. Critérios de qualidade

- Contratos e decisões documentados e revisáveis.
- Testes proporcionais ao risco, incluindo segurança, acessibilidade e recuperação.
- Nenhum vazamento conhecido entre tenants ou elevação indevida de privilégio.
- Telemetria sem segredos ou conteúdo sensível indevido.
- Desempenho e disponibilidade definidos por SLOs antes da produção.
- Migrações compatíveis, reversíveis ou com plano formal de contingência.
- UX consistente nos clientes e localização preparada.
- Dependências inventariadas, atualizadas e avaliadas.

## 19. Critérios de aceitação

Uma capacidade está concluída quando: escopo e critérios foram atendidos; ameaças e privacidade foram avaliadas; código, contratos e migrações foram revisados; testes automatizados e validação funcional passaram; telemetria, runbook e documentação foram atualizados; acessibilidade e localização aplicáveis foram verificadas; rollout e rollback foram exercitados; e roadmap/backlog refletem o estado real.

## 20. Visão de futuro

O Connect deverá tornar invisível a fronteira entre conversar, consultar, revisar e agir. Um profissional poderá navegar do diálogo ao desenho, da decisão à versão aprovada e do projeto ao parceiro responsável, mantendo identidade, contexto e governança. A IA atuará como copiloto sob as mesmas permissões do usuário, nunca como canal paralelo de acesso.

## Premissas

- NEXACT ID e NEXACT Cloud terão contratos oficiais, ainda que sejam inicialmente simulados.
- O primeiro mercado regulatório é o Brasil, com preparação internacional.
- Web será a primeira superfície completa; mobile e desktop compartilharão contratos.
- Workspaces poderão conter membros de múltiplas organizações.
- Requisitos de residência de dados e certificações serão refinados antes da operação internacional.

## Riscos iniciais

| Risco | Impacto | Tratamento |
|---|---|---|
| Serviços NEXACT ainda sem contratos estáveis | Alto | Adaptadores, mocks contratuais e versionamento |
| Escopo amplo demais para o MVP | Alto | Gates por fase e métricas de saída |
| Permissões multi-organização complexas | Alto | Modelo deny-by-default e testes de matriz |
| Custos de arquivos, busca e IA | Alto | Cotas, lifecycle, medição e budgets |
| Fragmentação documental | Médio | Índice, ADRs, donos e revisão por fase |
| Requisitos internacionais desconhecidos | Médio | Classificação e arquitetura regionalizável |

## Dependências

- Definição e disponibilidade de NEXACT ID e Cloud.
- Propriedade e governança de APIs do ecossistema.
- Estratégia corporativa de nuvem, regiões e conformidade.
- Pesquisa com usuários e validação comercial.
- Capacidades de segurança, SRE, dados e suporte.

## Recomendações para os próximos documentos

- Fixar fronteiras modulares, fluxos e contratos no NEX-CON-01.
- Modelar tenant, autorização, histórico e integração explicitamente no NEX-CON-02.
- Criar matriz de riscos, identidade e resposta a incidentes no NEX-CON-03.
- Transformar riscos e decisões abertas em itens rastreáveis no NEX-CON-04.

## Changelog

- 1.0.0 — Documento inicial consolidado na Fase 00.
- 1.1.0 — Fase 05 consolidada: Workspace reafirmado como raiz; Project como unidade de trabalho; Team, Group, Community, Activity e Audit mantidos distintos; Work Intelligence permanece futuro.
- 1.2.0 — Fase 06 consolidada: Contexto Técnico, Items, Responses, Reviews/Cycles, Decisions e Central Técnica formam a cadeia profissional rastreável; Approval não é assinatura digital e Work Intelligence permanece futuro.
