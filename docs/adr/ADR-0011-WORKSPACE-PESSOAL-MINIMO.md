# ADR-0011 — Contexto mínimo de workspace para Projetos

Status: aceita · Data: 2026-08-02

## Contexto

Projetos são necessários na Fase 01, mas a experiência completa de Workspaces pertence a fase posterior. A arquitetura da Fase 00 proíbe recurso colaborativo sem fronteira de workspace.

## Alternativas

Projeto sem workspace; `workspace_id` nulo; módulo completo de workspaces antecipado; contexto pessoal mínimo criado automaticamente.

## Decisão

Criar um `workspace_context` pessoal mínimo por usuário e vincular todos os projetos. Não expor gestão de workspace nesta fase. A futura migração promove o mesmo contexto, sem alterar identidade dos projetos.

## Consequências

Isolamento e modelo oficial são preservados; funcionalidades corporativas e multi-organização continuam bloqueadas até o módulo completo.
