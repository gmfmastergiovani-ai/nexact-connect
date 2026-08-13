# ADR-0035 — Contexto Técnico e numeração local

Estado: aceito em 13/08/2026.

## Contexto

Processos profissionais não podem existir apenas como mensagens, mas criar estrutura automática ou workflow genérico anteciparia requisitos ainda não definidos.

## Decisão

Adotar múltiplos Technical Contexts opcionais por Projeto, sem contexto padrão automático. Cada contexto possui sequência humana própria `TEC-###`, alocada transacionalmente; UUID é a identidade interna. Item mantém uma referência principal tipada e fotografia histórica. Conversa e Contexto Técnico permanecem domínios distintos.

## Consequências

Usuários escolhem quando formalizar trabalho; números são curtos dentro do contexto, não globais; integrações devem carregar UUID/contexto para desambiguação. Referências múltiplas e workflows especializados podem evoluir por tabelas próprias sem quebrar o Core.
