# Relatório — NEX-CON-21

Data: 2026-08-11 · Estado: concluído tecnicamente

## Resultado

Membership multiusuário, papéis/capabilities, convites expiráveis, máquina de estados, moderação e reports foram implementados no módulo existente de Comunidades. Não foi criado sistema paralelo de identidade ou autorização.

## Evidências

- Modelo e migration D1 versionados; owner legado recebe membership por backfill idempotente.
- APIs versionadas com rate limits, DTO allowlist, correlação, auditoria e notificações mínimas.
- Testes funcionais A/B/C cobrem público, restrito, privado, retry, expiração, Owner, privilege escalation, mass assignment, IDOR, ban e reports.
- Listagem paginada usa consulta única com perfil e índices, sem N+1.
- QA visual cobre desktop/mobile, teclado, foco, modais, confirmações, estados vazios e erro.

## Riscos e pendências

- Transferência de Owner exige fluxo dedicado futuro com aceite e step-up.
- Appeals, retenção de moderação e catálogo institucional dependem de governança/DPO.
- Teste externo com comunidades de grande volume depende de ambiente representativo.
- Reports de conteúdo serão ativados quando o alvo existir no NEX-CON-22.
- `image-size` transitivo do tooling Vinext permanece em `SEC-015`, sem nova exposição de runtime.

## Próximo impacto

NEX-CON-22 pode usar Membership e `community.content.moderate` como fronteira única para canais, discussões e conteúdo, sem remodelar participantes.
