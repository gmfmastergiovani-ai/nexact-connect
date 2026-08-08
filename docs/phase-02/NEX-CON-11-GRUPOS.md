# NEX-CON-11 — Grupos

Data: 2026-08-08  
Estado: concluído

## Resultado

O Connect passa a oferecer grupos profissionais privados com lifecycle, participantes, convites, papéis e histórico administrativo. O módulo reutiliza conversas, mensagens, recibos, sessão, rate limiting, auditoria e transporte adaptativo já existentes.

## Arquitetura

```mermaid
flowchart LR
  UI[Interface de grupos] --> API[API /api/v1/groups]
  API --> APP[GroupService]
  APP --> PORT[GroupRepositoryPort]
  PORT --> D1[Repositório D1]
  D1 --> GR[(Grupos e memberships)]
  D1 --> CONV[(Conversas e mensagens)]
  D1 --> AUD[(Histórico e auditoria)]
```

As fronteiras `domain`, `application`, `infrastructure`, `api` e `realtime` evitam acoplamento do domínio ao runtime. Cada grupo possui uma conversa contextual, mas a listagem de DMs continua restrita a `kind='direct'`.

## Capacidades entregues

- criação, consulta, atualização e exclusão lógica de grupos;
- proprietário, administrador, moderador, membro e convidado;
- convite com expiração, aceite, recusa e cancelamento;
- alteração de papel, remoção e saída voluntária;
- conversa de grupo sobre a infraestrutura segura de mensagens;
- interface responsiva para lista, conversa, participantes e administração;
- histórico administrativo e eventos de auditoria correlacionados.

## Segurança

Todas as consultas partem da membership ativa. Recursos inexistentes ou fora do contexto não são enumerados; leitura de mensagens exige participação na conversa. Operações administrativas exigem proprietário ou administrador e a alteração de papéis exige proprietário. O proprietário não pode ser removido sem uma futura transferência explícita.

## Dados

A migration `0006_little_speed.sql` acrescenta `groups`, `group_memberships`, `group_invitations` e `group_history`, com índices por participante, status, expiração e atividade. Exclusões preservam a trilha e arquivam a conversa associada.

## Validação

- lint, TypeScript, build e testes de renderização aprovados;
- QA de API com três identidades: criação, convite, aceite, papel, mensagem e leitura aprovados;
- usuário externo recebeu `404` no grupo e `403` nas mensagens;
- inspeção visual desktop e mobile sem overflow horizontal ou erro de console.

## Limites conhecidos

- transporte push continua dependente da infraestrutura oficial; polling adaptativo permanece o equivalente atual;
- transferência de propriedade e moderação avançada estão no backlog;
- políticas corporativas de retenção e abuso continuam dependências para beta.
- `image-size` 2.0.2, dependência de build do Vinext, possui advisories sem versão corrigida; o pipeline aceita apenas imagens locais confiáveis, audita produção com severidade baixa e mantém bloqueio para qualquer vulnerabilidade crítica de desenvolvimento (SEC-015).
