# NEX-CON-20 — Core de Comunidades

Estado: concluído tecnicamente em 2026-08-11.

## Entrega

O módulo `Communities` implementa domínio, aplicação, persistência, API, eventos, autorização e interface para criar, listar, consultar, editar e arquivar Comunidades. O Application Shell agora oferece Minhas Comunidades, Comunidades Acessíveis, criação e página temática com Sobre e configurações do owner.

## Arquitetura

```text
UI /communities
  → API v1 + sessão + integridade + rate limit
    → CommunityService (validação, quota, anti-impersonação)
      → CommunityRepository (audiência e lifecycle no D1)
        → audit_events + domain_events
          → Search Provider autorizado / NEXACT Cloud por referência
```

Comunidade, Grupo e Workspace são agregados diferentes. O Core não cria memberships, canais, discussões ou moderação; apenas prepara suas fronteiras.

## Persistência

A migration `0020_sleepy_eternity.sql` cria `communities` com UUID interno, owner/contexto confiável, slug único, categoria mínima, idioma, visibilidade, lifecycle, trust status, referências opcionais a arquivos lógicos, regras, metadados, versão e timestamps. Índices cobrem owner/lifecycle, visibilidade/lifecycle, contexto e categoria.

## Segurança

- privado por padrão;
- policy central deny-by-default;
- owner/contexto derivados da sessão;
- DTO allowlist contra mass assignment;
- `official`, `verified` e controle de plataforma não são concedidos pelo cliente;
- nomes NEXACT/CAD Connect normalizados e reservados;
- conteúdo ativo perigoso rejeitado e renderização escapada;
- consulta por UUID/slug retorna indisponibilidade uniforme quando fora da audiência;
- criação limitada por flag, quota e rate limit;
- criação, alteração, visibilidade, arquivamento e negações relevantes são auditados.

## Eventos

`CommunityCreated`, `CommunityUpdated`, `CommunityVisibilityChanged` e `CommunityArchived` usam a outbox existente (`domain_events`) sem duplicar Notification Service.

## Escopo preservado

Memberships/moderação ficam no NEX-CON-21; canais/discussões no NEX-CON-22; diretório/taxonomia avançada no NEX-CON-23; CAD Connect e confiança oficial no NEX-CON-24.

## Evidência final

O [relatório NEX-CON-20](../reports/NEX-CON-20-RELATORIO.md) registra testes, métricas, QA visual, vulnerabilidades e pendências.
