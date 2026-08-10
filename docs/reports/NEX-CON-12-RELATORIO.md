# Relatório — NEX-CON-12

Data: 2026-08-10
Estado: concluído

## Documentos e artefatos

- módulo de arquivos nas fronteiras domain/application/infrastructure/API;
- APIs versionadas, interface responsiva, binding R2 `FILES` e migration 0007;
- documento técnico NEX-CON-12 e ADR-0017;
- roadmap, painel executivo e backlog sincronizados.

## Decisões

- separar arquivo lógico, vínculo contextual e objeto binário;
- autorizar cada listagem e download por membership ativa do contexto;
- usar R2 somente por `FileStoragePort`, preservando a fronteira futura com NEXACT Cloud;
- forçar download, sem preview inline, até existir pipeline corporativo de conteúdo.

## Riscos e pendências

- antivírus/quarentena corporativos: SEC-016;
- reconciliação D1–storage e objetos órfãos: CLD-005;
- versões, cotas, retenção e compartilhamento externo permanecem no roadmap NEXACT Cloud;
- nenhuma pendência P0 foi encontrada no escopo implementado.

## Impacto

O NEX-CON-13 pode emitir notificações de upload e compartilhamento a partir de eventos de domínio, sem acoplamento ao R2.
