# NEX-CON-17 — Versionamento e Histórico

Estado: concluído

## Entrega

- histórico imutável por arquivo lógico em `cloud_file_versions`;
- versão inicial automática para uploads Cloud, anexos Connect e registros legados;
- nova versão com objeto físico próprio, checksum, tamanho, autor, motivo e instante;
- controle otimista por `expectedVersion`, com conflito HTTP 409;
- restauração não destrutiva: a versão escolhida gera uma nova revisão corrente;
- APIs autenticadas para listar, criar e restaurar versões;
- histórico e ações de nova versão/restauração no catálogo responsivo.

## Garantias

Objetos referenciados pelo histórico não são sobrescritos. A identidade do arquivo, sua pasta e seus vínculos contextuais permanecem estáveis. Uma falha após armazenar um candidato executa compensação do objeto e da quota.

## Limites

Retenção, expurgo e legal hold dependem de política corporativa. Comparação avançada e preview por tipo permanecem evoluções futuras.
