# Activity Model

## Conceitos

| Conceito | Finalidade | Fonte/retensão |
|---|---|---|
| Activity Feed | contexto operacional útil aos participantes | projeção minimizada de `domain_events`; política configurável futura |
| Audit Log | segurança, governança e responsabilização | `audit_events`; acesso administrativo separado |
| Work Intelligence | sessões, indicadores e resultados futuros | contrato apenas; revisão de privacidade antes de ativar |

## Activity Item projetado

`id`, `workspaceId`, `projectId?`, `actorId`, `actorName`, `eventType`, `category`, `resourceType`, `resourceId`, `timestamp`, `summary`, `source`, `visibility`, `href` e `data` mínima.

O ator vem da sessão/evento confiável. `workspaceId` e `projectId` são derivados das relações atuais. O cliente não envia eventos. Payload completo, corpo de mensagem, conteúdo de arquivo, IP, token, rate limiting e detalhes de segurança nunca entram na projeção.

Toda consulta exige membership atual do Workspace. Cada Project é reautorizado antes da projeção. Deep links passam pela autorização do recurso de destino. O histórico não concede conhecimento atual após revogação.

Cursor: `<occurredAt>|<eventId>`, ordenação decrescente estável por horário e ID, limite máximo de 50. Filtros: categoria, período, ator e tipo de recurso. Mensagens repetidas são agregadas na visualização; o evento original permanece preservado.

## Integração NEX-CON-34

Eventos técnicos de alto valor — pendência criada/resolvida, Review solicitada/concluída, changes requested, nova rodada, Decision emitida e reabertura — permanecem projeções do event store existente. Activity é resumo operacional; Technical History é processo detalhado; Audit Log é governança. Contagens da Central Técnica não são gravadas como Activity nem usadas como produtividade.
