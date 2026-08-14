# Decision Model

`TechnicalDecision` registra quem decidiu o quê, sobre qual versão, quando, com qual autoridade e com qual resultado.

A Central Técnica apresenta Decision e File Version do snapshot. Quando a versão atual do arquivo é posterior, exibe ambas e nunca transfere o resultado da versão analisada para a atual.

```text
Technical Context
  └─ Review
      └─ Review Cycle concluído
          └─ Decision vigente
              └─ Decision substituta (supersedes)
```

Campos essenciais: identidade interna, `DEC-###`, Review/Cycle, Project/Workspace derivados, snapshot do recurso e File Version, tipo, decisor, timestamp, rationale, status, predecessor, version token e metadata mínima.

Status técnico da Decision: `current` ou `superseded`. Resultado: `APPROVED`, `APPROVED_WITH_COMMENTS` ou `REJECTED`. Resultado e status são conceitos distintos.

Uma nova File Version permanece sem decisão até passar por Review e Decision próprias. Remoção lógica do arquivo não apaga a referência histórica; acesso ao binário continua submetido ao NEXACT Cloud.
