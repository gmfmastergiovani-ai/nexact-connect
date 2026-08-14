# ADR-0041 — NexactCAD como cliente não confiável do Connect

## Status

Aceita no NEX-CON-35.

## Decisão

O NexactCAD Desktop é uma aplicação técnica de autoria e um cliente externo do NEXACT Connect. Ele autentica pelo NEXACT ID, troca a identidade federada por uma sessão opaca `NexactSession`, registra somente uma instância de aplicação e negocia capacidades compatíveis com a versão do cliente. Mesmo sendo produto NEXACT, permanece fora da trust boundary do servidor.

O servidor fixa `applicationId=nexactcad.desktop`, deriva o ator da sessão e rejeita campos de confiança enviados pelo cliente. Workspace e Project nunca são inferidos da instância: a seleção do Project usa o repositório oficial e é revalidada em cada leitura protegida.

## Consequências

- indisponibilidade do Connect não bloqueia o núcleo CAD local;
- tokens não são persistidos em logs nem aceitos em query string;
- a sessão expirada ou revogada bloqueia novas operações protegidas;
- clientes incompatíveis recebem `426 CAD_CLIENT_INCOMPATIBLE` com contrato de compatibilidade;
- o UUID aleatório da instância não é fingerprint de hardware, segredo ou fator de autenticação;
- offline preserva o núcleo e o contexto local, mas reconnect sempre revalida autorização;
- Cloud, Technical Context, Reviews e Activity permanecem domínios independentes e serão integrados pelos próximos prompts.
