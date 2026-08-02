# ADR-0001 — Monólito modular evolutivo

Status: aceita · Data: 2026-08-02

## Contexto e problema

O produto tem muitos domínios, mas inicia sem evidência de cargas ou necessidade de isolamento operacional que justifique microserviços.

## Alternativas

Microserviços desde o início; monólito sem fronteiras; monólito modular com workers e eventos.

## Decisão

Adotar monólito modular, ownership de dados por módulo, portas explícitas, outbox e testes de fronteira. Extrair serviços apenas por métricas de escala, isolamento, disponibilidade ou cadência.

## Consequências

Menor custo operacional e mudanças atômicas; exige disciplina contra acoplamento e pode demandar extração futura planejada.

