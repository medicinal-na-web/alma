# n8n: editar pela API é metade do caminho — falta publicar

Atualizado em 29/09/2026, com o mecanismo finalmente identificado.

## O que aconteceu (26/09)

Apliquei quatro mudanças no `BATERIA - Sandbox Monica` pela API REST. Reli o
workflow pela API: tudo lá, `Extrai Rota` com 139 linhas e os campos novos.
Rodei a bateria. As execuções saíram com o **código antigo** — `Extrai Rota`
devolvendo 19 campos, sem `classe_payload`, e gravando na aba `rodada-6`.

Aconteceu de novo em 29/09 com o `HOMOLOGACAO - Debounce Imagens`: PATCH às 13:18,
execução real às 13:22 ainda rodando os nós antigos. Desta vez foi pego porque o
Ricardo pediu acompanhamento da primeira execução real.

## Por quê

Este n8n tem **rascunho e versão publicada**. O `PATCH /rest/workflows/<id>`
grava no rascunho. A execução — de webhook **ou de sub-workflow** — serve a
versão publicada. Enquanto não se publica, a API mostra as mudanças e a execução
usa o código antigo, sem erro e sem aviso.

## O sinal verdadeiro, pela API

`GET /rest/workflows/<id>` devolve, além de `nodes` e `connections` (que são o
**rascunho**), estes campos:

| campo | o que é |
|---|---|
| `versionId` | a versão do **rascunho** |
| `activeVersionId` | a versão que **realmente executa** |
| `activeVersion` | objeto com os `nodes` e `connections` **em execução** |
| `activeVersion.workflowPublishHistory` | quando cada versão foi publicada, e por quem |

**A conferência certa é `versionId === activeVersionId`.** Se forem diferentes,
há mudança não publicada. E para auditar o que está de fato rodando, ler
`activeVersion.nodes` — não o `nodes` do topo.

## O teste que me enganou antes

Comparei `GET /rest/workflows/<id>` com `GET /rest/workflows/<id>?status=published`
e os dois devolveram o mesmo `versionId`. Li isso como "rascunho e publicado são
iguais". Errado: o parâmetro `?status=published` é **ignorado em silêncio** — os
dois endpoints devolviam o mesmo rascunho.

## Publicar pela API — funciona, com os endpoints certos

A conclusão anterior de que "desativar e reativar não resolve" estava **errada por
usar o caminho errado**. `PATCH {active:false}` → `{active:true}` de fato não
publica. Os endpoints dedicados publicam:

```
POST /rest/workflows/<id>/deactivate   {}
POST /rest/workflows/<id>/activate     {"versionId":"<versionId atual>"}
```

O `versionId` no corpo do `/activate` é obrigatório — sem ele, 400 "Required".
Confirmado em 29/09: depois das duas chamadas, `activeVersionId` passou a igualar
`versionId` e apareceu um registro `event: "activated"` no
`workflowPublishHistory`. Vale para sub-workflow também, mesmo com `triggerCount: 0`.

## Procedimento correto

1. `PATCH /rest/workflows/<id>` com `{nodes, connections, settings, versionId}`
2. `POST /<id>/deactivate` e `POST /<id>/activate` com o `versionId` novo
3. **Conferir `versionId === activeVersionId`** e inspecionar `activeVersion.nodes`
4. Conferir a **primeira** execução real antes de deixar o lote correr

O passo 4 é o que limitou o estrago nas duas vezes.

## Outra limitação da API, descoberta em 29/09

`POST /rest/workflows/<id>/run` com um `workflowData` modificado **não** executa o
que foi enviado quando o workflow está salvo — ele executa a versão salva. Para
testar variações é preciso `PATCH` antes de cada execução, ou montar um workflow
descartável. A crença anterior de que `workflowData` podia ser um clone arbitrário
vale apenas para workflow não salvo.

## Limpeza pendente

As 16 execuções de 26/09 com código velho gravaram na aba **`rodada-6`**, não na
`rodada-7`. São linhas com `ts` de 26/09/2026 — as legítimas da rodada 6 são de
25/09. Filtrar por data e apagar.
