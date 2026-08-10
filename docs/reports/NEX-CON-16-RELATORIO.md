# Relatório — NEX-CON-16

Melhoria: catálogo hierárquico e interface responsiva do NEXACT Cloud.

Arquitetura: pastas e arquivos são metadados lógicos isolados por `cloud_space`; bytes permanecem sob o provider definido no Cloud Core.

Migração: `0010_vengeful_spyke.sql`, exclusivamente aditiva, cria `cloud_folders` e acrescenta vínculo de pasta, metadados e instante de descarte ao arquivo lógico.

Decisões: árvore por adjacência, unicidade de nome ativo por diretório, lixeira lógica recursiva e política única de validação de uploads.

Riscos: restauração pode conflitar com um nome ativo criado após o descarte; o conflito é bloqueado sem sobrescrita. Expurgo, retenção e recuperação corporativa dependem de política LGPD e infraestrutura externa.

Pendências: versões imutáveis (NEX-CON-17), sincronização/reconciliação (NEX-CON-18), ACL e compartilhamento (NEX-CON-19), scan corporativo e upload multipart no backlog.

Impacto: o próximo prompt pode versionar o arquivo lógico sem alterar a organização nem duplicar a camada de armazenamento.
