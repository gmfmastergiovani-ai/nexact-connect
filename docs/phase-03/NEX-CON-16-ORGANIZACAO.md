# NEX-CON-16 — Organização de Arquivos e Pastas

Estado: concluído

## Entrega

- catálogo privado do NEXACT Cloud com navegação hierárquica;
- criação, renomeação e movimentação de arquivos e pastas;
- proteção contra ciclos na árvore e nomes ativos duplicados por diretório;
- pesquisa básica restrita ao espaço pessoal autenticado;
- lixeira lógica com remoção e restauração recursiva de pastas;
- upload direto no Cloud usando a mesma política validada do Connect Files;
- interface responsiva integrada ao Application Shell;
- migração aditiva `0010_vengeful_spyke.sql`.

## Regras e limites

O catálogo lógico pertence a um `cloud_space`; nenhum caminho físico é exposto. Exclusão nesta etapa é reversível e não remove objetos ou versões. Permissões compartilhadas, links externos e versionamento imutável pertencem aos prompts NEX-CON-17 e NEX-CON-19.

## Validação

Os testes cobrem isolamento entre usuários, upload, download, pesquisa, hierarquia, rejeição de ciclo e lixeira/restauração recursiva. A experiência desktop e mobile é verificada no preview privado antes da publicação.
