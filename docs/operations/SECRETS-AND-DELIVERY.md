# Segredos, ambientes e entrega

Ambientes são `development`, `homologation` e `production`. Segredos entram exclusivamente pelo cofre da plataforma de deploy; nunca por Git, bundle cliente ou logs. O mínimo inclui endpoints/identificadores oficiais do NEXACT ID e credenciais futuras de telemetria. Rotação deve suportar sobreposição curta de chaves e revogação auditada.

O pipeline bloqueia merge quando falham lint, tipagem, arquitetura, links documentais, auditoria de dependências, contratos de segurança, testes, build ou orçamento de artefato. Migrações são aditivas, versionadas e aplicadas antes da promoção. Homologação precede produção; rollback usa artefato imutável anterior e migração compatível para trás.

ESLint 10, TypeScript 7 e Vinext beta não são adotados até compatibilidade comprovada. A decisão evita trocar segurança operacional por atualização nominal.
