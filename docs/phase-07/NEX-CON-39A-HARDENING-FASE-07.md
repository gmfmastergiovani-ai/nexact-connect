# NEX-CON-39A — Hardening da Fase 07

Status: aprovado no escopo interno do NEXACT Connect em 14/08/2026; homologação end-to-end condicionada ao NextCAD real.

## Resultado executivo

| Indicador | Resultado |
| --- | --- |
| P0 internas abertas | 0 |
| P1 internas abertas | 0 |
| P1 externas | `INT-007` a `INT-011` — incorporação e QA NextCAD/Electron |
| baseline antes das correções | quality gate verde, 50/50 testes |
| gate dirigido após correções | 29/29 CAD e 5/5 cenários de perda-zero |
| gate integral final | verde: build aprovado, 55/55 testes e verificadores arquiteturais, documentais, de segurança e desempenho aprovados |
| publicação | não autorizada nesta execução |
| prompt recebido | truncado no início do item 120; registrado em `DOC-014` |

## Achados corrigidos

| ID | Severidade | Falha | Correção |
| --- | --- | --- | --- |
| CAD-SEC-001 | P1 | `401` do heartbeat podia ser sobrescrito por `OFFLINE`, mantendo estado semântico incorreto e contexto técnico já renderizado | invalidação central limpa token/cache remoto/contexto, interrompe heartbeat, fixa `AUTH_REQUIRED` e oculta superfícies protegidas sem apagar arquivo/rascunhos |
| CAD-DATA-001 | P1 | avanço de version-base não condicionava atomicamente conteúdo × idempotency key e Audit podia registrar sucesso sem recibo novo | `NOT EXISTS` protege fingerprint divergente; recibo e Audit ficaram condicionados à operação realmente criada |
| CAD-ABUSE-001 | P1 | leituras CAD sensíveis não possuíam limite próprio em todas as famílias | todas as 26 rotas CAD possuem limite explícito, incluindo capabilities, sessão, status/history, contexto e detalhes técnicos |
| CAD-VAL-001 | P1 | JSON técnico malformado e campos extras multipart não eram normalizados/rejeitados na borda | leitor JSON comum retorna 400; associação/publicação possuem allowlist de campos |
| CAD-HIST-001 | P1 | recurso histórico confiável aberto offline não impunha read-only pelo tipo da intenção | `open-version` offline é sempre somente leitura |

## Princípio de perda-zero

Os testes confirmam que revogação, `401`, falha de reconnect, download corrompido, conflito, `REMOTE_AHEAD`, deep link inválido e versão histórica não executam escrita local destrutiva. Intenção offline só é removida após publicação confirmada. Checksum ocorre antes de temporário/backup/replace. Falha na substituição remove apenas o temporário; o port Electron deve manter a troca atômica.

## Cobertura consolidada dos requisitos legíveis

- NEX-CON-35: sessão, expiração, revogação, instance spoofing, version spoofing, compatibility/capabilities, discovery e Project switch/revocation.
- NEX-CON-36: binding idempotente, privacidade de path, Save ≠ Sync ≠ Publish, checksums, version-base, estados de divergência, offline/reconnect, Project archived/revogado, download atômico, corrupção, traversal e histórico.
- NEX-CON-37: contexto técnico por arquivo/versão, autoria, idempotência/concurrency, menções/anexos autorizados, cache identity-scoped, revogação, offline stale/drafts, Review V12/current V13, resposta com nova versão e Decision sem herança.
- NEX-CON-38: TTL/heartbeat, abrupt close, switch/revogação, count privacy, allowlist, spoofing, idempotência, não duplicação, ausência de ruído/input telemetry e falha não bloqueante.
- NEX-CON-39: allowlist de URI, ausência de comando/script, parsing adversarial, recursos atuais/históricos exatos, local ahead, conflict, offline, stale/revoked, identidades independentes, retorno relativo, rapid links e condicionantes de installer/single-instance.
- transversal: multi-tenancy, BOLA, mass assignment, confused deputy, request integrity, rate limits, redaction, dependências e condicionantes de infraestrutura.

## Performance

Metodologia local: Node SQLite em memória com queries compatíveis com D1 e WebCrypto; 20 warmups + 300 amostras por lookup. Não inclui rede, Workers ou latência R2 e não é apresentada como benchmark produtivo.

| Operação representativa | p50 ms | p95 ms | p99 ms |
| --- | ---: | ---: | ---: |
| sessão/handshake lookup | 0,0027 | 0,0049 | 0,0300 |
| Project Context | 0,0025 | 0,0038 | 0,0175 |
| binding/sync lookup | 0,0022 | 0,0035 | 0,0162 |
| Technical Context lookup | 0,0014 | 0,0028 | 0,0235 |
| Presence lookup | 0,0015 | 0,0027 | 0,0035 |
| checksum DNX 16 MiB | 21,3550 | 22,3400 | 22,3400 |

Upload, download e publish produtivos continuam dependentes de R2/rede. O cliente mantém chamadas não críticas assíncronas; Presence/Activity não bloqueiam desenho/save. O limite Cloud atual é 20 MiB, e o teste representativo utilizou 16 MiB.

## Segurança e dependências

Produção permanece com 0 vulnerabilidades conhecidas pelo audit. Tooling/dev mantém os dois advisories transitivos conhecidos de `image-size` via Vinext; a correção automática exige downgrade incompatível e não foi aplicada. Nenhum token, segredo, signed URL, path local ou conteúdo DNX é registrado pelos módulos CAD.

## Decisão de encerramento

O código e a documentação da Fase 07 no repositório Connect estão aptos a encerramento e publicação privada após autorização. Não é correto declarar a integração end-to-end homologada até `INT-007`–`INT-011` serem executados no workspace NextCAD: cofre do SO, adapter, painel, protocol handler, single-instance, install/update/uninstall e QA Electron permanecem externos.
