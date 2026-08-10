# ADR-0020 — NEXACT Cloud Core e objetos físicos

Status: Aceita
Data: 2026-08-10

## Decisão

Evoluir o modelo de arquivos do NEX-CON-12: `logical_files` permanece a identidade lógica consumida pelo Connect; `cloud_objects` representa bytes físicos; `cloud_spaces` delimita tenant, produto, quota e uso. O módulo Cloud controla provider e lifecycle físico por portas, enquanto o módulo Files conserva autorização contextual de conversas, grupos e projetos.

## Consequências

- D1 mantém metadados, quota e auditoria; R2 mantém bytes privados.
- Um arquivo lógico referencia o objeto corrente e fica preparado para múltiplas versões.
- O adapter R2 pode ser substituído sem alterar domínio/aplicação.
- Registros legados são reconciliados no bootstrap sem copiar bytes ou duplicar arquivos.
- A quota inicial é configurável e não contém regra comercial definitiva.
