# Rodada 7 — payload e agente na mesma linha (26/09/2026)

Bateria única: cada caso vira uma linha com **as colunas do payload** (o que a
visão leu) **e as colunas do agente** (o que ele fez com isso), lado a lado.
Assim dá para cruzar "quando a leitura falhou, a rota errou junto?".

## Correções da rodada 6, aplicadas

| # | Nó | Mudança |
|---|---|---|
| 1 | `Retorno Mensagem` (Set) | campo `mensagem` de 21 → 562 caracteres: concatena `[LEGENDA DO CLIENTE]` e `[PRESCRITOR IDENTIFICADO]`. Testado contra o payload real da execução 317438: a legenda "Favor fazer orçamento dos itens 01,02,03 e 06" passou a aparecer; 331 → 422 caracteres. Ramo de texto sai idêntico. |
| 2 | `Monica V3.0 - GPT 5.5` | instrução v1.4 → **v1.5**, 20.562 → 22.944 caracteres |
| 3 | `Extrai Rota` (Code) | 88 → **139 linhas** |
| 4 | `Grava Resultado` | aba `rodada-6` → **`rodada-7`** |

O campo `Text` do agente continua `={{ $json.mensagem }}` de propósito.
`includeOtherFields` do `Retorno Mensagem` segue ligado.

## `Extrai Rota` v5 — o que passou a gravar

Lê o payload de volta com `$('Retorno Mensagem').all()[out.length]` — índice
alinhado ao item corrente, sem depender de paired item.

**Payload / leitura (20 colunas novas):** `classe_payload`, `legivel`,
`confianca`, `confianca_origem`, `qualidade_imagem`, `n_itens`, `n_componentes`,
`ativos`, `concentracoes`, `formas`, `quantidades`, `itens_sem_quantidade`,
`comp_sem_concentracao`, `campos_ilegiveis`, `leitura_status`, `controlado`,
`prescritor_payload`, `prescritor_base`, `legenda_cliente`,
`itens_pedidos_legenda`.

**Agente:** as 19 de antes mais `nota_atendente`.

**Rastreio:** `imagem_id` e `idpedido`, para voltar da linha da planilha até a
imagem e a conversa originais.

### Dois campos que exigem explicação

`leitura_status` é ternário, não booleano — um comprovante de pagamento sem
itens não é falha de leitura:

- `receita_medica` / `formula_papel` → `ok` se legível, com itens e todo
  componente com ativo; senão `falha`
- `print_produto_medicinal` → `ok` se tem itens
- demais classes → `nao_aplica`

`prescritor_payload` (lido da imagem) e `prescritor_base` (cruzado no
`Anexa Prescritor`) ficam em colunas separadas de propósito: a divergência entre
os dois é exatamente o que explica erro de rota por prescritor.

`itens_pedidos_legenda` extrai as ordens citadas na legenda. Validado: a legenda
"Favor fazer orçamento dos itens 01,02,03 e 06" produz `01,02,03,06`.

## Amostra

`BATERIA - Mista Texto e Imagem` (`StwS0Xe7bChJLR1y`): **N de 20 → 40**,
`select first 150` → `first 600`, `IDPEDIDO` preservado no `Filtra` e repassado
até o `Injeta`. As legendas já ciclavam (`LEG[k % LEG.length]`).

Não dá para filtrar por classe antes de rodar — a classe só existe depois da
leitura. Com 40 a expectativa é ~18 receitas e fórmulas, e os demais casos
seguem úteis: testam classificação e roteamento, que também entram nesta rodada.

## Planilha

Aba `rodada-7`, gid `576870662`, **47 colunas** em valores estáticos, na ordem:
rastreio → entrada → payload → agente → gabarito manual.

As cinco últimas são de preenchimento humano: `gabarito_itens`,
`gabarito_ativos`, `leitura_avaliacao`, `avaliacao_resposta`, `observacao`.

`atendente_esperado` e `acerto_rota` continuam na planilha mas **seguem sem
significado** enquanto o `crm` de *Prescritores x Atendentes* estiver vazio.

## O que medir

1. `leitura_status` = `ok` entre as receitas — taxa de leitura aproveitável
2. `nota_atendente` preenchida quando `itens_pedidos_legenda` não é vazio
3. cruzamento `leitura_status` × `rota` — leitura ruim derruba a rota?
4. `prescritor_payload` ≠ `prescritor_base` — divergências de cruzamento
5. `contrato_ok` em 100% e zero resposta vazia — não regredir a rodada 6

## Pendências

- `crm` vazio em *Prescritores x Atendentes*
- `rota_prescritor` ainda não emitido
- fronteira G01 (formas de pagamento = operacional; valor/parcelas = Financeiro)
