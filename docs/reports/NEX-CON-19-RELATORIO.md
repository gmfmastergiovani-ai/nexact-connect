# Relatório — NEX-CON-19

Melhoria: compartilhamento direto revogável e expirável entre identidades NEXACT.

Migração: `0013_overrated_pete_wisdom.sql`, aditiva, cria `cloud_shares` e índices de recurso/destinatário.

Decisões: ACL ligada ao recurso lógico; autorização em cada acesso; ausência deliberada de link anônimo na hospedagem privada.

Testes: concessão, descoberta pelo destinatário, download, isolamento de terceiro e revogação imediata.

Pendências: shares de grupos/projetos/organizações aguardam os respectivos domínios; link externo depende dos controles SEC-008.

Impacto: a consolidação pode revisar toda a superfície Cloud com matriz deny-by-default completa.
