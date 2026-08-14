# NEX-CON-14 — Pesquisa transversal e contextual

Data: 2026-08-10
Estado: concluído

## Resultado

O Connect passa a oferecer pesquisa global autenticada sobre pessoas, conversas, mensagens, grupos, projetos e arquivos. Cada categoria é consultada por um provider próprio que aplica autorização no acesso aos dados, antes da normalização e do ranqueamento.

## Arquitetura

```mermaid
flowchart LR
  U[Usuário autenticado] --> API[GET /api/v1/search]
  API --> R[Rate limit e validação]
  R --> S[SearchService]
  S --> P1[People provider]
  S --> P2[Conversation provider]
  S --> P3[Message provider]
  S --> P4[Group provider]
  S --> P5[Project provider]
  S --> P6[File provider]
  P1 & P2 & P3 & P4 & P5 & P6 --> N[Normalização e relevância]
  N --> UI[Resultados agrupados e paginados]
```

Os providers retornam o mesmo contrato e mantêm a regra de audiência junto à consulta. O agregador não recebe registros que o usuário não possa acessar.

## Contrato HTTP

`GET /api/v1/search?q={termo}&type={categoria|all}&from={data}&cursor={offset}&limit={1..30}`

- consulta normalizada em NFKC, entre 2 e 120 caracteres;
- categorias: `people`, `conversations`, `messages`, `groups`, `projects` e `files`;
- cursor opaco para o cliente, limitado a 270 nesta baseline;
- limite padrão 20 e máximo 30;
- rate limit autenticado de 90 consultas por minuto;
- resposta com `items`, `nextCursor` e contagem dos grupos retornados.

## Relevância e minimização

O ranqueamento privilegia correspondência exata, prefixo e correspondência parcial, usando recência como desempate. Os resultados expõem somente título, resumo mínimo, contexto, origem, data e link interno. E-mail não é pesquisado nem devolvido no provider de pessoas, reduzindo enumeração e exposição de identidade.

## Autorização por categoria

| Categoria | Regra mínima |
|---|---|
| Pessoas | usuário ativo, exceto o próprio perfil |
| Conversas | participação ativa do solicitante |
| Mensagens | participação ativa na conversa e mensagem não removida |
| Grupos | membership ativo |
| Projetos | propriedade ou membership do projeto |
| Arquivos | acesso vigente ao contexto privado, de grupo ou projeto |

## Experiência

- atalho `Ctrl/⌘ + K` para foco;
- debounce de 300 ms e cancelamento da requisição anterior;
- filtro por categoria, estados de carregamento, vazio e erro;
- painel responsivo com paginação incremental;
- navegação por links internos já sujeitos à autorização do destino.

## Evolução

Esta baseline consulta D1 diretamente. Índice dedicado, stemming, tolerância a erro, telemetria detalhada, cache e busca semântica permanecem no backlog e deverão preservar o mesmo contrato de provider e as mesmas garantias de autorização.
# Integração NEX-CON-34

O Search Service existente passa a expor providers distintos para `technical_contexts`, `technical_items`, `technical_reviews` e `technical_decisions`. Número, título, descrição, status, responsável, reviewer, decisor, recurso, versão e resultado são pesquisáveis somente após autorização por Project. Escopos global, Workspace e Project continuam aplicados pelo filtro contextual; não existe Technical Search paralelo.
