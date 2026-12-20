# Replay de casos reais até a Monica — resultado

**Data:** 29/09/2026, 22h04–22h13 (BRT)
**Objetivo:** reproduzir clientes reais de 25–28/09 que mandaram anexos em sequência, com os
`media_id` e os intervalos originais, passando pelo fluxo inteiro até a resposta da Monica —
sem nada sair para cliente.

---

## 1. Aparato

| peça | id | estado ao fim |
|---|---|---|
| `BATERIA - Replay Monica (copia do PRINCIPAL, sem envio)` | `o6M5zxIJbonTQOnS` | **desativado** |
| `BATERIA - Debounce Imagens (copia da versao publicada)` | `rjyK90Zm1wPbIyJi` | **desativado** |

O clone do PRINCIPAL foi feito a partir de `activeVersion` do `HGkrtUyVkTkYEpxx`, com:

- webhook próprio `POST /webhook/bateria-replay-monica` (payload no formato META);
- removidos `Autentica META`, `Verifica Token`, `Retorna para META`;
- `Verifica Status Mensagens` → NoOp (o sub-workflow é do Diogenes e a `callerPolicy` recusaria);
- `Debounce Imagens` → aponta para o clone `rjyK90Zm1wPbIyJi`;
- `GravaOcorrencia` → **stub** (`toolCode` que só devolve "Ocorrência registrada com sucesso."),
  para a Monica agir normalmente sem gravar em `conversas_whatsapp_chatwoot`;
- **desligados:** os 2 nós `whatsApp`, `Log IA` e `Log Cliente` (Nextcloud Talk), todos os
  sub-workflows de Chatwoot, `Tratamento Multiplas Mensagens` e `Tratamento Audio`;
- `executionTimeout = 600`, sem `errorWorkflow`.

Telefones sintéticos `5500000002xx`. Conferido ao fim: todos os nós de envio devolveram o próprio
input (`{}`), que é a assinatura de nó desligado. **Nenhuma mensagem saiu.** Produção intocada
(`versionId === activeVersionId` nos dois workflows, mesmas versões de antes).

**Atenção:** o clone foi feito antes da troca de texto da seção 5 — o prompt dele ainda tem o
texto antigo. Se for reutilizar, recopiar o `systemMessage` do PRINCIPAL.

## 2. Massa disponível

Dos 5 clientes reais do diagnóstico, **só 3 ainda têm execução guardada** — …2878 (3 anexos,
5s+5s) e …5832 (12s) foram podados do histórico do n8n. Entrou também um anexo único como controle.

| caso | origem | anexos | intervalo |
|---|---|---|---|
| R0 controle | `322990` (…1742) | 1 | — |
| R1 | `321061`+`321063` (…5566) | 2 | 0,3s |
| R2 | `322124`+`322127` (…3602) | 2 | 0,7s |
| R3 | `323207`+`323210` (…9038) | 2 | 25,8s |

## 3. Resultado

| caso | grupos | analisadas | rótulo | resposta da Monica | ✓ |
|---|---|---|---|---|---|
| R0 | 1 | 1 | sem assinatura → *não qualificada* + 5 min → `Pedido de orçamento com imagem incompleta` | "Notamos que a imagem da sua solicitação ainda não foi enviada…" | igual ao original |
| R1 | **1** | **2** | sem assinatura (2 páginas cortadas, confiança baixa) → *não qualificada* + 5 min | idem R0 | ✓ agrupou |
| R2 | **2** ✗ | 1 + 1 | `Pedido de orçamento` ×2 | **duas respostas** ao mesmo cliente | ✗ (efeito da fila) |
| R3 | **2** ✗ | 1 + 1 | `Pedido de orçamento` ×2 | **duas respostas** ao mesmo cliente | ✗ (efeito da fila) |

Em todos os casos a Monica chamou `GravaOcorrencia` (o stub) e respondeu que um atendente
vai ajudar.

## 4. Achado — fila de execução

R2 e R3 fragmentaram **não por defeito do debounce**, mas porque o segundo anexo **ficou na fila**:

| execução | criada | começou | fila |
|---|---|---|---|
| `327295` (R2, 2º anexo) | 22:06:26 | 22:06:59 | **33s** |
| `327300` (R3, 2º anexo) | 22:06:51 | 22:07:17 | **26s** |

Quando começou, a janela de 30s do primeiro já tinha fechado → grupo novo. Os dois começaram no
exato instante em que outra execução da bateria terminou — é uma vaga sendo liberada.

