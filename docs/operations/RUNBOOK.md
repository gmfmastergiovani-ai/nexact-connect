# Runbook operacional

## Sinais vitais

- `GET /api/v1/health`: processo, versão e ambiente;
- `POST /api/v1/cloud/integrity`: reconciliação autenticada D1–provider; estado `degraded` exige investigação antes de qualquer reparo;
- retries de mutações Cloud devem reutilizar `clientId` e `idempotencyKey`; conflitos 409 exigem recarregar a versão lógica;
- `GET /api/v1/ready`: configuração carregada;
- `x-correlation-id`: chave de busca em logs e auditoria;
- eventos `request.completed`, `request.failed` e `identity.token.rejected`.

## Incidente

1. registrar horário, ambiente, URL, status e correlation ID;
2. verificar disponibilidade da aplicação, D1 e JWKS do NEXACT ID;
3. conter: revogar sessões comprometidas, reduzir superfície ou reverter deployment;
4. recuperar usando último artefato aprovado e validar health/readiness;
5. abrir análise pós-incidente sem dados pessoais em logs.

Se D1 estiver indisponível, não habilitar fallback de memória: a aplicação deve falhar de modo observável para preservar consistência.

## Escalonamento

Severidade 1: autenticação indisponível, perda/integridade de dados ou exposição. Severidade 2: função principal degradada. Severidade 3: impacto localizado. Contatos e rota de plantão dependem da operação corporativa e estão no backlog obrigatório de produção.
