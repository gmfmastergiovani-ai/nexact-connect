# Hardening contínuo — baseline NEX-CON-00 a NEX-CON-14A

Data: 2026-08-10
Escopo: controles internos aplicáveis ao desenvolvimento concluído, sem antecipar a Fase 03.

## Controles implementados

| Controle | Evidência de aceite |
|---|---|
| Integridade de mutações | `Origin` divergente e `Sec-Fetch-Site: cross-site` resultam em 403 antes da regra de negócio |
| Limite de payload | corpos comuns acima de 64 KiB resultam em 413; upload preserva envelope de 21 MiB para arquivo máximo de 20 MiB |
| Respostas privadas | toda API utiliza `no-store`, `no-cache`, `nosniff`, anti-framing e correlação |
| Navegação web | CSP, HSTS em HTTPS, anti-framing, referrer mínimo, COOP/CORP e Permissions Policy no Worker |
| Autenticação | cabeçalho de sujeito de desenvolvimento somente participa do rate limit no ambiente de desenvolvimento |
| Observabilidade | exceções inesperadas mantêm correlação, mas ocultam mensagem técnica fora de desenvolvimento |
| Sessão | cookie recebe prioridade alta, preservando `HttpOnly`, `SameSite=Lax` e `Secure` fora de desenvolvimento |

## Validação obrigatória

- contratos estáticos verificam a presença dos controles no gate de segurança;
- testes renderizados verificam cabeçalhos, recusa cross-site e payload excessivo;
- QA integrado repete os cenários contra o servidor local com D1/R2;
- lint, tipagem, arquitetura, documentação, auditoria de dependências, build, testes e desempenho permanecem bloqueantes.

## Limites e riscos residuais

Este incremento não substitui WAF corporativo, antivírus/quarentena, telemetria externa, backup/PITR, política de retenção aprovada pelo DPO nem testes de carga/soak. A CSP mantém `unsafe-inline` para scripts e estilos por compatibilidade com a renderização atual; sua remoção exige nonces/hashes suportados pelo runtime e permanece melhoria futura.

## Decisão

Os controles são hardening da baseline existente. Não criam domínio, jornada ou integração pertencente à Fase 03 e não alteram a decisão anterior: Fase 02 encerrada; Fase 03 somente mediante autorização específica e com as ressalvas externas registradas.
