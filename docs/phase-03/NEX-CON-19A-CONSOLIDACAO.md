# NEX-CON-19A — Consolidação e Hardening da Fase 03

Estado: concluído e revalidado em 2026-08-10

## Escopo auditado

Cloud Core, objetos privados, quota, catálogo e árvore, versões, sync, change feed, integridade, ACL, pesquisa, notificações, anexos de conversas/grupos, persistência, segurança HTTP, privacidade, observabilidade, performance, interface, acessibilidade, migrations e documentação.

O inventário técnico compara a implementação real dos NEX-CON-15 a 19 sem antecipar Comunidades, Workspaces completos, CAD, Marketplace, IA ou coautoria.

## Correções do sprint

- falhas de put/get/head/delete do provider agora respondem `CLOUD_PROVIDER_UNAVAILABLE` 503 sem vazar chave física;
- rate limits por usuário cobrem upload, versão, download, ACL, mutações de metadados, sync e reconciliação;
- fluxo integrado A→pasta→upload→grant→versão por B→feed/histórico→revogação→V3 negada;
- replay de grant confirma um único ID, sem duplicação inesperada;
- testes cross-site, deny-by-default, grupo, herança, expiração, pesquisa e IDOR foram reexecutados;
- métricas de QA separam autorização e sync, com p50/p95/p99 e budgets;
- input de upload recebeu nome acessível; modal de ACL recebe foco inicial e fecha por `Escape`;
- documentação anterior, migrations e relatório foram atualizados até `0019`.

## Evidências

- árvore de 12 níveis, ciclo, parent inexistente/cross-tenant, move, cópia, lixeira e restauração;
- histórico imutável, restauração V1→nova revisão, autoria e optimistic concurrency;
- feed incremental, cursor tampered/cross-tenant, replay, checksum, conflito e reconciliação;
- grants de usuário/grupo, allow/deny, herança, expiração e revogação em download/versão/search/sync;
- anexos de DM/grupo e notificações sem regressão;
- controles Origin/Fetch Metadata, CSP/HSTS/anti-frame/nosniff/no-store e payload 64 KiB/21 MiB;
- QA desktop/mobile sem overflow horizontal ou erro de console.

## Limites e riscos residuais

Não existe malware scanning real, quarentena corporativa, link público, guest externo, KMS, backup/PITR, exportador OTel ou reparo automático de órfãos. A documentação não afirma esses controles como existentes. Timeouts/retries de infraestrutura seguem o runtime do provider; mutações não são repetidas silenciosamente pelo servidor e clientes usam idempotência/backoff.

O advisory `image-size` permanece transitivo ao tooling Vinext e não está na árvore produtiva. Não foi realizado downgrade quebrador para silenciá-lo.

## Gate

A Fase 03 está tecnicamente encerrada, sem falha P0/P1 interna conhecida. Recomendação para iniciar a Fase 04: **SIM, COM RESSALVAS EXTERNAS**, mediante autorização específica. Isso não equivale a aprovação de beta/produção enquanto os gates corporativos permanecerem abertos.
