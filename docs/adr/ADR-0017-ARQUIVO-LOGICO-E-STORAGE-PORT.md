# ADR-0017 — Arquivo lógico e porta de storage

Data: 2026-08-10
Status: aceita

## Contexto

Arquivos precisam ser encontrados, autorizados e auditados pelo contexto colaborativo, enquanto binários possuem lifecycle, escala e custo diferentes dos metadados transacionais.

## Decisão

Persistir arquivo lógico e vínculos contextuais no banco transacional, armazenar binários em objeto privado e acessar o provedor exclusivamente por `FileStoragePort`. R2 é o adaptador inicial. Autorização deriva sempre do contexto ativo — projeto, grupo ou conversa — e não da posse de uma chave de objeto.

## Consequências

- objetos não são publicamente endereçáveis;
- troca futura para NEXACT Cloud não altera contratos de aplicação;
- upload compensa falha de persistência removendo o objeto recém-criado;
- exclusão torna o arquivo inacessível antes de remover o objeto;
- reconciliação periódica entre metadados e storage será necessária em produção.
