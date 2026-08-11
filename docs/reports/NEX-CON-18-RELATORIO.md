# Relatório — NEX-CON-18

Data: 2026-08-10 · Estado: concluído

## Documentos e software

- protocolo formal, arquitetura, estados, erros e fluxos documentados;
- migration `0018_lame_havok.sql` com feed, cursores, estados, conflitos, índices e gatilhos;
- APIs de mudanças, estado, conteúdo, confirmação e conflito;
- checksum obrigatório, concorrência por revision ID e idempotência integrados ao NEX-CON-17;
- reconciliação ampliada para objetos ausentes, checksum/tamanho, metadados órfãos e sync travado;
- indicador de estado compreensível na interface Cloud;
- contratos estáticos e QA API ampliados.

## Decisões

Sequência do banco é a ordem oficial; cursor é opaco e stateful; conflito é entidade distinta de falha; nenhuma divergência é reparada automaticamente; rename/move não criam versão de conteúdo; retries não repetem conflito, autenticação, checksum, quota ou validação.

## Testes executados

Cobertura automatizada: conflito de dois clientes, replay idempotente, checksum falso, sequência/cursor, cursor adulterado, isolamento de cursor/arquivo/conflito/confirmação, versão preservada e reconciliação saudável.

Quality gate final aprovado: lint, TypeScript, fronteiras arquiteturais, 91 documentos/links, auditoria de dependências produtivas sem vulnerabilidades, contratos de segurança/Cloud, build, sete testes de render/HTTP e budget de performance. A regressão API completa também passou; o p95 observado ficou dentro dos budgets (Cloud/arquivos abaixo de 2,5 s e demais famílias abaixo de 1,5 s). QA visual aprovado em 1440×900 e 390×844, sem overflow horizontal nem erros de console.

## Riscos e pendências

- inventário físico reverso do bucket, reparo supervisionado e alertas externos dependem da plataforma;
- fila local offline, watcher nativo, multipart/resumable e worker de retry ficam no backlog;
- retenção/compactação do feed depende de SLO e volume real;
- CRDT/OT/coautoria, lock distribuído e merge binário permanecem fora de escopo;
- antivírus/quarentena, backup/PITR, KMS e observabilidade externa continuam condicionantes de beta/produção.

## Impacto

NexactCAD e aplicativos NEXACT podem adotar o mesmo protocolo por cliente e revisão sem acoplamento ao provider. NEX-CON-19/19A permanecem compatíveis. Nenhuma fase posterior foi iniciada.

## Validação do ambiente privado

- o adapter de identidade reconhece os headers autenticados projetados pelo ingresso privado do Sites e cria a sessão opaca do Connect;
- a integração NEXACT ID por JWT e o fallback estritamente local de desenvolvimento permanecem preservados;
- a tela Cloud publicada foi validada após autenticação, incluindo carregamento dos dados e estado visual de sincronização.
