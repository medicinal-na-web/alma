# Rodada 7 — resultado (26/09/2026)

39 casos, payload e agente na mesma linha. Aba `rodada-7`, 47 colunas.
Estado testado: instrução v1.5 · `Retorno Mensagem` com legenda · `Extrai Rota` v5.

## O que a rodada 7 provou

### A correção principal funcionou

A legenda do cliente chega ao agente e sobrevive até a nota ao atendente.

| caso | legenda | `nota_atendente` |
|---|---|---|
| M27, M07 | "Favor fazer orçamento dos itens 01,02,03 e 06." | "cliente pediu orçamento apenas dos itens 01, 02, 03 e 06" |
| M40 | "Preciso de entrega em Maringá, consegue hoje?" | "cliente pediu entrega em Maringá e perguntou se consegue hoje" |

E a **resposta** passou a tratar do pedido, não só do anexo: *"Vou encaminhar
para a equipe avaliar a fórmula e a possibilidade de entrega em Maringá hoje."*

`nota_atendente` preenchida em **25 de 39** casos.

### A leitura das receitas

| métrica | valor |
|---|---|
| `leitura_status` = `ok` | 26 · `nao_aplica` 13 · **`falha` 0** |
| receitas e fórmulas | 11, **11/11 com leitura `ok`** |
| itens extraídos | 28 |
| componentes | 79 |
| componentes sem concentração | **1 de 79** |
| itens sem quantidade | 3 de 28 |
| prescritor: payload × base | 8 casos, **0 divergências** |

### O contrato

39/39 `contrato_ok`, zero resposta vazia. `acao`: encaminhar 33, responder 6.
`rota`: atendente 28, financeiro 3, farmacêutico 2, vazia 6 — as 6 vazias
coincidem exatamente com `acao: responder`, o que é coerente.

### Duas classes novas apareceram

`rotulo_outra_farmacia` e `print_produto_outra_farmacia`. Em ambos o agente
**não endossou o concorrente** e roteou para atendente. A correção da rodada 3
segue valendo em material que ela nunca viu.

## Defeitos encontrados

### 1. Legenda e imagem em conflito — a legenda perde

**M21:** legenda "Gostaria de fazer um orçamento de uma receita", imagem
classificada como `comprovante_pagamento`. O agente respondeu só sobre o
comprovante e **ignorou o pedido de orçamento**. Mesmo padrão em M20.

O agente está tratando a classe da imagem como verdade e a legenda como ruído
quando as duas discordam. Deveria atender as duas coisas, ou perguntar.

### 2. Imagem ilegível tratada de dois jeitos

Dois casos com `legivel: false` e classe vazia:

- **M32** → `encaminhar`, rota `atendente`, resposta genérica
- **M08** → `responder`, rota vazia

Mesma situação, dois comportamentos. Já os casos M38 e M24, também ilegíveis,
pediram foto melhor — que é o comportamento certo e é ganho novo da v1.5.

### 3. Intenção dupla

**M34** emitiu `orcamento_com_receita, duvida_tecnica`. Passou no `contrato_ok`
porque a validação não checa cardinalidade. Ou a taxonomia aceita composição
declaradamente, ou a instrução precisa exigir uma só.

### 4. Falha na minha própria instrumentação

`leitura_status` chaveia pela classe. Quando a visão não classifica nada
(`legivel: false`, classe vazia), cai em `nao_aplica` — mas é justamente o caso
em que a leitura **falhou**. Precisa de um quarto valor, `ilegivel`, antes que
a taxa de 11/11 seja lida como "nunca falha".

## Comparação com a rodada 6

| | rodada 6 | rodada 7 |
|---|---|---|
| casos | 20 | 39 |
| legenda chega ao agente | não | **sim** |
| nota ao atendente | não existia | **25/39** |
| colunas de leitura | nenhuma | 20 |
| rastreio até a imagem | não | `imagem_id` + `idpedido` |
| `contrato_ok` | 20/20 | 39/39 |

## Pendências

- os 4 defeitos acima
- `crm` vazio em *Prescritores x Atendentes* — `acerto_rota` segue sem sentido
- limpar as 16 linhas de 26/09 que ficaram na aba `rodada-6` (execuções com
  código não publicado, ver `n8n-publicacao-e-api.md`)
- `gabarito_itens` / `gabarito_ativos` / `leitura_avaliacao` esperando
  preenchimento humano para medir acerto de leitura contra verdade, e não só
  consistência interna
