# NEX-CON-14A — Sprint de Consolidação

Data: 2026-08-10
Estado: concluído

## Escopo auditado

Baseline NEX-CON-00 a 14, com revisão de arquitetura, conversas, grupos, arquivos, notificações, pesquisa, identidade, autorização, segurança, LGPD, persistência, realtime, performance, dependências, observabilidade, operação, QA visual e documentação. Nenhuma funcionalidade da Fase 03 foi criada.

## Correções necessárias realizadas

| ID | Classe original | Correção |
|---|---|---|
| HARD-001 | P0 | Pesquisa legada passou a excluir participantes arquivados e conversas inativas |
| HARD-002 | P0 | Acesso/envio em conversa exige participação ativa e contexto ativo |
| HARD-003 | P0 | Providers de mensagens, conversas e arquivos excluem contextos inativos |
| HARD-004 | P1 | Autor removido não pode editar/excluir mensagem do grupo |
| HARD-005 | P1 | Reply e marcador de leitura são validados na mesma conversa |
| HARD-006 | P1 | Bootstrap D1 corrige bancos legados sem `conversations.status` |
| HARD-007 | P1 | Paginação de notificações preserva registros com timestamp idêntico |
| HARD-008 | P1 | Rate limits adicionados a diretório, busca legada, convites e criação de projeto |
| HARD-009 | P1 | Polling suspende em aba oculta e impede requisições concorrentes |
| HARD-010 | P1 | Inputs de dispositivo limitados; cookie malformado degrada para sessão ausente |
| HARD-011 | P1 | Issuer OIDC completo preserva paths de tenant |
| HARD-012 | P1 | Mutações cross-site são recusadas por `Origin` e Fetch Metadata |
| HARD-013 | P1 | APIs limitam payloads comuns a 64 KiB e uploads a 21 MiB no perímetro |
| HARD-014 | P1 | CSP, anti-framing, HSTS, políticas de permissão e `no-store` são aplicados centralmente |
| HARD-015 | P1 | Chave de desenvolvimento não pode contornar rate limit de login em produção |
| HARD-016 | P1 | Falhas inesperadas não expõem detalhes internos nos logs de homologação/produção |

## Arquitetura consolidada

- oito módulos sem ciclos, verificados automaticamente;
- domínio/aplicação sem dependência de infraestrutura ou transporte;
- storage físico continua atrás de `FileStoragePort` e preparado para NEXACT Cloud;
- fluxo Evento → Notificação → Provider permanece preservado;
- pesquisa mantém autorização dentro de cada provider, antes do ranking;
- transporte realtime continua substituível por WebSocket/SSE.

## Evidências

- suíte integrada atravessa usuário, DM, reply, grupo, convite, papéis, mensagem, notificação, arquivo, pesquisa, remoção de membership e exclusão do contexto;
- cenários negativos cobrem anônimo, outsider, moderador, ex-membro, autor removido, arquivo privado, notificação de outro destinatário, reply/leitura cruzados e contexto excluído;
- QA visual desktop/mobile cobre shell, conversas, grupos, arquivos, projetos, configurações, notificações e pesquisa;
- threat model e contrato NEXACT ID distinguem controles implementados de dependências externas.

## Decisão

A Fase 02 está tecnicamente apta a ser encerrada: **SIM**.

O projeto está tecnicamente apto a iniciar a Fase 03: **SIM, COM RESSALVAS**. O desenvolvimento pode avançar quando autorizado, mas beta/produção continuam condicionados às dependências externas registradas no relatório final e no backlog.
