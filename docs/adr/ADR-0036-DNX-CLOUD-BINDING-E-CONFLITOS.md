# ADR-0036 — Vínculo DNX–Cloud e conflitos sem last-write-wins

- Status: aceito
- Data: 2026-08-14

## Contexto

Um documento DNX local precisa participar do Project e do NEXACT Cloud sem expor caminhos locais, duplicar binários ou transformar cada salvamento local em versão publicada.

## Decisão

O vínculo é local-document identity + application instance + authenticated user → Workspace + Project + Cloud File + base version/revision/checksum. O binário e todas as versões continuam pertencendo ao Cloud Core/R2. A origem `nexactcad` é aplicada apenas pelo servidor.

A divergência compara a versão-base persistida com o checksum local informado para diagnóstico e com a revisão atual do Cloud. Uploads recalculam o checksum; o valor declarado pelo cliente nunca substitui a validação do conteúdo. Publicações exigem revision ID, idempotency key e autorização corrente. Havendo mudança local e remota, o servidor rejeita publicação implícita. Uma substituição intencional só é possível após confirmação explícita usando a revisão remota corrente, preservando a versão remota no histórico.

Downloads expõem checksum e nome sanitizado. A implementação desktop deve gravar temporário, verificar SHA-256, criar backup e substituir atomicamente; o Connect fornece o port de referência e não recebe caminho absoluto.

## Consequências

O fluxo tolera retries sem duplicar associação, conserva histórico e impede BOLA/cross-tenant pelo escopo composto e pela autorização Cloud. A sincronização colaborativa semântica permanece fora do escopo; conflitos são resolvidos como versões integrais do DNX.
