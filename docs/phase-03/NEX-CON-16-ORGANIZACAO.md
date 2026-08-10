# NEX-CON-16 — Organização de Arquivos e Pastas

Estado: concluído e revalidado em 2026-08-10.

## Resultado

O catálogo do NEXACT Cloud mantém a hierarquia exclusivamente no domínio lógico. `cloud_folders.parent_folder_id` forma a árvore por lista de adjacência; `logical_files.folder_id` posiciona o arquivo; `cloud_objects.storage_key` permanece opaco e independente de nomes, breadcrumbs ou movimentos.

Foram consolidados:

- criação de pasta e subpasta, com nomes Unicode normalizados e duplicidade ativa bloqueada por diretório;
- profundidade máxima centralizada em 12 níveis e erro `CLOUD_FOLDER_DEPTH_EXCEEDED`;
- breadcrumb calculado por CTE recursiva tenant-scoped;
- renomeação e movimentação lógica de arquivos e subárvores, com prevenção de self-parent e ciclos;
- concorrência otimista por `expectedVersion` e conflito HTTP 409;
- metadados extensíveis e sanitizados: categoria, disciplina, tags, descrição, origem, produto, projeto, workspace e classificação;
- filtros por nome, extensão, MIME, proprietário, tag, data e estado; ordenação por nome, datas, tamanho e tipo;
- paginação limitada a 100 itens por página e cursores validados;
- cópia lógica no mesmo espaço, reutilizando o objeto físico e sem elevar a quota;
- lixeira recursiva e restauração de subárvore; se o pai original não estiver ativo, o item é restaurado na raiz;
- interface responsiva em grade/lista, loading, vazio, erro, sucesso, lixeira, modal acessível e drag and drop que reutiliza a API normal de movimentação.

## Segurança e integridade

Toda consulta começa pelo `cloud_space` derivado da sessão. UUIDs de outro espaço retornam 404. Parent, origem e destino são resolvidos dentro do mesmo espaço antes da mutação. O backend sanitiza o payload de metadados, rejeita profundidade excessiva, impede ciclos e não aceita campos administrativos por mass assignment.

## Decisões de escopo

- Pastas vazias não criam objetos ou diretórios no provider.
- A cópia implementada é lógica e restrita ao mesmo tenant; cópia física futura deverá reservar quota e passar pelo provider.
- Pastas bloqueiam nomes ativos repetidos no mesmo pai; arquivos preservam nomes repetidos por compatibilidade histórica.
- Expurgo definitivo, retenção, legal hold e ACL herdada permanecem fora deste prompt.
- Integração CAD e estruturas automáticas de projeto não foram antecipadas.

## Evidências

Migrations aditivas `0014_needy_champions.sql` e `0015_good_prima.sql`; `0016_flippant_klaw.sql` remove a unicidade legada da chave denormalizada para permitir múltiplas referências lógicas ao objeto físico. O bootstrap mantém compatibilidade com bancos locais anteriores.

Os testes cobrem árvore até o limite, nível excedente, parent inexistente, self/ciclo, breadcrumb, metadados e mass assignment, filtros, ordenação, cópia sem quota, concorrência, lixeira, restauração, autenticação e matriz IDOR/cross-tenant.
