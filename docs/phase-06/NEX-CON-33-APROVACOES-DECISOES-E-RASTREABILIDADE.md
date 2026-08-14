# NEX-CON-33 — Aprovações, Decisões e Rastreabilidade

Status: implementado localmente; publicação pendente de autorização.

## Resultado

O NEXACT Connect registra decisões técnicas formais sobre uma Review concluída e a versão exata analisada. Os resultados são `APPROVED`, `APPROVED_WITH_COMMENTS` e `REJECTED`. Uma Decision não é Review e não constitui assinatura digital, certificado, carimbo do tempo ou validade jurídica artificial.

## Políticas

- `decidedBy` deriva exclusivamente da sessão e `decidedAt` do servidor.
- Apenas owner/administrator possuem capabilities de decisão no workflow simples. Reviewer, contributor, editor e project manager não se tornam Approver automaticamente.
- Self-approval é permitido somente a owner/administrator com capability explícita; o fato é persistido em metadata mínima, History e Audit.
- `APPROVED_WITH_COMMENTS` e `REJECTED` exigem rationale. `APPROVED` pode conter rationale opcional.
- Pendência com `is_blocking=1`, ainda válida, impede `APPROVED` e `APPROVED_WITH_COMMENTS`. Prioridade `critical` isolada não equivale a blocking.
- A decisão exige Review e Cycle concluídos. Manipulação direta `draft → approved` é recusada.
- Uma versão posterior nunca herda a decisão da anterior.

## Integridade

A emissão persiste atomicamente Decision, vínculo atual da Review, Technical History, Audit e Event/Notification intent. `DEC-###` usa contador por Technical Context. Retentativas idênticas retornam o resultado existente; payload divergente com a mesma chave recebe conflito. `expectedReviewVersion` e `expectedDecisionVersion` protegem concorrência.

Decisões são imutáveis. Correções criam uma nova Decision que referencia `supersedesDecisionId`. Somente a decisão vigente da mesma Review/Project/Workspace pode ser substituída, impedindo bifurcação, ciclo ou binding transversal. A reabertura preserva a decisão anterior e cria um novo Review Cycle.

## Integrações

- File Versioning: snapshot de file/version/revision/checksum/nome, sem copiar binário.
- Search: número, resultado, arquivo, versão, decisor e rationale sob autorização atual.
- Activity: apenas eventos de alto valor.
- Notifications: aprovação, ressalvas, rejeição, supersede e reabertura com deduplicação existente.
- Project Home: aguardando decisão, aprovadas, ressalvas, rejeitadas e versão posterior pendente.

## Fora do escopo

ICP-Brasil, certificado digital, TSA, assinatura criptográfica com alegação jurídica, integração funcional com NexactCAD, ranking de profissionais e a Central Técnica completa do NEX-CON-34.
