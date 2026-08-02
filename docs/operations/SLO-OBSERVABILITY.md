# SLO e observabilidade

Metas iniciais para homologação: disponibilidade mensal de 99,5%, p95 de leitura API abaixo de 500 ms e p95 de escrita abaixo de 800 ms, taxa de erro 5xx abaixo de 1%. RPO proposto de 24 h e RTO de 4 h até validação dos recursos de backup do provedor.

Logs são JSON, sem token/cookie/senha e com correlação. O contrato de instrumentação deve exportar posteriormente métricas e traces OpenTelemetry: latência por rota, status, falhas D1, rejeições NEXACT ID, rate limits e backlog de eventos. Não registrar corpo de mensagens, e-mail completo ou identificador de sessão como atributo.

Alertas obrigatórios antes de produção: erro 5xx > 2% por 5 minutos; indisponibilidade de health por 2 minutos; falha de login > 10% por 10 minutos; D1 acima do orçamento de latência; e anomalia de rate limit.
