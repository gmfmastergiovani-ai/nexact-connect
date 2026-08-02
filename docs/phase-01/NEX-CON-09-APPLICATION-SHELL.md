# NEX-CON-09 — Application Shell

Status: concluído  
Data: 2026-08-02

## Estrutura visual

O shell permanente combina sidebar, topbar, conteúdo e painel contextual. Em telas médias a navegação reduz para ícones; em mobile torna-se uma barra inferior com cinco destinos prioritários. O painel direito desaparece progressivamente sem remover funções essenciais.

## Design System inicial

- Tokens semânticos para cores, superfície, linha, texto, sombra e raios.
- Tema claro e escuro, com preferência local imediata.
- Componentes: Button, Card, Badge, Avatar, Empty State, Skeleton, Modal, Tabs, Forms e Toast.
- Geist, contraste, foco visível, semântica, labels e redução de movimento.
- Ícones reutilizáveis da biblioteca Lucide; nenhuma ilustração SVG autoral.

## Rotas

- Dashboard com contexto, indicadores e projetos recentes.
- Projetos com listagem, filtros, criação e arquivamento.
- Configurações com perfil, aparência e sessões.
- Placeholders honestos para Conversas, Comunidades, Arquivos, Empresas e Administração.

## Identidade

O shell consulta perfil por API autenticada. Em desenvolvimento, o adapter isolado cria sessão de preview; em produção, o mesmo caminho é negado e exige NEXACT ID real.

## Performance

Rotas são divididas pelo App Router e os componentes interativos são clientes mínimos. Conteúdo estático e layouts permanecem server-rendered; requests independentes são paralelos.

## Validação

- lint, typecheck, build e quatro testes de contrato/renderização aprovados;
- rotas de Dashboard, Projetos, Configurações e módulos futuros compiladas;
- healthcheck local aprovado com ambiente de desenvolvimento explícito;
- inspeção automatizada no navegador integrado indisponível por política de URL após estado de erro anterior; a prévia permanece aberta no painel para inspeção manual.

## Segurança de ambiente

O runtime assume produção quando o ambiente não é declarado. O adapter de identidade sintética só é ativado por `NEXACT_ENV=development`, injetado exclusivamente durante `vite serve`.
