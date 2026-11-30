# NEX-CON-39 — Experiência Integrada Connect ↔ NexactCAD

Status: concluído localmente no NEXACT Connect em 14/08/2026. Publicação não autorizada nesta execução.

## Entregas

- protocolo `nexactcad:` mínimo, versionável e sem segredos para Project, arquivo, versão, Item, Review e Decision;
- parser/builders centralizados, limites estritos e paths relativos CAD → Connect;
- resolução server-side com sessão, membership atual, isolamento Workspace/Project, Cloud ACL e versão exata;
- modo histórico somente leitura, Project arquivado restrito e erro seguro para recurso técnico sem DNX;
- importação de DNX Cloud já existente sem upload ou criação de versão duplicada;
- cliente com fila serial, preservação de `LOCAL_AHEAD`, conflito explícito, fallback de destino e offline somente para recurso confiável;
- ações explícitas “Abrir no NexactCAD” no Project, DNX e recursos técnicos elegíveis;
- documentação do protocol handler e single-instance para o instalador externo.

## Controles verificados

O parser rejeita URI malformada, action desconhecida, parameter pollution, percent-encoding, path traversal, credenciais, fragment, query, caracteres de controle e payload acima de 1.024 caracteres. O servidor não aceita ator ou contexto arbitrário e retorna recurso não encontrado sem enumerar tenants. Nenhum fluxo usa deep link como autorização, open redirect ou comando de shell.

Foram cobertos round-trip de builders, link sem segredo, Project/arquivo/versão, versão histórica exata, `LOCAL_AHEAD`, conflito sem overwrite, offline confiável/desconhecido e links rápidos em ordem. O quality gate integral ficou verde: lint sem warnings, typecheck, build, arquitetura, documentação, segurança, todos os gates funcionais, 50/50 testes globais e performance. Permanecem apenas os dois advisories transitivos de desenvolvimento de `image-size`/Vinext já aceitos, cuja correção automática exige downgrade incompatível.

O QA visual local em `/projects` passou em desktop `1440×900` e mobile `390×844`: conteúdo significativo, shell responsivo, sem overflow horizontal, sem overlay e sem erro de console. Os botões condicionais de abertura foram validados por contrato/componentes; a experiência nativa do protocol handler não pode ser simulada pelo navegador e permanece no gate Electron `INT-011`.

## Limites e pendências

Não foram antecipados Live View, Worklog, Performance, controle remoto, coautoria ou edição simultânea. O anexo recebido termina durante o item 116; a continuação permanece em `DOC-013`. Registro nativo, assinatura, single-instance e QA Electron real pertencem ao workspace NextCAD e permanecem em `INT-011`.
