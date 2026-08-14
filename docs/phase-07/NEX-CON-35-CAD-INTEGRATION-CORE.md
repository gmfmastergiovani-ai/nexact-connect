# NEX-CON-35 — CAD Integration Core e Identidade da Aplicação

## Resultado

O NEXACT Connect passa a expor uma fronteira `/api/v1/cad/*` para o NexactCAD Desktop sem criar identidade, autorização ou armazenamento paralelos. A baseline confirmada antes da implementação foi a versão privada 32 da Fase 06, commit `3801fc3e0d5c68d93ad2a8addff3cb3360f890eb`, com P0/P1 internas zeradas e Git limpo.

```text
NexactCAD Desktop (não confiável)
  → CAD Integration Client (timeout, retry seguro, estado)
  → NEXACT Connect API v1 (sessão opaca e schema)
  → NEXACT ID + Authorization Engine
  → Workspaces / Projects
```

## Entregas

- identidade fixa `nexactcad.desktop`, versão sem valor de autorização e UUID aleatório persistente por instalação;
- autenticação federada NEXACT ID e sessão opaca, expirável e revogável;
- registro idempotente e auditável da instância, sem fingerprint de hardware;
- negociação conservadora: somente `projectContext=true`; Cloud Sync, Technical Context, Reviews e Activity continuam `false`;
- descoberta de Workspaces/Projects autorizados e Project Context revalidado em cada operação;
- endpoint de conectividade autenticada separado do health;
- adapter único de cliente, timeout, backoff apenas para GET, estados formais e preservação de contexto local offline;
- painel de referência acessível com conta, seletores e status, pronto para incorporação no repositório desktop.

## Limites

Nenhum DNX, sync, publicação de versão, Technical Item no CAD, presença, Live View, Worklog ou Performance foi implementado. O repositório real do NexactCAD foi inspecionado em modo somente leitura; incorporar o adapter e o painel no produto desktop exige uma execução autorizada no workspace `NextCAD` e gate próprio. Isso não altera o boundary de servidor entregue neste prompt.

## Evidências

Os contratos automatizados cobrem identidade fixa, payload, capabilities, compatibilidade, sessão/revogação, vínculo de instância, isolamento de Project Context, retry, offline e reconnect. Latências locais são registradas como evidência sintética e não substituem medição no ambiente privado.

Referências: [API](CAD-INTEGRATION-API.md), [autenticação](AUTHENTICATION.md), [compatibilidade](CLIENT-COMPATIBILITY.md), [arquitetura](ARCHITECTURE.md), [painel](CONNECT-PANEL.md) e [Threat Model](../security/THREAT-MODEL-FASE-07.md).
