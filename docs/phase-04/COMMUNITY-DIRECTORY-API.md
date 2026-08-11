# API — Diretório e Taxonomia de Comunidades

Base autenticada: `/api/v1`.

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/community-directory` | Diretório paginado; filtros `q`, `category`, `language`, `visibility`, `membership`, `trust`, `sort`, `cursor`, `limit` |
| GET | `/community-directory/categories` | Árvore ativa e contagens autorizadas por categoria |
| GET | `/community-directory/sections` | Destaques administrativos, recentes e comunidades do usuário |
| GET | `/community-directory/autocomplete?q=` | Até oito sugestões, com debounce no cliente e proteção contra enumeração |
| GET | `/community-directory/related/:communityId` | Relações determinísticas por categoria/subcategoria/tags |
| POST | `/admin/community-categories` | Criação em contexto administrativo confiável |
| PATCH | `/admin/community-categories/:categoryId` | Renomear, mover, ordenar ou arquivar; impede self-parent, ciclo e profundidade superior a três |

## Política

Todas as consultas aplicam lifecycle, visibilidade, membership e ban antes de retornar itens ou contagens. `PRIVATE` aparece apenas para owner ou membership ativa; banimento oculta inclusive comunidades públicas. Slug nunca substitui autorização. Rate limits independentes protegem diretório, categorias, autocomplete, relacionadas e mutações administrativas.

## Ordenação

- `relevance`: texto + categoria + tags + participação + atividade limitada;
- `recent`: criação decrescente;
- `name`: ordenação determinística sem distinção de caixa;
- `activity`: projeção agregada, distinta de destaque oficial.

Cursores são opacos e limitados. A taxonomia inicial é evolutiva, não definitiva.

