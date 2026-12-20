# FC0M200 — origem da mensagem, marcador de conversa e turno de abertura

**Data:** 24/09/2026
**Fonte:** produção, via MCP Firebird (leitura)
**Amostra em escala:** `IDPEDIDO` 1131000–1133000 = **2.001 conversas**

---

## 1. O que identifica cliente e atendente

**`IDCANALCRIACAO` é o marcador de origem.**

| valor | origem | volume (3 dias) |
|---|---|---|
| **10** | **cliente** | 13.786 |
| **1** | **farmácia** (sistema + template + humano) | 16.197 |
| 8 | raro, não identificado | 60 |

A prova é o vocabulário, não a proporção. Canal 10 em 23/09: `**Anexo**` 756x,
"Bom dia" 145x, "Sim" 94x, "Boa tarde" 92x, "Ok" 61x, "Obrigada" 51x, "Oi" 50x.
Canal 1 no mesmo dia: "Acesse o link para visualizar os dados do seu orçamento" 542x,
"Segue o orçamento solicitado" 155x, "Olá! Somos da Medicinal" 54x.

## 2. Colunas que NÃO servem

| coluna | valor observado | conclusão |
|---|---|---|
| `CDFUNOP` | **sempre nulo** | não marca origem — nunca marcou |
| `IDTIPOMENSAGEM` | sempre 1 | morta |
| `ACK` | sempre 0 | morta |
| `FLAGLIDO` | sempre 'S' | morta |
| `IDANEXO` | sempre nulo | anexo é identificado pelo **texto** `**Anexo**` |

**Erro corrigido:** medições anteriores usavam `where CDFUNOP is null` achando que
filtravam o cliente. O filtro nunca excluiu uma linha; todo o recorte vinha do
`IDCANALCRIACAO = 10` sozinho. A distribuição de junho (386.743 pares, 57,6% até 3min)
foi calculada pulando por cima das falas da farmácia e está **descartada**.

## 3. Colunas úteis

- **`ID`** — PK sequencial global. É a ordenação correta; `DTMSG + HRMSG` empata.
- **`ORDEM_CRM`** — sequência global crescente, acompanha o `ID`.
- **`IDPEDIDO`** — **identificador da conversa**, sequencial (1131978, 1131979, …).

## 4. Marcador de início de conversa

```
Um novo atendimento canal WhatsApp foi iniciado.
```

Canal 1, **644/dia**, uma ocorrência por `IDPEDIDO`, gravado no mesmo segundo da
primeira mensagem do cliente. Marcador **determinístico** de abertura.
Variante: `Um novo atendimento canal Balcão foi iniciado.` (31/dia).

**Armadilha:** o evento é canal 1. Tratar "canal 1 = atendente" faz toda primeira
mensagem do cliente parecer resposta a um atendente.

## 5. Composição do canal 1

| natureza | exemplo | qtd/dia |
|---|---|---|
| evento de sistema | "Um novo atendimento canal WhatsApp foi iniciado." | 644 |
| template | "Chegou a hora de pedir sua contribuição para EVOLUIR…" | 545 |
| template | "Acesse o link para visualizar os dados do seu orçamento…" | 542 |
| anexo da farmácia | `**Anexo**` | 214 |
| template | "Segue o orçamento solicitado." | 155 |
| humano | assina `*NOME.SOBRENOME*` ao final | — |

## 6. Turno de abertura — regra

**Turno de abertura = mensagens canal 10 entre o marcador de sistema e a primeira
mensagem canal 1 seguinte** (template ou humana, tanto faz).

Implementação: soma acumulada de mensagens canal 1 por `IDPEDIDO` ordenada por `ID`;
o turno de abertura são as linhas canal 10 com acumulado = 1.

## 7. Medição em escala — 2.001 conversas

**451 conversas (22,5%) abrem sem nenhuma mensagem do cliente** — iniciadas pela
farmácia (receita encaminhada pelo prescritor, retorno ativo). É um padrão próprio.
As 1.550 restantes têm turno de abertura mensurável.

### Quantidade de mensagens no turno de abertura

| msgs | conversas | % |
|---|---|---|
| 1 | 433 | 27,9% |
| 2 | 425 | 27,4% |
| 3 | 369 | 23,8% |
| 4 | 164 | 10,6% |
| 5–6 | 122 | 7,9% |
| 7–10 | 35 | 2,3% |
| 11+ | 2 | 0,1% |

**72,1% das aberturas têm 2 ou mais mensagens.** Abertura de uma mensagem só é minoria.

### Anexo no turno de abertura

**615 de 1.550 (39,7%)** trazem pelo menos um anexo já na abertura: 476 com um,
102 com dois, 37 com três ou mais.

### Intervalo máximo entre mensagens da abertura

Métrica correta para um agregador com debounce (reinicia a cada mensagem nova).
Base: as 1.117 aberturas com 2+ mensagens.

| maior intervalo | conversas | % | acum | % sobre as 1.550 |
|---|---|---|---|---|
| até 8s | 183 | 16,4% | 16,4% | 39,7% |
| 9–15s | 151 | 13,5% | 29,9% | 49,5% |
| 16–30s | 253 | 22,6% | 52,6% | 65,8% |
| 31–60s | 220 | 19,7% | 72,2% | 80,0% |
| 61–180s | 164 | 14,7% | 86,9% | **90,6%** |
| acima de 180s | 146 | 13,1% | 100% | 100% |

## 8. Consequência: a janela de 8 segundos fragmenta 60% das aberturas

O agregador em produção espera **8 segundos**. Dos turnos de abertura com 2+
mensagens, só **16,4%** terminam dentro desse intervalo. Somando as aberturas de
mensagem única (que não sofrem fragmentação), a janela de 8s trata corretamente
**39,7%** das aberturas — **60,3% chegam à agente pela metade**.

| janela | aberturas tratadas inteiras |
|---|---|
| 8s (atual) | 39,7% |
| 30s | 65,8% |
| 60s | 80,0% |
| **180s** | **90,6%** |

**Recomendação: 3 minutos.** Sobe de 39,7% para 90,6% e está alinhado com o corte já
observado na amostra qualitativa (nenhuma rajada de abertura passou de 2m25s; quando o
cliente desiste e volta, o intervalo é 1h18 ou 8h55 — duas ordens de grandeza acima).

## 9. Tempo de resposta humana — baseline da Monica

Marcador 03:05 → resposta 11:45. 04:38 → 11:37. 09:24 → 11:38. 09:57 → 11:41.
Tudo que entra da madrugada até ~10h é respondido em bloco entre **11h37 e 12h00**.
É o buraco que a Monica cobre, e dá um baseline mensurável de ganho.

## 10. Contaminações a tratar antes da bateria

**Confirmação de Pagamento no canal do cliente.** 5 de 20 conversas da amostra
qualitativa têm, no canal 10, `Número: 0031 - 10672858 | Confirmação de Pagamento
\nIdentificamos a r…` com numeração sequencial. Mensagem automática gravada como fala
do cliente. A Monica vai interpretá-la como tal.

**Resposta com citação.** O reply-com-citação do WhatsApp grava o texto da farmácia
inteiro no canal 10 ("Segue o orçamento solicitado.", "Já possui cadastro com a gente?").

**Conversa iniciada pela farmácia.** 22,5% do total. Abertura com zero mensagem de
cliente; precisa de tratamento próprio na bateria.

## 11. Pendências

- Classificar as 1.550 aberturas nos 9 padrões documentados
- Identificar o canal 8
- Investigar a origem da mensagem "Confirmação de Pagamento" no canal 10
- Levar a janela do agregador de 8s para 180s no fluxo de produção
