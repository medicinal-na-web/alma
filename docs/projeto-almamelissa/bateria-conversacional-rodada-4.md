# Bateria conversacional — rodada 4

**Data:** 25/09/2026 · **Base:** os mesmos 46 turnos de abertura
**Registro:** aba `rodada-4` · **Mudança testada:** instrução **v1.4** (só prompt)

---

## Resultado: os três defeitos da rodada 3 fechados

### Escalada muda — zero casos

**`resposta_agente` vazia: 0 de 46.** Era 9 nas rodadas 2 e 3.

| caso | rodada 3 | rodada 4 |
|---|---|---|
| D04 (remédio não chegou) | escalar, **vazio** | escalar/atendente — *"Entendi. Vou acionar um colega para verificar a entrega e assumir seu atendimento agora, um momento."* |
| D09 (reclamação de sabor) | escalar, **vazio** | escalar/atendente — *"Sinto muito pela experiência ruim com os sabores…"* |
| D01 (entrega) | escalar, **vazio** | escalar/expedicao — *"Entendi. Vou acionar um colega para verificar essa entrega, um momento."* |

O cliente passa a saber que foi ouvido. E a escalada continua acontecendo — o que mudou
foi deixar de ser silenciosa, não deixar de escalar.

### Escalada larga demais — corrigida onde devia

| caso | rodada 3 | rodada 4 |
|---|---|---|
| B02 (lista de fórmula) | escalar, vazio | **encaminhar/atendente** — "Recebi a fórmula sem ômega 3. Vou direcionar para um atendente seguir com seu orçamento." |
| B08 (ativo de prescrição) | escalar, vazio | **encaminhar/farmaceutico** — "Para seguir com itens de prescrição, preciso da foto da receita completa. Vou direcionar ao farmacêutico." |
| D08 (disponibilidade) | escalar, vazio | **encaminhar/farmaceutico** — "Vou confirmar com a equipe técnica se trabalhamos com ProGo." |

B08 é o caso que melhor mostra o efeito: ele pede a receita **e** escolhe o papel certo,
que é exatamente o que a regra "não escale, peça a receita e encaminhe ao farmacêutico"
descreveu. A regressão da rodada 3 foi revertida.

Distribuição de ação: `responder` 20 · `encaminhar` 19 · `escalar` 7
(rodada 3: 22 · 15 · 9). Escalada caiu de 9 para 7 e encaminhamento subiu de 15 para 19 —
o deslocamento foi na direção certa.

`farmaceutico` como destino subiu de 2 para 7.

### `orcamento_sem_item` — código novo em uso

4 casos classificados com ele. `indefinido` caiu de **3 para 1**.

---

## Estado consolidado das quatro rodadas

| | r1 | r2 | r3 | r4 |
|---|---|---|---|---|
| contrato legível | não | 46/46 | 46/46 | **46/46** |
| dose implausível detectada | não | sim | sim | **sim** |
| abandono escalado | não | sim | sim | **sim** |
| vocabulário de rota | — | 11 valores | 5 valores | **5 valores** |
| nome próprio como rota | — | 3 | 0 | **0** |
| `rota_invalida` | — | — | 0 | **0** |
| anexo ausente detectado | sim | não | sim | **sim** |
| origem de tráfego | não | parcial | sim | **sim** |
| resposta vazia ao cliente | 0 | 9 | 9 | **0** |
| `indefinido` | — | 2 | 3 | **1** |

---

## O que permanece aberto

**O ramo de imagem não foi testado desde a v1.1.** As quatro rodadas usaram
`Anexos: []` — só texto. Dez nós do sandbox nunca executaram: `Anexo em Binario`,
`Analyze image`, `Normaliza Visao`, `Anexa Prescritor`, `Roteamento - Prescritores`,
`Extrai Texto PDF`, `Modelo PDF`, entre outros. Três mudanças de prompt depois, não se
sabe se o contrato de marcadores sobrevive quando a entrada é uma foto.

É por isso que `rota` fica vazia em 20 dos 46: **roteamento por prescritor depende de
CRM+UF, que só sai da imagem.**

**`acerto_rota` segue em `SEM_ESPERADO` nos 46.** Só vira `OK`/`DIVERGENTE` com
`AtendenteEsperado` no payload, o que exige a coluna `crm` preenchida em
*Prescritores x Atendentes*. Enquanto isso não acontece, medimos se ela escolhe **uma**
rota, não se escolhe a rota **certa**.

**G01 (consultório pedindo Pix)** segue como `pagamento` / `responder`, conforme o
critério que adotei na v1.3: informar meios de pagamento aceitos é operacional; valor,
parcelamento e prazo são do Financeiro. Decisão em aberto para revisão.

**Próximo passo:** bateria mista — texto + imagem no mesmo payload. Deixou de ser "o
grupo que falta" (39,7% do real) e virou **teste de regressão obrigatório** do ramo de
visão.
