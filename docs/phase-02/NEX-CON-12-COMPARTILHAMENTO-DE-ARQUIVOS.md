# NEX-CON-12 — Compartilhamento de Arquivos

Data: 2026-08-10
Estado: concluído

## Resultado

O Connect passa a armazenar e compartilhar arquivos privados em projetos, grupos e conversas. O arquivo lógico e seus vínculos permanecem no D1; o conteúdo binário fica no R2 por uma porta de storage substituível pelo NEXACT Cloud.

## Arquitetura

```mermaid
flowchart LR
  UI[Interface de arquivos] --> API[API /api/v1/files]
  API --> SVC[FileService]
  SVC --> META[FileMetadataRepositoryPort]
  SVC --> STORE[FileStoragePort]
  META --> D1[(D1: arquivo lógico e vínculos)]
  STORE --> R2[(R2: objetos privados)]
  META --> POLICY[Autorização contextual]
  POLICY --> CTX[Projeto, grupo ou conversa]
```

O domínio não conhece R2. `R2FileStorage` implementa o contrato atual e poderá ser substituído por um adaptador NEXACT Cloud sem alterar API, regras ou interface.

## Dados

A migration `0007_supreme_maria_hill.sql` adiciona:

- `logical_files`: proprietário, nomes normalizados, MIME, extensão, tamanho, SHA-256, provedor, chave opaca, estado e lifecycle;
- `file_links`: vínculo entre arquivo e contexto autorizado, com autoria e exclusão lógica.

Objetos usam chaves geradas no formato `files/AAAA/MM/UUID.ext`; nomes fornecidos pelo usuário nunca compõem caminhos de storage.

## Segurança

- limite de 20 MB e rate limit de upload;
- allowlist de extensão e MIME;
- verificação de assinatura para PDF, imagens e documentos Office;
- normalização Unicode e neutralização de caracteres de caminho/controle;
- checksum SHA-256 persistido;
- download autenticado, autorizado novamente pelo contexto e entregue como `attachment`;
- `Cache-Control: private, no-store` e `X-Content-Type-Options: nosniff`;
- exclusão restrita ao proprietário, com tombstone e auditoria;
- acesso negado a usuários externos sem enumerar metadados.

## Fluxos entregues

- upload contextual em projetos, grupos e conversas;
- listagem global e filtros por contexto;
- metadados e download protegido;
- busca local por nome;
- exclusão lógica do registro e remoção do objeto;
- interface responsiva com estados vazio, erro, progresso e resultado.

## Validação

- QA de API validou upload/download real em R2, hash, listagem para participante, rejeição de `.exe`, exclusão e isolamento de terceiro usuário;
- teste visual desktop `1440×900` e mobile `390×844` aprovado sem overflow horizontal ou erros de console;
- modal móvel, card, filtros, navegação, download e exclusão permaneceram acessíveis;
- dados e arquivo sintéticos foram removidos ao final.

## Limites e riscos

- antivírus, quarentena e Content Disarm and Reconstruction dependem de serviço corporativo e são obrigatórios antes do beta;
- exclusão entre D1 e storage é segura para acesso, mas requer job de reconciliação de objetos órfãos;
- versões imutáveis, cotas, URLs temporárias, retenção e compartilhamento externo pertencem à evolução NEXACT Cloud;
- objetos grandes usam buffer em memória no corte atual e exigirão multipart/streaming quando o limite for ampliado.
