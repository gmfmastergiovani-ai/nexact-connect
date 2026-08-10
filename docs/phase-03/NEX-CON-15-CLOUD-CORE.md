# NEX-CON-15 — NEXACT Cloud Core e Armazenamento

Estado: concluído

## Entrega

- módulo Cloud com domínio, aplicação, repository D1 e provider R2;
- espaços multi-tenant preparados para usuário, organização, workspace e projeto;
- quota configurável com incremento atômico e compensação em falha;
- separação formal entre arquivo lógico e objeto físico;
- API autenticada de uso/quota;
- migração progressiva de registros existentes sem duplicação de bytes;
- Files do Connect delega o lifecycle físico ao Cloud e preserva autorização contextual, notificações e pesquisa.

## Limites

O upload continua limitado a 20 MiB de arquivo e envelope HTTP de 21 MiB. Multipart resumable, scan de malware, quota comercial e provider corporativo permanecem pendentes e explícitos.
