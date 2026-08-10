# ADR-0024 — ACL no arquivo lógico

Status: aceita

## Decisão

Compartilhamentos referenciam o arquivo lógico, nunca objeto, versão ou chave do provider. A concessão registra destinatário, permissão, validade, autor e revogação. Toda leitura reavalia a concessão e retorna 404 quando ausente.

## Consequências

Novas versões preservam ACL; revogação é imediata; detalhes físicos permanecem privados; novos tipos de destinatário podem ser adicionados atrás da mesma política.