**Configuração lida em `/rest/settings`:** `executionMode: "queue"` (fila Redis + workers),
`concurrency: 10`. A fila começou com **~5 execuções de webhook + 1–2 sub-workflows** rodando —
abaixo de 10. **O teto efetivo não está estabelecido**; pode ser que sub-workflows e execuções em
espera contem, ou que o worker tenha outro limite. Não afirmar "10" sem medir.

A fila foi causada **pela própria bateria** (7 pedidos quase simultâneos). Não havia tráfego real
no horário (última execução de produção: 20h56), então **nenhum cliente foi afetado**.

### 4.1 Medição da produção em 29/09 (07h23–20h56)

Todas as 3.989 execuções do dia lidas; baterias excluídas.

| métrica | valor |
|---|---|
| execuções de webhook de produção | 1.712 (1.035 PRINCIPAL + 677 Webhook Chatwoot) |
| duração do PRINCIPAL | 896 < 1s (status de entrega/leitura) · 128 entre 1s e 90s · **4 > 300s** (ramo de 5 min) |
| **pico de simultâneas (webhook)** | **6, por um instante** — 14:49:37 |
| tempo com 4+ simultâneas no dia | **26 segundos** |
| tempo com 5+ simultâneas | 3 segundos |
| pico por hora | 3–4 na maior parte do dia; 6 às 14h |
| execuções de produção que ficaram na fila | **1**, por 2s (14:48) |

O pico de 14:49 tinha duas execuções de 346s — casos no ramo `Aguarda 5 Minutos` — somadas a
três mensagens simultâneas.

**Leitura:** no volume de hoje, **a fila praticamente não acontece em produção**. A fragmentação do
replay foi artefato da bateria. Mas a folga é curta: o pico real (6) está no mesmo patamar em que o
replay começou a enfileirar, e cada caso no ramo de 5 minutos ocupa execução por quase 6 minutos.
Se o volume crescer, ou em dia de pico, é aqui que aparece primeiro.

**O que faria sentido acompanhar:** execuções com `startedAt − createdAt > 2s` no PRINCIPAL.
Hoje foi 1. Se esse número subir, é sinal de teto.

## 5. Texto enganoso no ramo "imagem incompleta" — CORRIGIDO em 29/09, 22h25

**Onde estava:** não no sub-workflow, mas no **prompt da Monica** (`systemMessage` do nó
`Monica V3.0 - GPT 5.5`, fluxo PRINCIPAL). O sub-caso "Imagem incompleta no orçamento" manda usar
um texto fixo quando o contexto é exatamente `Pedido de orçamento com imagem incompleta`.

Sequência que o cliente via: aviso automático de "receita não qualificada, reenvie" → 5 min sem
reenvio → Monica dizia *"Notamos que a imagem da sua solicitação ainda não foi enviada"* —
contradizendo o que ele tinha feito.

| | texto fixo |
|---|---|
| antes | "Notamos que a imagem da sua solicitação ainda não foi enviada. Um de nossos atendentes entrará em contato para te ajudar a concluir o orçamento. 😊" |
| **agora** | "Ainda não recebemos a nova foto da sua receita. Sem problema: um de nossos atendentes vai entrar em contato para te ajudar a concluir o orçamento. 😊" |

Texto escolhido pelo Ricardo. Só essa frase mudou: o rótulo que o sub-workflow manda, a chamada
de `GravaOcorrencia` e o resto do prompt ficaram iguais.

**Como foi feito:**

1. Backup: **`BACKUP 29-09 - HOMOLOGACAO - PRINCIPAL - Atendimento Monica 3.0`**
   (`EKGlD3qe8YRbDEgV`, inativo) — cópia de `activeVersion` antes da mudança.
2. `PATCH` no rascunho, com substituição exata (a frase aparecia 1 vez).
3. Publicado com `deactivate` + `activate`.
4. Conferido: `versionId === activeVersionId`, texto novo presente e antigo ausente, **todos os
   outros nós e conexões idênticos** à versão anterior, webhook `whatsconn` respondendo.

**Falta:** conferir a primeira execução real que passar por esse ramo (hoje foram 4 no dia).

## 6. Pendências de limpeza

- linhas de memória do chat (Postgres Chat Memory) com sessão `55000000020x_781028768432622`;
- nada foi gravado em `conversas_whatsapp_chatwoot` (stub); `whatsapp_debounce_imagens` foi
  esvaziada pela própria reivindicação.

## 7. Como repetir

Reativar os dois clones, montar o payload META com `wa_id` sintético e disparar com `setTimeout`
pelo navegador. **Disparar no máximo 2 casos por vez, espaçados**, senão a própria bateria provoca
fila e o resultado mede a fila, não o fluxo — e em horário comercial disputaria vaga com cliente
real. Preferir rodar fora do horário de atendimento.
