# ADR-0025 — Comunidade como domínio temático independente

Status: Aceita  
Data: 2026-08-11

## Contexto

Grupos reúnem participantes definidos para comunicação; Workspaces delimitam trabalho, projetos e processos. Comunidades reúnem pessoas a partir de um tema e evoluirão para conhecimento, discussões e networking. Reutilizar `Group` ou `Workspace` como agregado de Comunidade produziria permissões, lifecycle e modelos de descoberta ambíguos.

## Decisão

Criar `Communities` como módulo independente, com entidade, repositório, serviço, política, APIs, eventos e interface próprios. O módulo reutiliza identidade, rate limit, auditoria, outbox, Search e NEXACT Cloud por contratos compartilhados, sem duplicar seus motores.

O proprietário e o contexto são derivados da sessão. `slug` é identificador público amigável, nunca autoridade. `trust_status` e `platform_managed` são gravados apenas pelo servidor e não integram DTOs públicos. Comunidades novas são `private`, `active` e `normal` por padrão.

## Consequências

- `Community ≠ Group ≠ Workspace` permanece uma fronteira verificável.
- Consultas por UUID, slug, lista e pesquisa aplicam a mesma política de visibilidade.
- Memberships, moderação, canais e discussões podem evoluir sem deformar o agregado de Grupo.
- Categorias usam catálogo mínimo no Core; diretório/taxonomia avançados permanecem no NEX-CON-23.
- Imagens referenciam arquivos lógicos do NEXACT Cloud; nenhum storage paralelo é criado.

