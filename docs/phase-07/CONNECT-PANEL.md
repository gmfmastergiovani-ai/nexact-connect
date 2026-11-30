# Painel NEXACT Connect — infraestrutura inicial

O componente de referência `NexactConnectPanel` contém conta/login/logout, Workspace, Project, estado de conexão, colaboradores ativos, DNX/version status e área técnica compacta. Ele depende exclusivamente de `NexactCadConnectClient`; não espalha HTTP nos componentes.

Requisitos de incorporação no Desktop:

- alojar credenciais via Credential Manager/DPAPI no processo Electron, nunca `localStorage`;
- gerar e persistir UUID aleatório de instalação separadamente;
- obter versão do manifesto do aplicativo e ambiente do build;
- manter foco visível, labels, navegação por teclado, `role=status/alert` e contraste;
- preservar o documento e o contexto local em OFFLINE; revalidar sessão e Project ao reconectar;
- implementar cache/drafts por identidade+binding, TTL e limpeza em deny/logout/troca de usuário, sem secrets;
- abrir versão histórica em cópia temporária somente leitura e exigir confirmação antes de qualquer substituição;
- abrir deep links no host oficial sem anexar token, credential ou URL temporária;
- gerar retornos ao Connect com builders relativos e abrir Project, arquivo, versão, Item, Review ou Decision somente após resolução autenticada;
- serializar ativações do protocol handler; preservar `LOCAL_AHEAD`, mostrar conflito e manter versão histórica temporária/read-only;
- validar visualmente login, sessão expirada, logout, seletores e estados em larguras estreita, média e ampla.
- mostrar transparência de Presence, agregar múltiplas instâncias e remover colaboradores expirados/revogados sem ranking ou produtividade;

O repositório `NextCAD` disponível foi apenas inspecionado. A integração física do componente, registro nativo do scheme, single-instance e QA do instalador não foram escritos fora do workspace autorizado e constam como dependência externa do gate desktop.
