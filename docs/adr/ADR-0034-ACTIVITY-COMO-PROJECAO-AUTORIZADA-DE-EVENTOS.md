# ADR-0034 — Activity como projeção autorizada de eventos

Status: Aceita · 2026-08-13.

## Decisão

Activity Feed será uma projeção de leitura minimizada dos eventos de domínio existentes. Audit Log permanece separado. Não haverá endpoint genérico de escrita pelo cliente. Autorização de Workspace, Project e recurso é recalculada em cada leitura.

Recentes de navegação usam registro mínimo separado porque acesso a uma página não é evento operacional do trabalho. Work Intelligence usa contrato futuro independente e não é alimentado artificialmente nesta fase.

## Consequências

Evita duplicação e event injection, preserva revogação e reduz exposição. Consultas têm joins autorizadores e exigirão validação de carga/cardinalidade antes da produção em escala.
