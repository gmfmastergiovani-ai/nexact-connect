# ADR-0021 — Hierarquia lógica e lixeira no NEXACT Cloud

Status: aceita

## Contexto

O Cloud Core separa metadados D1 de bytes privados. A organização precisa suportar navegação, movimento e recuperação sem converter caminhos ou chaves do provider em identidade do arquivo.

## Decisão

Representar pastas por lista de adjacência (`parent_folder_id`) dentro do `cloud_space`, impedir ciclos e impor unicidade de nomes ativos por diretório. Arquivos apontam opcionalmente para uma pasta. Exclusão altera o estado lógico para `trashed`; pastas propagam a operação aos descendentes, sem remover o objeto físico. Uploads diretos e contextuais usam a mesma política de nome, MIME, extensão, assinatura e tamanho.

## Consequências

- mover ou renomear não altera a chave física nem duplica bytes;
- isolamento multi-tenant é obrigatório em toda consulta e mutação;
- restauração que colida com nome ativo falha de forma segura;
- expurgo físico e política de retenção serão tratados em evolução própria;
- a estrutura permanece compatível com versões imutáveis e ACL futuras.
