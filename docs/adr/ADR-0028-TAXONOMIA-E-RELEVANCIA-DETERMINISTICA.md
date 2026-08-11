# ADR-0028 — Taxonomia administrável e relevância determinística

Status: aceita · Data: 2026-08-11

## Contexto

Comunidades precisam ser descobertas sem listas hardcoded, sem um segundo motor de busca e sem revelar espaços privados por resultados, autocomplete ou contagens. Categorias devem evoluir independentemente do frontend e a atividade não pode ser confundida com curadoria oficial.

## Decisão

- A taxonomia oficial é persistida em `community_categories`, com `parent_id`, profundidade máxima três, estado, ordem, idioma, traduções e metadados.
- `community_category_assignments` mantém a categoria principal e permite categorias secundárias futuras. Tags oficiais usam catálogo e associação próprios.
- Somente `platform_admin_assignments` ativo pode criar, mover ou arquivar a taxonomia. Owners não controlam `featured`, `trust_status`, ranking ou posição oficial.
- O `CommunitySearchProvider` permanece no Search Service. O diretório é uma projeção especializada de exploração, mas aplica a mesma política de audiência antes de filtrar, contar ou ordenar.
- Relevância é explicável: nome exato/prefixo/trecho, categoria, tag, participação e atividade agregada limitada. IA, embeddings e perfilamento comportamental não participam do cálculo.
- Curadoria `featured` é administrativa e independente de `community_directory_stats`, que materializa contagens e atividade para evitar `COUNT(*)` por card.
- Analytics registra operação, categoria, quantidade, latência e instante; não persiste o termo pesquisado.

## Consequências

O catálogo pode mudar sem nova versão do frontend, resultados privados são eliminados antes do ranking e o usuário sempre conserva acesso ao diretório completo. Sinônimos, stemming, busca externa, localização e recomendações por IA permanecem evoluções posteriores.

