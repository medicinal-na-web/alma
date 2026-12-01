# Rodada 8 — resultado (26/09/2026)

40 casos. Aba `rodada-8`, 48 colunas. Instrução v1.6 · `Extrai Rota` v5.1.

## Os quatro defeitos da rodada 7

| # | defeito | resultado |
|---|---|---|
| 1 | legenda × imagem em conflito | **resolvido** |
| 2 | imagem ilegível com dois comportamentos | **resolvido** |
| 3 | intenção dupla | **resolvido** — `intencao_multipla` em 0 de 40 |
| 4 | `leitura_status` sem `ilegivel` | **resolvido**, e já rendeu achado novo |

### 1 — legenda e imagem discordando

6 casos onde a legenda pedia orçamento e a imagem era outra coisa. Em todos a
resposta tratou das duas coisas.

**M37** — comprovante de pagamento, legenda "Boa tarde faz orçamento":

> "Recebi o comprovante. A equipe vai conferir o pagamento e retornar. Para o
> orçamento, me envie a receita ou o nome da fórmula/produto."
>
> `[[NOTA: cliente também pediu orçamento, mas não informou receita, fórmula ou produto]]`

**M32** — imagem que não era receita, legenda pedindo orçamento de dois ativos
nomeados. A resposta pediu a receita e a nota guardou o pedido literal:
*"cliente pediu orçamento de Dapaglifozina 10mg + Pioglitazona 30mg, com 90
cápsulas"*.

Na rodada 7 esses casos ignoravam a legenda.

### 2 — imagem ilegível

2 casos, **os dois com `acao: responder`, rota vazia e pedido de foto mais
nítida**. Na rodada 7 o mesmo par de situações teve comportamentos diferentes.

### 3 — intenção dupla

`intencao_multipla = true` em **0 de 40**. Nenhuma intenção com vírgula.

## Números gerais

| métrica | rodada 7 | rodada 8 |
|---|---|---|
| casos | 39 | 40 |
| `contrato_ok` | 39/39 | **40/40** |
| resposta vazia | 0 | **0** |
| `nota_atendente` preenchida | 25 | 25 |
| receitas e fórmulas | 11, 11/11 `ok` | 12, **12/12 `ok`** |
| `leitura_status` | ok 26 · n/a 13 | **ok 27 · n/a 10 · ilegivel 2 · falha 1** |
| prescritor: payload × base | 0 divergências | **0 divergências** |
| restrição de itens na nota | 2/2 | **2/2** |

`acao`: encaminhar 32, responder 8. `rota`: atendente 28, financeiro 3,
farmacêutico 1, vazia 8 — as vazias continuam coincidindo com `responder`.

## Defeito novo, visível só por causa da correção 4

**M29** — imagem classificada como `print_produto_medicinal`, `legivel: true`,
mas com **zero itens extraídos**. O novo `leitura_status = falha` pegou.

A resposta foi:

> "Recebi a foto, obrigado! A equipe vai localizar o produto e retornar ainda
> hoje com o valor."

O agente promete localizar um produto que a visão não identificou. É o mesmo
padrão do "a equipe vai conferir" sobre imagem ilegível — a regra da v1.6 cobriu
o caso `legivel: false`, mas não o caso "legível e mesmo assim sem itens".

**Correção para a v1.7:** a regra não deve chavear por `legivel`, e sim por
"houve conteúdo aproveitável". Rótulo sem item extraído deve pedir uma foto que
mostre o nome do produto, não prometer localizá-lo.

## Outro ponto para olhar

`comp_sem_concentracao` subiu de 1/79 para **6/87**. Amostra diferente, então
não é necessariamente regressão — mas vale conferir se são produtos de prateleira
com nome comercial (que legitimamente não têm concentração) ou fórmulas em que a
leitura falhou.

## Achado de método: dá para executar a bateria pela API

O botão *Execute workflow* falhou em 5 de 8 tentativas pelo navegador. O
endpoint resolve:

```js
POST /rest/workflows/<id>/run
body: { workflowData: {id, name, nodes, connections, settings, active, pinData},
        startNodes: [], runData: {}, triggerToStartFrom: { name: 'Start' } }
```

Sem `triggerToStartFrom` devolve 400 com a mensagem exata do que falta. Com ele,
200 e o `executionId`. Fim do clique manual.

## Pendências

- o defeito M29 (rótulo legível sem itens)
- `crm` vazio em *Prescritores x Atendentes*
- limpar as 16 linhas de 26/09 na aba `rodada-6`
- `gabarito_itens` / `gabarito_ativos` / `leitura_avaliacao` aguardando
  preenchimento humano — sem eles o 12/12 mede consistência, não correção
