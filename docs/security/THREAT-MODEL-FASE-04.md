# Threat Model — Fase 04 Communities

Baseline do NEX-CON-20 ampliada até o NEX-CON-24 e revalidada no hardening NEX-CON-24A em 2026-08-12.

## Ativos e fronteiras

Ativos: identidade temática, ownership, visibilidade, conteúdo descritivo, slug, trust status, eventos e auditoria. Fronteiras: cliente não confiável → API autenticada → policy/service → D1; Search recebe somente resultados previamente autorizados; imagens futuras usam NEXACT Cloud.

## Ameaças e controles

| Ameaça | Impacto | Controle verificável | Estado |
|---|---|---|---|
| IDOR/BOLA por UUID ou slug | P0 | query de audiência central, `404` uniforme, teste A/B | Mitigada no Core |
| Vazamento em lista/Search | P0 | `private` excluída antes do ranking; owner explicitamente escopado | Mitigada no Core |
| Mass assignment de owner/tenant/official | P0/P1 | DTO allowlist; valores sensíveis derivados/forçados no servidor | Mitigada no Core |
| Impersonação NEXACT | P1 | NFKD, redução de diacríticos/leet trivial e catálogo reservado | Mitigada; governança ampliará catálogo |
| XSS armazenado | P1 | limite, NFKC, rejeição de conteúdo ativo e escaping do React | Mitigada no Core |
| Slug traversal/enumeração | P1 | geração server-side, gramática restrita, UUID separado | Mitigada no Core |
| Spam de criação/edição | P1 | feature flag, quota configurável e rate limits por operação | Mitigada inicialmente |
| Cross-tenant manipulation | P0 | contexto `user`/owner derivado; tenant ausente não é controlável pelo cliente | Mitigada no Core |
| Abuso administrativo | P1 | trust status indisponível em APIs públicas; tentativas relevantes auditadas | Mitigada no Core |
| Escalada de papel/capability | P0 | catálogo fechado, capability server-side, proteção do Owner e testes member/mod/admin | Mitigada no NEX-CON-21 |
| IDOR de membership/invite/report | P0 | vínculo com `communityId`, audiência contextual e `404` uniforme | Mitigada no NEX-CON-21 |
| Bypass de ban por join/convite/Search | P0 | estado terminal, bloqueio em todos os caminhos e pré-filtro da busca | Mitigada no NEX-CON-21 |
| Spam/abuso de denúncias | P1 | rate limit diário e deduplicação por alvo/categoria/janela | Mitigada inicialmente |
| Vazamento da lista privada | P1 | lista exige membership ativa; status não ativos exigem capability administrativa | Mitigada no NEX-CON-21 |
| BOLA de canal/conteúdo/anexo | P0 | vínculo alvo→canal→comunidade, Membership ativa e `404` uniforme | Mitigada no NEX-CON-22 |
| Vazamento de trecho no Search | P0 | providers de conteúdo exigem Membership ativa antes do ranking | Mitigada no NEX-CON-22 |
| XSS em mensagem/título/corpo/resposta/canal | P1 | NFKC, rejeição de conteúdo ativo, URL não promovida e escaping React | Mitigada no NEX-CON-22 |
| Moderação cross-community | P0 | capability local e nova vinculação do alvo ao `communityId` em toda mutação | Mitigada no NEX-CON-22 |
| Flood/replay de conteúdo | P1 | rate limit por operação, duplicata recente bloqueada e reação única | Mitigada inicialmente |
| Download após ban/revogação | P0 | File Service revalida Membership pelo contexto do conteúdo a cada acesso | Mitigada no NEX-CON-22 |
| Enumeração por diretório/filtro/contagem | P0 | audiência aplicada antes de filtro e agregação; teste de contagem antes/depois | Mitigada no NEX-CON-23 |
| Vazamento por autocomplete/relacionadas | P0 | limite, rate limit e mesma política pré-ranking; privadas não autorizadas ausentes | Mitigada no NEX-CON-23 |
| Manipulação de taxonomia global | P1 | assignment administrativo confiável, auditoria, árvore validada e `403` para usuário comum | Mitigada no NEX-CON-23 |
| Mass assignment de featured/ranking/official | P1 | DTO allowlist e campos administrativos separados | Mitigada no NEX-CON-23 |
| Trust status/identity/owner manipulation | P0 | rotas globais separadas, `platform_admin`/`trust_admin`, rate limit e auditoria antes/depois | Mitigada no NEX-CON-24 |
| Impersonação ou slug hijacking institucional | P0/P1 | NFKC/NFKD, confusáveis simples, catálogo reservado e slug oficial provisionado | Mitigada; homógrafos avançados residuais |
| Bootstrap oficial duplicado ou destrutivo | P1 | IDs determinísticos e `ON CONFLICT DO NOTHING`; configuração viva não é sobrescrita | Mitigada no NEX-CON-24 |
| Badge ambíguo/falso no cliente | P1 | status vem do servidor; texto Oficial NEXACT ≠ Organização verificada; ARIA/title | Mitigada no NEX-CON-24 |
| Scraping e perfilamento por pesquisa | P1 | rate limits dedicados; analytics sem termo pesquisado | Mitigada inicialmente no NEX-CON-23 |

## Teste crítico

Para Comunidade `private` criada pelo usuário A, o usuário B recebe indisponibilidade por UUID e slug e zero resultado por nome exato/parcial, categoria, contagem, autocomplete, relacionadas e Search. Conhecer qualquer identificador não altera a decisão. Qualquer regressão é P0 e bloqueia publicação.

## Riscos residuais

Appeals, retenção de decisões de moderação, transferência segura de Owner, ACL restrita por papel/grupo e catálogo institucional exigem governança futura. Malware scanning, KMS, backup/PITR, retenção/DPO e observabilidade corporativa permanecem condicionantes externas já registradas.

## Encerramento NEX-CON-24A

A regressão final revalidou privacidade de comunidade privada, escalada de papéis, moderação cross-community, isolamento multi-tenant, IDOR/BOLA, XSS, impersonação institucional, mass assignment de Official/Verified/Featured e provisionamento idempotente do CAD Connect. Nenhuma pendência interna P0/P1 conhecida permaneceu aberta. Riscos residuais são P2/P3 ou condicionantes externos e continuam no Backlog Oficial.
