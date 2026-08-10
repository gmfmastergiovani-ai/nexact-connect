# Relatório — NEX-CON-17

Melhoria: versões imutáveis e restauração auditável sobre o catálogo existente.

Arquitetura: arquivo lógico mantém identidade e ponteiro corrente; cada revisão referencia um `cloud_object` imutável. A restauração acrescenta histórico em vez de reescrever evidências.

Migração: `0011_messy_sentry.sql`, aditiva, cria `cloud_file_versions`; o bootstrap registra a versão inicial de arquivos existentes idempotentemente.

Riscos: retenção ilimitada aumenta custo; lifecycle e legal hold exigem decisão do DPO e infraestrutura corporativa.

Pendências: política de retenção/expurgo em CLD-003; sincronização e reconciliação seguem no NEX-CON-18.

Impacto: clientes podem sincronizar por versão lógica e detectar conflitos sem depender de chaves físicas.
