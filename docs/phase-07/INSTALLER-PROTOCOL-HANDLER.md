# Installer e Protocol Handler do NexactCAD

Esta especificação orienta o instalador do repositório Desktop externo; ela não registra o protocolo a partir do Connect web.

## Ciclo de vida

- instalação: registrar `nexactcad:` por usuário, apontando para o executável assinado com um único argumento de URI;
- atualização: preservar o registro e atualizar o caminho de forma atômica;
- desinstalação: remover apenas o registro pertencente à instalação corrente;
- múltiplas versões: uma instalação estável é a proprietária do scheme; preview/dev usam invocação explícita e não sequestram o handler por padrão;
- instância única: a primeira instância mantém o lock; novas ativações encaminham a URI por IPC autenticado/local e encerram;
- fila de inicialização: links recebidos antes do shell estar pronto são preservados em ordem e processados um a um.

## Plataformas

| Plataforma | Registro esperado |
| --- | --- |
| Windows | registro por usuário em `HKCU\\Software\\Classes\\nexactcad`, comando com executável e `%1` separados/quotados pelo instalador |
| macOS | `CFBundleURLTypes` no bundle assinado/notarizado e entrega por evento de abertura de URL |
| Linux | arquivo `.desktop` por usuário com `MimeType=x-scheme-handler/nexactcad;` e associação via mecanismo XDG |

O shell não concatena a URI em comando. O argumento chega como dado, passa pelo parser canônico de 1.024 caracteres e só então segue à API de resolução. Nenhum parâmetro adicional do processo, path, switch ou URL externa é derivado da URI.

## Gate do Desktop externo

O aceite exige instalador real, assinatura, install/update/uninstall, single-instance, cold/warm start, links simultâneos, URI maliciosa, sessão expirada, offline confiável/desconhecido, revogação, Project arquivado, conflito local/remoto e versão histórica read-only. Esses testes permanecem em `INT-011` até execução no workspace oficial NextCAD.

