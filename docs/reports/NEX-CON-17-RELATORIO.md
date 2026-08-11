# Relatório final — NEX-CON-17

Data: 2026-08-10 · Estado: concluído e revalidado.

## Melhoria e verificação prática

O histórico básico foi consolidado como um sistema de revisões técnicas, atômicas, paginadas e tenant-scoped. Na tela NEXACT Cloud, envie um arquivo, use **Nova versão**, informe comentário, abra **Histórico de versões**, baixe uma revisão antiga e use **Restaurar**. A restauração informa que criará uma nova versão e preservará a atual.

## Arquitetura

- identidade: `logical_files.id` permanece estável;
- revisão corrente: `current_version_id`, `current_revision_id` e `content_version_number`;
- histórico: `cloud_file_versions` imutável, com revision ID, parent, origem, comentário, autoria e metadados;
- bytes: `cloud_objects`, privados e validados por tamanho/checksum;
- organização lógica: nome, pasta e contexto não são versionados pelo conteúdo.

O revision ID é UUID independente do número amigável. O cliente envia `expectedRevision`; mismatch retorna 409 e registra conflito. Insert da versão e atualização dos ponteiros são condicionais e executados no mesmo batch D1.

Restaurar não reescreve histórico: V1/V2/V3 + restauração de V1 resulta em V4, cujo metadado aponta `restoredFromVersionId` para V1. O objeto histórico é reutilizado e a quota não cresce.

## Dados e migrations

Migration `0017_purple_chimera.sql`: campos correntes em `logical_files`; revision, parent, origem, comentário, estado e metadados em `cloud_file_versions`; backfill determinístico para registros existentes; índices únicos/de paginação.

## Segurança e testes

- concorrência: dois saves sobre R1; o primeiro cria R2 e o segundo recebe 409; R2 permanece atual;
- multi-tenant: outsider recebe 404 ao listar, detalhar, baixar, restaurar ou criar versão com IDs conhecidos;
- mass assignment: autoria e origem arbitrárias do multipart são ignoradas;
- integridade: objeto, tenant, tamanho e checksum validados no download/restauração;
- idempotência: retry não cria V3/V4 indevidamente;
- redundância: conteúdo igual ao atual retorna 409;
- paginação e download histórico aprovados;
- regressão transversal de identidade, conversas, grupos, arquivos, notificações, pesquisa, Cloud, pastas e lixeira aprovada.

Na execução final de integração, a família de arquivos registrou p50/p95/p99 de 153/339/456 ms em 50 requisições, dentro do budget de 2.500 ms. A pesquisa transversal ficou em 131/198/198 ms.

## Vulnerabilidades e pendências

Produção permanece sem vulnerabilidades conhecidas. Os advisories de `image-size` continuam restritos ao tooling Vinext e registrados em SEC-015. Retenção/expurgo, legal hold, backup/PITR, KMS, antivírus e observabilidade corporativa permanecem externos ou no backlog; nenhuma pendência P0/P1 interna foi identificada.

Commit, versão Sites e URL de deploy são registrados após o quality gate final.
