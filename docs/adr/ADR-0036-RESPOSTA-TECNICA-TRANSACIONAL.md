# ADR-0036 — Resposta técnica transacional

Status: Aceita — 13/08/2026.

## Decisão

Resposta técnica é parte do agregado `TechnicalItem`, não uma `Conversation`. A autoria é a identidade autenticada e permanece imutável. Criação utiliza idempotência por item/autor com fingerprint canônico; edição aceita somente corpo e exige `expectedVersion`.

Resposta, menções, referências a arquivos do Project Cloud, histórico, auditoria e eventos são persistidos por batch D1 condicionado à revisão e ao status atuais do item. Falha ou corrida não deixa efeitos parciais. Menções e anexos são revalidados contra o Project atual e nunca concedem acesso.

## Consequências

Não há threading recursivo nem segunda modelagem de respostas. Edição preserva `editedAt` e trilhas imutáveis. Notificações derivam eventos determinísticos e deduplicados. Anexos continuam governados pelo NEXACT Cloud e pelo Authorization Engine.
