# NEX-CON-19 — Compartilhamento e Controle de Acesso

Estado: concluído e revalidado em 2026-08-10

## Resultado

O NEXACT Cloud usa um único `CloudAuthorizationService` para arquivos, pastas, versões, downloads, restauração, sincronização, pesquisa e administração de grants. A política é `deny by default`, reavaliada a cada requisição e independente do Storage Provider.

O compartilhamento não duplica objetos nem transfere ownership ou quota. Arquivos continuam no espaço do proprietário e downloads permanecem mediados pela aplicação, sem URL pública permanente ou assinada emitida ao cliente.

## Modelo de autorização

| Papel | Read | Download | Upload | Version | Update/Move/Rename | Delete/Restore | Share/Manage |
|---|---:|---:|---:|---:|---:|---:|---:|
| Viewer | ✓ | ✓ | — | — | — | — | — |
| Contributor | ✓ | ✓ | ✓ | ✓ | — | — | — |
| Editor | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| Manager | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

Papéis são atalhos para capacidades explícitas. `READ` não implica histórico, criação de versão ou restauração.

Precedência determinística:

1. recurso inexistente ou excluído → `NOT_FOUND`;
2. owner lógico → acesso total;
3. qualquer `DENY` aplicável à capacidade → nega;
4. ao menos um `ALLOW` aplicável → permite;
5. ausência de regra → nega.

Grants diretos e herdados, individuais e de grupo, são avaliados em conjunto. A herança de pasta é calculada por CTE recursiva e não materializa grants em cada descendente. A associação ao grupo é consultada dinamicamente; entrada concede e saída remove o acesso derivado. Expiração e revogação deixam de valer imediatamente, sem job de limpeza.

## Grants e principals

Cada grant mantém UUID, espaço, recurso, principal, papel, efeito, herança, autor, datas, expiração, status e revogador. Usuário e grupo estão ativos. Organização, projeto e workspace possuem contrato reservado e retornam `422 PRINCIPAL_NOT_SUPPORTED` até seus domínios oficiais, evitando uma identidade paralela.

`ownerUserId`, `cloudSpaceId`, autor, status e origem nunca são aceitos do payload. O recurso e o ator são derivados no servidor. Tentativas sobre identificadores alheios recebem `404` indistinguível.

## Superfície funcional

- ação “Compartilhar / Gerenciar acesso” para arquivo ou pasta;
- usuário ou grupo, papel, `ALLOW`/`DENY`, expiração e herança;
- alteração e revogação de grants;
- proprietário, origem, concessor, validade e status visíveis ao gestor;
- visões lógicas “Compartilhados comigo” e “Compartilhados por mim”;
- indicador visual sem cópia física;
- notificações `AccessGranted`, `AccessChanged` e `AccessRevoked`;
- eventos no change feed para invalidar clientes de sync;
- pesquisa autorizada antes do ranking, removendo itens expirados/revogados;
- filtragem em lote de filhos com override direto, sem N+1 por item.

## Segurança e consistência

- autorização por capacidade em toda operação Cloud protegida;
- download, histórico, criação/restauração de versão e sync verificados separadamente;
- revogação impede imediatamente novo download, versão e sync;
- deny explícito tem precedência inclusive sobre allow de grupo herdado;
- catálogo compartilhado revela apenas o breadcrumb do recurso corrente;
- auditoria registra ator, grant, recurso, principal, papel, efeito, espaço, origem, correlação e timestamp;
- índices cobrem recurso, principal, espaço/status e validade;
- nenhuma cache de autorização é usada, eliminando janela residual de invalidação;
- operações críticas revalidam no serviço imediatamente antes da mutação; garantias transacionais completas permanecem limitadas ao modelo D1 existente.

## Evidência automatizada

O QA cobre arquivo/pasta, usuário/grupo, herança, alteração de papel, deny override, expiração, revogação, with/by me, pesquisa, saída de grupo, download, histórico e sincronização. A matriz negativa manipula `resourceId`, `principalId`, `grantId` e campos de tenant/owner; terceiros recebem `404` e não alteram o estado.

## Limites deliberados

Links anônimos, convidados externos, grants de organização/projeto/workspace e métricas corporativas não foram antecipados. Links externos exigem identidade/política, token armazenado como hash, expiração curta, rate limit, revogação e aprovação DPO. Antivírus/quarentena, KMS, backup/PITR e exportador de observabilidade continuam no Backlog Oficial.
