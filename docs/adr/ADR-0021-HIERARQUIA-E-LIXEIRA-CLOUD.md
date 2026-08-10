# ADR-0021 — Hierarquia lógica, cópia e lixeira no NEXACT Cloud

Status: aceita · Revisão de conformidade: 2026-08-10.

## Contexto

O Cloud Core separa metadados D1 de bytes privados. A organização precisa suportar navegação, movimento, cópia e recuperação sem transformar caminhos visuais ou nomes fornecidos pelo usuário em chaves do provider.

## Decisão

Representar pastas por lista de adjacência (`parent_folder_id`) dentro do `cloud_space`. Usar CTEs recursivas tenant-scoped para breadcrumb, profundidade, descendência e prevenção de ciclos. Limitar a árvore a 12 níveis. Arquivos apontam opcionalmente para uma pasta e guardam metadados extensíveis em JSON sanitizado.

Mover ou renomear altera somente relações lógicas. A cópia dentro do mesmo espaço cria nova identidade lógica apontando para o mesmo `cloud_object`, sem duplicar bytes ou quota; a chave física autoritativa permanece no objeto. Transferências entre tenants exigirão fluxo próprio e não reutilizam essa operação.

Excluir muda o estado para `trashed`; pastas propagam a mudança à subárvore. Restaurar usa o parent original quando ativo e a raiz quando o parent deixou de existir ou continua na lixeira.

## Consequências

- hierarquia lógica não equivale ao caminho físico de armazenamento;
- nomes ativos de pasta são únicos por pai, enquanto arquivos preservam duplicidade histórica;
- `expectedVersion` protege renomeações, movimentos e mudanças de estado concorrentes;
- paginação e índices evitam varreduras não limitadas;
- expurgo, retenção, cópia física e ACL herdada permanecem decisões futuras.
