# Bateria mista texto+imagem — rodada 6 (25/09/2026)

Estado testado: instrução v1.4 · `Extrai Rota` v4 · nó `Corrige Confianca` novo ·
`Retorno Mensagem` com `includeOtherFields: true`. 20 casos.

## Resultado na planilha

| métrica | valor |
|---|---|
| `contrato_ok` | 20/20 |
| respostas vazias | 0 |
| `intencao` | orcamento_com_receita 10 · pagamento 4 · orcamento_item_nomeado 4 · indefinido 2 |
| `acao` | responder 10 · encaminhar 10 |
| `rota` | atendente 11 · vazio 9 |
| respostas que citam conteúdo da receita | **0** |

## A métrica "0 respostas citam conteúdo" estava errada

Não era defeito. O `Monta Mensagem da Imagem` escreve, literalmente, dentro da
mensagem que o agente recebe:

> "Nunca recite o conteudo da imagem para o cliente e nunca peca que ele digite
> ativos, dosagens ou concentracoes: ler a receita e trabalho da farmacia."

O agente obedeceu em 20/20. A métrica media aderência a uma regra deliberada.

## O que a rodada 6 realmente provou

### 1. A confiança nunca foi o gargalo (diagnóstico anterior estava errado)

Nas 20 execuções, a confiança chegou entre 0,80 e 1,00 — **17 vindas do próprio
modelo de visão** (`confianca_origem: modelo`) e só 3 derivadas pelo novo nó.
A premissa de que a visão *nunca* emite o campo foi generalizada a partir de uma
única execução (316310). O `Corrige Confianca` continua útil como rede, mas não
era ele que destravava nada.

### 2. A classificação por imagem funciona

| classe | n |
|---|---|
| receita_medica | 7 |
| print_produto_medicinal | 4 |
| comprovante_pagamento | 4 |
| formula_papel | 2 |
| outro | 2 |
| (sem classificação) | 1 |

Cinco templates distintos foram acionados corretamente (157 a 340 caracteres cada).

### 3. O `includeOtherFields` funcionou — e mesmo assim não resolveu

`Retorno Mensagem` agora carrega 9 campos, incluindo `classificacao` com
**3.308 caracteres** de JSON estruturado.

Mas o nó do agente tem, como prompt:

```
={{ $json.mensagem }}
```

**Só `mensagem`.** Os outros 8 campos viajam no item e são descartados na porta
do modelo. `includeOtherFields` liberou os campos para os nós *seguintes*, não
para o agente.

## O defeito real: a legenda do cliente não chega ao agente

O `classificacao` contém `legenda_cliente` — o texto que o cliente digitou junto
com o anexo. Em 17 dos 20 casos havia legenda. Em **0 deles** ela aparecia dentro
de `mensagem`.

Caso exemplar (execução 317438):

> "Boa tarde. Tudo bem ? Favor fazer orçamento dos itens 01,02,03 e 06."

A restrição de itens foi lida pela visão, gravada no JSON, e perdida antes do
agente. O atendente abre a conversa sem ela.

Outros exemplos de legenda perdida: pedido de entrega em Maringá no mesmo dia
(317453), "minoxidil de 4 mg 30 cps" nomeado pelo próprio cliente (317448).

## Também verificado: a instrução não conhece os marcadores do ramo imagem

Busca no system message de 20.562 caracteres que está em produção:

| termo | ocorrências |
|---|---|
| `EVENTO DO SISTEMA` | 0 |
| `legenda` | 0 |
| `nota ao atendente` | 0 |
| `prescritor` | 0 |

O prefixo `[EVENTO DO SISTEMA]` é convenção inventada pelo ramo de imagem e nunca
foi explicada ao agente. Ele acertou por inferência.

## Correções propostas (antes da rodada 7)

1. **`Retorno Mensagem`**, campo `mensagem` — anexar legenda e prescritor
   (`retorno-mensagem-expressao.txt`). Ramos de texto e áudio ficam intactos
   porque `classificacao` não existe neles e o try/catch devolve vazio.
2. **Instrução v1.5** — nova seção sobre eventos do sistema, o que fazer com a
   legenda, e o marcador `[[NOTA: ...]]`.
3. **`Extrai Rota` v4.1** — patch aditivo de duas linhas para capturar `nota` e
   gravar `nota_atendente`. A limpeza já é genérica (`/\[\[[^\]]*\]\]/g`), então
   não há risco de o marcador vazar para o cliente.
4. **Planilha** — coluna `nota_atendente` depois de `contrato_ok`.

## Achado de método: a API REST do n8n é acessível do navegador

`fetch('/rest/...', {credentials:'include', headers:{'browser-id': localStorage.getItem('n8n-browserId')}})`
devolve 200. O 401 anterior era falta do header `browser-id`. Os dados de execução
vêm no formato `flatted` e precisam ser reidratados. Isso substitui a leitura pelo
store Pinia e permite varrer lotes inteiros de execuções sem navegar tela a tela.

## Pendências que continuam

- `crm` vazio em *Prescritores x Atendentes* — `acerto_rota` segue sem significado
- `rota_prescritor` ainda não é emitido pelo `Extrai Rota`
- 4 dos 20 casos da amostra são comprovantes de pagamento, não receitas
- fronteira G01 (formas de pagamento = operacional; valor/parcelas/prazo = Financeiro)
