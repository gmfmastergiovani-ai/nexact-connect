# Relatório — NEX-CON-35

Data: 14/08/2026. Escopo: CAD Integration Core e identidade da aplicação. NEX-CON-36 não iniciado.

## Baseline e resultado

Pré-condições confirmadas antes das alterações: Fase 06/NEX-CON-34A aprovados, P0=0, P1 internas=0, versão privada 32 publicada, commit `3801fc3e0d5c68d93ad2a8addff3cb3360f890eb` e workspace Connect limpo.

O boundary CAD v1 foi implementado com NEXACT ID, sessão opaca, identidade fixa, instância aleatória mínima, capabilities conservadoras, Workspaces/Projects autorizados, Project Context e conectividade. Migration `0035`, schema/bootstrap, adapter/painel de referência, ADR-0041, Threat Model e documentação foram sincronizados.

## Decisões

- NexactCAD é cliente autenticado, mas permanece fora da trust boundary.
- `applicationVersion` diagnostica/negocia compatibilidade e jamais autoriza.
- `applicationInstanceId` é UUID aleatório, não fingerprint, credencial ou substituto da sessão.
- FK composta e checagem de ownership impedem instance/session spoofing entre usuários.
- somente `projectContext=true`; capabilities dos próximos prompts permanecem falsas.
- offline preserva trabalho/contexto local; reconnect revalida servidor, sessão e Project.
- HTTP é centralizado; GET pode repetir com backoff, mutações não repetem cegamente.

## Validação

`npm run check` verde: lint, typecheck, build Vinext, migration/SQLite, arquitetura, documentação, segurança, regressões Cloud/Communities/Workspaces/Projects/Fases 05–06, 30 testes e performance. Os oito testes CAD exercitam compatibilidade, version spoofing, capabilities, configuração, handshake, retry, offline/reconnect e expiração. O gate D1 prova constraint de aplicação fixa, instance IDOR e sessão/contexto cross-user.

Smoke HTTP local:

| Cenário | Resultado |
| --- | --- |
| handshake compatível | 201 |
| capabilities | `projectContext=true`, `cloudSync=false` |
| connectivity autenticada | 200 `CONNECTED` |
| Workspace/Project discovery | 200, somente acesso atual |
| Project IDOR aleatório | 404 |
| cliente antigo | 426 estruturado |
| mass assignment de `userId` | 400 |
| logout / instance revoke | próxima chamada 401 |

Regressão NexactCAD somente leitura: 3 arquivos/4 testes verdes, cobrindo core, DNX e fluxo integrado de identidade, desenho, edição, salvar/publicar. O repositório Desktop já estava amplamente sujo e não foi alterado por esta entrega.

## Riscos e pendências

- `INT-007` (P1 externa): incorporar adapter/painel no workspace oficial `NextCAD`, usar Credential Manager/DPAPI e executar QA visual/responsiva/acessível Electron.
- `DOC-008` e `DOC-009`: fontes anexadas truncadas; nenhum requisito técnico legível 1–96 foi omitido.
- percentis de handshake/discovery/connectivity no edge dependem do deploy; evidência local não substitui telemetria privada.
- dois advisories transitivos de desenvolvimento `image-size`/Vinext permanecem conhecidos; produção tem zero vulnerabilidades e o único fix sugerido exige downgrade incompatível.

## Publicação

Nenhum push ou deploy foi realizado. A publicação depende de autorização explícita. O commit local deve conter exclusivamente esta consolidação do NEX-CON-35.
