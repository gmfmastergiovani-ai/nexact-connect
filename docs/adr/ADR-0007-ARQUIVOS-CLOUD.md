# ADR-0007 — Binários no NEXACT Cloud

Status: aceita · Data: 2026-08-02

## Contexto e problema

Arquivos técnicos grandes exigem armazenamento, distribuição, versionamento e lifecycle especializados.

## Alternativas

Binários no banco; object storage exclusivo do Connect; NEXACT Cloud com metadados no Connect.

## Decisão

NEXACT Cloud guarda objetos e versões binárias. Connect guarda identidade lógica, contexto, referências, classificação e autorização, usando IDs opacos e URLs temporárias.

## Consequências

Reuso e escala; dependência crítica requer contrato, quarentena, reconciliação e disponibilidade conjunta.

