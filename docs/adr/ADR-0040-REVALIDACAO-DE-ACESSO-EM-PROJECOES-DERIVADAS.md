# ADR-0040 — Revalidação de acesso em projeções derivadas

Status: Aceita
Data: 14/08/2026

## Contexto

Search, Activity, Notifications e Central Técnica projetam dados do domínio técnico. Uma autorização válida na criação do evento não garante que o destinatário continue autorizado no momento da leitura ou entrega. Participações podem expirar e Equipes podem ser desativadas.

## Decisão

Toda projeção derivada protegida revalida o acesso atual do usuário ao Project. Notificações técnicas direcionadas são entregues apenas ao alvo ainda autorizado; expiração de membership e status da Equipe participam da consulta. A Central Técnica resolve a versão lógica atual sem modificar a referência histórica registrada.

Não será criado cache de autorização na Fase 06. History e Audit preservam a atribuição histórica, mas não concedem acesso operacional.

## Consequências

- revogação e expiração têm efeito imediato nas novas leituras e entregas;
- destinatários revogados não recebem novas notificações técnicas;
- equipes inativas não mantêm acesso derivado;
- V12 permanece a referência histórica enquanto V13/V14 podem ser sinalizadas como versões posteriores;
- há custo de autorização por consulta, acompanhado por métricas de latência sem PII.
