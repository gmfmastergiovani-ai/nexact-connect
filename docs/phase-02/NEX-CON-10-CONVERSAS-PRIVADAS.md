# NEX-CON-10 — Conversas Privadas

Status: concluído  
Data: 2026-08-02

## Entrega funcional

- descoberta de usuários espelhados do NEXACT ID;
- conversa direta única por par de participantes;
- envio, resposta, edição versionada e remoção lógica;
- lista ordenada, não lidas, leitura, presença e digitação;
- busca de conteúdo limitada pelas memberships;
- atualização sem recarga a cada segundo;
- interface responsiva integrada ao Application Shell.

## Modelo

As tabelas `conversations`, `conversation_participants`, `messages`, `message_revisions`, `message_receipts` e `typing_indicators` foram versionadas nas migrations 0003 e 0004. A exclusão de mensagem preserva tombstone e rastreabilidade.

## Segurança

Cada operação exige sessão ativa e membership na conversa. A criação só aceita usuário ativo diferente do ator. Busca cruza obrigatoriamente `conversation_participants`; edição e exclusão são exclusivas do autor.

## Atualização em tempo quase real

O corte inicial usa polling autenticado com intervalo de um segundo, decisão registrada no ADR-0014. O contrato permite substituir o transporte por WebSocket ou SSE quando a infraestrutura oficial for definida.

## Arquitetura

```mermaid
flowchart LR
  UI["Interface de conversas"] --> RT["Realtime adaptativo"]
  UI --> API["API /api/v1"]
  RT --> API
  API --> APP["ConversationService"]
  APP --> PORT["ConversationRepositoryPort"]
  PORT --> D1["D1ConversationRepository"]
  D1 --> DB[("D1 / migrations")]
  API --> ID["Sessão NEXACT ID"]
```

O módulo está separado em Domain, Application, Infrastructure, API e Realtime. O port impede que a regra de aplicação dependa do D1.

## Validação

Testes funcionais com duas identidades confirmaram visibilidade bilateral, contagem de não lidas, histórico paginado, persistência, resposta sem recarga manual, entrega, leitura, edição e busca por conteúdo, conversa e período. Lint, typecheck, build e cinco testes automatizados foram aprovados; a auditoria de dependências de produção encerrou sem vulnerabilidades conhecidas.
