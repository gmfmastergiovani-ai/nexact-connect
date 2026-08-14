# Arquitetura — Integração NexactCAD

O Desktop está fora da trust boundary do servidor. A divisão é `client → API adapter → sessão CAD → serviços oficiais`; IDs locais são contexto e nunca autorização.

| Componente | Responsabilidade | Não faz |
| --- | --- | --- |
| CAD Integration Client | configuração, sessão segura, timeout, retry de leitura e estado | não decide autorização |
| CAD API v1 | schema, sessão, capabilities, rate limit e respostas seguras | não confia em versão/instanceId |
| NEXACT ID | identidade federada | não cria usuário CAD paralelo |
| Workspace/Project | membership, visibilidade e capabilities atuais | não aceita contexto local como grant |
| D1 CAD adapter | instância mínima, extensão da sessão, contexto e audit | não publica Activity profissional |

O `applicationInstanceId` é UUID aleatório persistido pelo Desktop fora do cofre de credenciais. O token opaco pertence ao armazenamento seguro do sistema operacional; no Windows, o adapter do produto deve usar Credential Manager/DPAPI. A configuração de ambiente permanece separada das duas categorias.

Troca de Project substitui o contexto remoto somente após autorização. Antes da chamada, o Desktop deve preservar o documento local e encerrar operações remotas incompatíveis. Arquivado implica `remoteWritesAllowed=false`. Revogação torna a próxima revalidação indisponível sem apagar o arquivo local.
