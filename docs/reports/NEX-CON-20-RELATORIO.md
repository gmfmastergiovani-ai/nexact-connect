# Relatório final — NEX-CON-20

Data: 2026-08-11 · Resultado: concluído tecnicamente

## Melhoria e verificação prática

O placeholder de Comunidades foi substituído pelo Core funcional. Em **Comunidades**, o usuário pode alternar entre suas comunidades e as acessíveis, criar um espaço privado/restrito/público, abrir sua página, editar dados básicos e arquivá-lo. Estados vazios, loading, erro, modal, foco e layout responsivo foram validados.

## Arquitetura e persistência

`Communities` é o décimo módulo do monólito modular, separado de Groups e Workspaces. Domain/Application não dependem de Infrastructure. O agregado usa D1, policy central, DTO allowlist, rate limit, auditoria/outbox e provider Search compartilhado. Avatar/banner são referências opcionais a arquivos lógicos do NEXACT Cloud; nenhum storage foi duplicado.

A migration `0020_sleepy_eternity.sql` cria `communities` e cinco índices orientados às consultas reais: slug único, owner/lifecycle, visibilidade/lifecycle, contexto e categoria.

## Visibilidade, anti-impersonação e privacidade

- novos registros são `private`, `active`, `normal` e não gerenciados pela plataforma;
- owner/contexto vêm da sessão, nunca do payload;
- campos `official`, `verified`, tenant, owner, lifecycle e plataforma são descartados pelo DTO público;
- nomes NEXACT, NexactCAD, CAD Connect, suporte/administração e variações normalizadas são rejeitados;
- UUID e slug aplicam a mesma query de audiência e retornam indisponibilidade uniforme;
- Search exclui comunidade privada antes do ranking.

O teste crítico A/B confirmou que B não acessa por UUID/slug, não lista e não pesquisa a comunidade privada de A. Após publicação explícita, B lê/pesquisa; após arquivamento, perde novamente a descoberta. Resultado: aprovado, sem P0.

## Testes e métricas

- lint, typecheck, build, fronteiras arquiteturais, links, security contracts, Cloud regression e audit executados;
- 13 testes automatizados passaram, incluindo 5 testes específicos do domínio Communities;
- QA API ponta a ponta revalidou identidade, projetos, DMs, grupos, arquivos, Cloud, ACL, notificações e Search;
- Communities: 15 requisições, p50 112 ms, p95/p99 146 ms, budget 1.500 ms;
- Search transversal: 18 requisições, p95 624 ms; consulta observada de 312 ms;
- health produtivo isolado: p95 1,3 ms em 40 amostras após 5 warm-ups.

Métricas são evidência comparativa local Vinext/D1/R2, não SLO produtivo.

## QA visual e acessibilidade

Desktop 1440×900 e mobile 390×844 aprovados sem overflow horizontal ou erro de console. A criação começa privada; labels e nomes acessíveis estão presentes; o foco inicial cai no nome; o modal fecha com `Escape`; tabs futuras são identificadas e desabilitadas; edição e arquivamento foram percorridos. Comunidades permanece disponível na navegação móvel.

## Vulnerabilidades e riscos

Dependências de runtime: zero vulnerabilidades. O audit completo ainda reporta dois advisories altos em `image-size`, dependência transitiva do tooling Vinext; correção disponível exige downgrade quebrável e o risco permanece documentado em `SEC-015`, sem processamento de imagens não confiáveis por esse tooling na entrega.

Não há P0/P1 interno conhecido. Permanecem externos: malware scanning, KMS, backup/PITR, retenção/DPO e observabilidade corporativa.

## Backlog e próximas etapas

`CMT-003` foi concluído. Diretório/categorias avançadas, ownership transfer, avatar/banner, carga externa, governança de nomes e verificação foram preservados no backlog. O próximo prompt é NEX-CON-21 — Participantes, Papéis e Moderação.
