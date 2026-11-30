# Deep Link Specification — Connect ↔ NexactCAD

Versão do contrato: `1.0` · scheme: `nexactcad:` · tamanho máximo: 1.024 caracteres.

## Formatos aceitos

| Intenção | URI canônica |
| --- | --- |
| Project | `nexactcad://open-project/{projectId}` |
| arquivo atual | `nexactcad://open-file/{projectId}/{fileId}` |
| versão exata | `nexactcad://open-version/{projectId}/{fileId}/{versionId}` |
| item técnico | `nexactcad://open-technical-item/{projectId}/{technicalItemId}` |
| Review | `nexactcad://open-review/{projectId}/{reviewId}` |
| Decision | `nexactcad://open-decision/{projectId}/{decisionId}` |

Todos os segmentos são UUIDs. Não são permitidos query, fragment, credenciais, porta, percent-encoding, caracteres de controle, ações desconhecidas nem segmentos extras. O link contém somente intenção e identificadores opacos: nunca token, sessão, path local, URL assinada ou decisão de autorização.

## Resolução segura

1. O Desktop faz parsing estrito e envia somente `{ uri }` à API autenticada.
2. O servidor revalida sessão CAD, instalação, participação atual no Project, Workspace derivado e acesso Cloud.
3. Para Item, Review ou Decision, o servidor deriva o arquivo e a versão do domínio técnico oficial e recusa referências sem recurso CAD.
4. Arquivo e versão precisam pertencer ao mesmo Project/Workspace. A versão histórica é resolvida exatamente e retorna `HISTORICAL_READ_ONLY`.
5. O Desktop serializa links concorrentes, preserva documento local avançado e exige o fluxo de conflito quando remoto e local divergirem.

## Retorno CAD → Connect

Os builders oficiais geram apenas paths relativos do mesmo host:

- `/projects/{projectId}`;
- `/projects/{projectId}?technicalItem={id}#project-technical`;
- `/projects/{projectId}?technicalReview={id}#project-technical`;
- `/projects/{projectId}?technicalDecision={id}#project-technical`.

O host web continua autenticando e autorizando cada recurso. Não são aceitos destinos externos ou parâmetros de redirecionamento.

## Compatibilidade e fallback

O clique no Connect é explícito. A interface pode iniciar a URI e, após isso, oferecer instrução de instalação, mas não afirma detectar com certeza se o aplicativo abriu. Offline, somente recurso local previamente confiável pode ser aberto, marcado como não revalidado; contexto desconhecido falha fechado. Project arquivado e versão histórica abrem em modo somente leitura quando aplicável.

