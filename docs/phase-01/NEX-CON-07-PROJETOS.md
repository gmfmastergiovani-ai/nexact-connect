# NEX-CON-07 — Estrutura Base de Projetos

Status: concluído  
Data: 2026-08-02

## Resultado

O módulo de Projetos foi separado em domínio, aplicação, infraestrutura e API. Todo projeto nasce em um contexto de workspace pessoal mínimo, preservando a fronteira arquitetural sem antecipar a funcionalidade completa de Workspaces.

## Capacidades

- CRUD base: criar, consultar, listar, atualizar e arquivar.
- UUIDs, visibilidade, idioma, organização opcional, configurações e versão.
- Hierarquia preparada para projeto, subprojeto, módulo, disciplina e fase.
- Membership inicial do owner e estrutura para papéis futuros.
- Sete pastas lógicas padrão, sem armazenamento físico.
- Metadados extensíveis limitados e histórico de status.
- Paginação por cursor e auditoria de mudanças.

## API

- `POST /api/v1/projects`
- `GET /api/v1/projects?limit=20&cursor=...`
- `GET /api/v1/projects/{projectId}`
- `PATCH /api/v1/projects/{projectId}`
- `DELETE /api/v1/projects/{projectId}` — arquivamento lógico

Todas as rotas exigem sessão NEXACT ID e aplicam ownership no servidor.

```mermaid
flowchart LR
  Session["Sessão NEXACT ID"] --> API["Projects API"]
  API --> Service["Project Service"]
  Service --> Repo["Project Repository"]
  Repo --> WS["Workspace context"]
  Repo --> Project["Project + membership"]
  Repo --> Folders["Pastas lógicas"]
  Repo --> Audit["Histórico e auditoria"]
```

## Limites

Participantes além do proprietário, conteúdo físico, tarefas, comentários e compartilhamentos permanecem fora desta etapa. A tabela de memberships e as referências de ecossistema permitem evolução posterior.

## Validação

Lint, typecheck, build e testes aprovados. No preview, o fluxo autenticado criou um projeto, listou-o, atualizou seu nome e realizou arquivamento lógico, mantendo workspace UUID e auditoria.
