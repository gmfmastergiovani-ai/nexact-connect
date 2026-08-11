# NEX-CON-23 — Descoberta, Categorias e Diretório

Concluído tecnicamente em 2026-08-11.

## Resultado

- taxonomia técnica persistente com categorias, subcategorias, integridade de árvore, profundidade máxima configurada em três e catálogo inicial evolutivo;
- categorias e tags oficiais administráveis, sem listas distribuídas no frontend;
- diretório paginado com pesquisa, autocomplete, categoria/subcategoria, idioma, visibilidade aplicável, participação, confiança e ordenação;
- seções de destaque administrativo, recentes e comunidades do usuário;
- relevância determinística e documentada, sem IA, embeddings ou perfilamento oculto;
- comunidades relacionadas por taxonomia e tags, sempre após autorização;
- projeção de membros/atividade atualizada por triggers para evitar contagens repetidas;
- analytics agregado sem armazenar termos pesquisados;
- UI responsiva e acessível para Explorar, categorias, filtros, cards, loading, vazio e erro.

## Privacidade

Uma comunidade privada não autorizada é removida antes de pesquisa, categoria, tag, autocomplete, contagens e relacionadas. UUID e slug retornam indisponibilidade uniforme. Usuário banido não descobre a comunidade mesmo quando sua visibilidade é pública. Qualquer regressão é P0.

## Escopo preservado

Não foram implementados IA, embeddings, feed social, Marketplace, reputação avançada, localização obrigatória ou CAD Connect. Comunidades oficiais são apenas exibidas/filtradas quando o status já existe; sua governança completa pertence ao NEX-CON-24.

