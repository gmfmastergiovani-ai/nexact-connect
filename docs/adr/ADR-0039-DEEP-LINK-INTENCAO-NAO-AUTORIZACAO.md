# ADR-0039 — Deep link expressa intenção, não autorização

- Status: aceito
- Data: 2026-08-14
- Escopo: NEX-CON-39

## Contexto

Connect e NexactCAD precisam abrir Project, DNX, versão histórica e recursos técnicos sem transformar uma URI controlada pelo cliente em credencial ou grant de acesso.

## Decisão

Adotar o scheme mínimo `nexactcad:` com ações e UUIDs em paths fixos. O Desktop valida a forma; a API autenticada revalida participação atual, isolamento Workspace/Project, vínculo Cloud e referência técnica a cada abertura. Builders centralizados produzem URIs CAD e retornos relativos ao Connect. Versões históricas sempre abrem em cópia temporária somente leitura. Links concorrentes são serializados, e estado local avançado ou conflito nunca é sobrescrito implicitamente.

## Consequências

- copiar um link não transfere acesso;
- revogação e expiração prevalecem no momento da abertura;
- não há token, segredo, path local ou URL assinada no link;
- abertura offline é limitada a recurso local previamente confiável e sinalizado como não revalidado;
- o registro nativo e single-instance dependem do instalador Desktop e possuem gate externo;
- ações futuras exigem evolução explícita e compatível do parser e da capability `deepLinks`.

