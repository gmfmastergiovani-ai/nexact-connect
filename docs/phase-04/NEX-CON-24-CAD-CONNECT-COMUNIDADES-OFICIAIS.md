# NEX-CON-24 — CAD Connect e Comunidades Oficiais

Concluído tecnicamente em 2026-08-11.

## Entregas

- modelo exclusivo `normal | verified | official`;
- registros históricos de verificação/revogação e identidade institucional;
- APIs administrativas globais, rate limited e auditadas;
- proteção ampliada de nomes e slugs NEXACT/CAD Connect;
- provisionamento idempotente do CAD Connect com ownership de plataforma;
- seis canais iniciais: anúncios, geral, dúvidas, comandos, bugs e sugestões;
- anúncios graváveis apenas por moderação autorizada;
- tags CAD, NexactCAD, comandos, impressão e blocos;
- filtros, Search e badges acessíveis distintos para Oficial e Verificada;
- metadados preparatórios para versão, DNX, comando, módulo e issue, sem integração funcional.

## Limites

Relatos em `#bugs` não substituem suporte/issue tracking. Sugestões não constituem compromisso de roadmap. NEXACT ID permanece a autenticação única; não há licenciamento, telemetria CAD, Marketplace ou IA.

## Ownership

O principal técnico da plataforma não é usuário pessoal e não pode autenticar pela aplicação. Alterações institucionais exigem administração global. O bootstrap usa `INSERT ... ON CONFLICT DO NOTHING`, preservando alterações administrativas posteriores.
