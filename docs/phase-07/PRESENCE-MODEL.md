# Presence Model — NexactCAD

Presence é um sinal colaborativo efêmero; não é Activity, Worklog, jornada ou produtividade. A sessão só existe após autenticação NEXACT ID e seleção autorizada de Project.

## Estado e ciclo de vida

| Campo | Origem | Política |
| --- | --- | --- |
| ator, aplicação e instância | sessão CAD autenticada | nunca aceitos do cliente |
| Workspace e Project | Project Context revalidado | substituídos na troca de Project |
| File | binding DNX autorizado, opcional | nenhum path local é recebido |
| status | servidor | `ACTIVE_IN_PROJECT`; `OFFLINE` encerra exposição |
| tempos | relógio do servidor | heartbeat 30 s; TTL 90 s |

Logout, remoção de contexto, revogação da sessão/instância e troca de Project encerram a presença imediatamente quando a chamada chega. Falha abrupta é coberta pelo TTL. Consultas ignoram linhas expiradas e revalidam a participação atual de cada colaborador.

Múltiplas instâncias da mesma pessoa são agregadas por `userId`. A listagem não revela contagem ou existência de Project sem autorização. File Presence só é retornada quando a consulta usa um arquivo explicitamente autorizado no Project.

## Armazenamento

D1 é usado como fallback efêmero disponível nesta infraestrutura. `cad_presence_sessions` mantém uma linha por auth session, possui índices por Project/arquivo+expiração e cleanup oportunista. Não é histórico permanente. Uma infraestrutura de presença distribuída poderá substituir o adapter sem alterar os contratos da aplicação.

