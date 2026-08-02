# ADR-0008 — Regionalização por células e home region

Status: aceita · Data: 2026-08-02

## Contexto e problema

Expansão internacional pode impor latência e residência de dados sem justificar multi-master global imediato.

## Alternativas

Região única permanente; multi-master global; células regionais com região de origem do workspace.

## Decisão

Preparar roteamento por `home_region` do workspace e células isoláveis. Operação inicia na região aprovada e adiciona células por gate jurídico, operacional e de demanda.

## Consequências

Residência e blast radius controláveis; exige catálogo global mínimo, migração de tenant e contratos region-aware.
