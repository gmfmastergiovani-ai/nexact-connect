# Relatório final — NEX-CON-19

Data: 2026-08-10 · Resultado: concluído e revalidado

## Documentos e artefatos

- especificação consolidada de compartilhamento e matriz de capacidades;
- ADR-0024 sobre recurso lógico, herança e precedência;
- API Cloud, threat model, roadmap, painel executivo e backlog atualizados;
- migração aditiva `0019_lowly_greymalkin.sql` e bootstrap compatível;
- autorização central, endpoints de grants/pastas, interface, notificações, pesquisa e sync integrados;
- contratos estáticos e QA de API ampliados.

## Decisões

- deny-by-default e least privilege por capacidade;
- owner lógico derivado do backend;
- `DENY` explícito precede grants individuais, de grupo e herdados;
- herança calculada, não materializada;
- membership de grupo dinâmico;
- downloads mediados, sem URL pública residual;
- 404 uniforme para recurso inexistente ou inacessível;
- principals de organização/projeto/workspace reservados, não simulados.

## Testes e riscos

O QA funcional confirmou grants de arquivo/pasta, grupo, herança, alteração, expiração, revogação, pesquisa e visões compartilhadas. Testes críticos confirmaram saída de grupo, deny override, IDOR/BOLA de recurso/grant e rejeição de mass assignment/cross-tenant. O quality gate completo registra a evidência final no commit da entrega.

Não há pendência P0/P1 interna conhecida. Riscos externos permanecem: antivírus/quarentena, links externos/DPO, KMS, backup/PITR, auditoria externa imutável e telemetria corporativa.

## Pendências registradas

- CLD-004/SEC-008: link externo controlado, convidados e política DPO/antiabuso;
- CLD-012: habilitar principals de organização/projeto/workspace apenas com seus domínios;
- CLD-013/PERF-005: métricas corporativas e carga de ACL em árvores/grupos de grande escala;
- INF-005/006 e SEC-006/016: observabilidade, backup, auditoria externa e malware scanning.

## Impacto

A Fase 03 permanece encerrada e revalidada. A Fase 04 não foi iniciada. Produtos futuros podem consumir o mesmo motor de autorização sem acessar chaves físicas ou criar um sistema paralelo de permissões.
