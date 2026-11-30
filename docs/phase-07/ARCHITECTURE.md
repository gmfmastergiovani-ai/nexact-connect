# Arquitetura — Integração NexactCAD

O Desktop está fora da trust boundary do servidor. A divisão é `client → API adapter → sessão CAD → serviços oficiais`; IDs locais são contexto e nunca autorização.

| Componente | Responsabilidade | Não faz |
| --- | --- | --- |
| CAD Integration Client | configuração, sessão segura, timeout, retry de leitura e estado | não decide autorização |
| CAD API v1 | schema, sessão, capabilities, rate limit e respostas seguras | não confia em versão/instanceId |
| NEXACT ID | identidade federada | não cria usuário CAD paralelo |
| Workspace/Project | membership, visibilidade e capabilities atuais | não aceita contexto local como grant |
| D1 CAD adapter | instância mínima, extensão da sessão, contexto e audit | não publica Activity profissional |
| CAD Cloud binding | identidade local → Cloud File + versão-base no Project | não duplica binário/versão |
| CAD Technical Context facade | reduz Items, Responses, Reviews e Decisions ao Project/arquivo/versão atuais e delega aos serviços oficiais | não cria workflow técnico paralelo |
| CAD Collaboration facade | deriva Presence e eventos operacionais da sessão, Project Context e binding; agrega por usuário e aplica TTL | não cria Worklog, Productivity ou feed paralelo |
| CAD Deep Link resolver | interpreta intenção mínima e deriva Project, arquivo e versão após revalidar domínios oficiais | não usa URI como grant nem executa comando local |

O `applicationInstanceId` é UUID aleatório persistido pelo Desktop fora do cofre de credenciais. O token opaco pertence ao armazenamento seguro do sistema operacional; no Windows, o adapter do produto deve usar Credential Manager/DPAPI. A configuração de ambiente permanece separada das duas categorias.

Troca de Project substitui o contexto remoto somente após autorização. Antes da chamada, o Desktop deve preservar o documento local e encerrar operações remotas incompatíveis. Arquivado implica `remoteWritesAllowed=false`. Revogação torna a próxima revalidação indisponível sem apagar o arquivo local.

O cache técnico é opcional, temporário, não autoritativo e segregado por usuário+binding. Apenas drafts de texto podem sobreviver offline; mutações de workflow exigem revalidação online. A versão histórica é aberta em cópia temporária read-only. Deep links são caminhos relativos sem token. Decisions permanecem somente leitura no CAD no NEX-CON-37.

Presence usa porta própria e adapter D1 efêmero: heartbeat 30 s, TTL 90 s e nenhuma interpretação de produtividade. Activity ingerida pelo Desktop possui allowlist e recibo idempotente; eventos Cloud de publicação são enriquecidos com origem CAD em vez de duplicados.

A navegação bidirecional usa builders centralizados. Connect emite `nexactcad:` somente após ação explícita; o Desktop serializa ativações e consulta o resolver autenticado. Item, Review e Decision são projetados para o arquivo/versão oficiais. `LOCAL_AHEAD` é preservado, divergência abre o fluxo de conflito e versão histórica usa destino temporário read-only. Retornos ao Connect são paths relativos, sem open redirect. Registro de protocolo e single-instance pertencem ao instalador Desktop externo.

O hardening centraliza a invalidação `401`: token remoto e cache protegido são descartados, Project Context é ocultado e o estado permanece `AUTH_REQUIRED`; rascunhos e arquivo CAD local não são apagados. As 26 rotas CAD possuem limites explícitos. O avanço da versão-base recusa atomicamente reutilização da idempotency key com conteúdo diferente e só registra Audit quando um novo recibo foi criado.
