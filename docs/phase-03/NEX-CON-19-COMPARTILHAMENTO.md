# NEX-CON-19 — Compartilhamento e Controle de Acesso

Estado: concluído

## Entrega

- concessões sobre o arquivo lógico, isoladas por espaço;
- destinatário usuário com permissões `view`, `download`, `edit` ou `manage`;
- expiração opcional, revogação imediata e trilha de auditoria;
- listagem de itens compartilhados e download com autorização reavaliada;
- ocultação por 404 para usuário sem acesso;
- estrutura preparada para grantees de grupo, projeto e organização;
- ação responsiva de compartilhamento por usuário NEXACT.

## Limites

Links anônimos externos não se aplicam ao ambiente privado autenticado atual. Antes de habilitá-los, são obrigatórios política DPO, token hash, expiração curta, rate limit e resposta a abuso, mantidos no backlog CLD-004/SEC-008.
