# Painel NEXACT Connect — infraestrutura inicial

O componente de referência `NexactConnectPanel` contém conta/login/logout, Workspace, Project, estado de conexão e mensagens seguras. Ele depende exclusivamente de `NexactCadConnectClient`; não espalha HTTP nos componentes.

Requisitos de incorporação no Desktop:

- alojar credenciais via Credential Manager/DPAPI no processo Electron, nunca `localStorage`;
- gerar e persistir UUID aleatório de instalação separadamente;
- obter versão do manifesto do aplicativo e ambiente do build;
- manter foco visível, labels, navegação por teclado, `role=status/alert` e contraste;
- preservar o documento e o contexto local em OFFLINE; revalidar sessão e Project ao reconectar;
- validar visualmente login, sessão expirada, logout, seletores e estados em larguras estreita, média e ampla.

O repositório `NextCAD` disponível foi apenas inspecionado. A integração física do componente não foi escrita fora do workspace autorizado e consta como dependência externa do gate desktop.
