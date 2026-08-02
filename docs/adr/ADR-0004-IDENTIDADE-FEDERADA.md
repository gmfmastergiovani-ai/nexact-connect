# ADR-0004 — NEXACT ID como autoridade de identidade

Status: aceita · Data: 2026-08-02

## Contexto e problema

Identidade duplicada fragmentaria contas, políticas e experiência no ecossistema.

## Alternativas

Autenticação própria; federação opcional; NEXACT ID obrigatório com perfil local mínimo.

## Decisão

NEXACT ID autentica identidades humanas e gerencia sessões/recuperação. O Connect referencia sujeito estável e é responsável por autorização no seu domínio.

## Consequências

Experiência e segurança unificadas; disponibilidade e contratos do ID tornam-se dependências críticas, mitigadas por adapters e degradação segura.

