# ADR-0024 — ACL no recurso lógico e autorização central

Status: aceita e revalidada em 2026-08-10

## Contexto

Compartilhamento precisa sobreviver a novas versões, respeitar pastas, grupos e revogação imediata, sem expor chaves do provider ou materializar milhões de registros descendentes.

## Decisão

Grants referenciam arquivo lógico ou pasta, nunca objeto físico, versão ou chave do provider. O `CloudAuthorizationService` resolve owner, grants diretos, grupos dinâmicos, ancestrais herdáveis, expiração e capacidades.

Política formal: owner prevalece; para não-owner, `DENY` aplicável prevalece sobre qualquer `ALLOW`; depois um `ALLOW` aplicável concede; ausência nega. A resolução é por capacidade, portanto `READ` não concede `VIEW_HISTORY`, `CREATE_VERSION` ou `RESTORE`.

Herança é avaliada por CTE recursiva e `inherit`; não é copiada para descendentes. Memberships de grupo são consultadas no momento da decisão. Não há cache de autorização nesta versão. O Storage Provider permanece privado e sem ACL de negócio.

## Consequências

- novas versões preservam a política do arquivo lógico;
- entrada/saída de grupo, expiração e revogação produzem efeito na próxima requisição;
- deny direto permite exceções sobre uma árvore compartilhada;
- pesquisa, catálogo e sync usam a mesma política;
- o custo da árvore fica concentrado em consultas indexadas; listagens filtram overrides em lote;
- links públicos não podem ser construídos pela simples divulgação da URL física;
- principals futuros entram pelo contrato existente, mas só são habilitados com o domínio oficial.

## Alternativas rejeitadas

- ACL por objeto/versão: duplicaria política e quebraria continuidade entre versões;
- grants materializados em todos os descendentes: alto custo e risco de inconsistência;
- regras em cada handler ou frontend: semântica divergente e vulnerável a IDOR;
- ACL nativa do provider: acoplamento de infraestrutura e perda da política de negócio.
