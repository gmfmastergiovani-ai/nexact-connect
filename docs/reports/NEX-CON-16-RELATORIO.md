# Relatório final — NEX-CON-16

Data: 2026-08-10 · Estado: concluído.

## Entrega

O NEX-CON-16 foi confrontado integralmente com a baseline real do Cloud Core. A implementação anterior já possuía pasta, subpasta, move básico, ciclo e lixeira, mas não comprovava profundidade, breadcrumb do backend, metadados/tags editáveis, filtros/ordenação/paginação, cópia, restauração órfã, concorrência das mutações e a matriz IDOR completa. Essas lacunas foram corrigidas sem reimplementar armazenamento, versões, sync ou ACL.

## Arquitetura e dados

- árvore: adjacency list tenant-scoped, CTE recursiva apenas para ancestralidade, descendência e ciclos;
- limite: 12 níveis, centralizado em `MAX_CLOUD_FOLDER_DEPTH`;
- novos campos de pasta: descrição, tipo e JSON de metadados;
- índices orientados às consultas por pasta, extensão, proprietário, estado e atualização;
- cópia lógica: novo arquivo lógico e versão inicial apontam para o mesmo `cloud_object`; quota permanece inalterada;
- chave física autoritativa: somente `cloud_objects.storage_key`; o campo legado do arquivo lógico recebe alias interno e nunca vira caminho de usuário.

## Segurança

Testes negativos confirmam 401 sem sessão e 404 uniforme para leitura, criação em parent, renomeação, movimento, cópia, lixeira e restauração cross-tenant. Nome malicioso é normalizado; metadados passam por allowlist; `expectedVersion` bloqueia lost update; origem e destino são validados no mesmo espaço.

## QA funcional e performance

A regressão API cobre NEX-CON-10 a NEX-CON-19 e passou. Na execução final desta entrega, a família de arquivos registrou p50/p95/p99 de 130/237/456 ms em 39 requisições, dentro do budget de 2.500 ms. A pesquisa transversal ficou em 162/210/210 ms. O QA visual validou desktop e viewport móvel de 390×844, incluindo modal de criação, feedback de sucesso, breadcrumb, grade/lista, lixeira, vazio e ausência de overflow horizontal.

Durante o QA visual foi identificado que `prompt()` não era suportado de modo confiável no runtime. Todos os prompts de criação, renomeação, tags, cópia e compartilhamento foram substituídos por formulário interno acessível.

## Riscos e pendências

Não há P0/P1 interno conhecido no NEX-CON-16. Permanecem externos ou futuros: antivírus/quarentena, retenção e expurgo LGPD, backup/PITR, KMS, observabilidade corporativa, cópia física cross-tenant e herança avançada de ACL.

## Impacto

A organização lógica agora suporta projetos, workspaces e NexactCAD futuros sem acoplar a árvore visual ao provider. NEX-CON-17/18/19 continuam compatíveis e foram preservados na regressão.
