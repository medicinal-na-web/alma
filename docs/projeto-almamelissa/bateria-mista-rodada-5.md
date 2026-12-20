# Bateria mista texto + imagem — rodada 5

**Data:** 25/09/2026 · **20 casos** · receita real do banco de imagens + legenda real pareada
**Registro:** aba `rodada-5-mista` · **Prompt:** v1.4 · **Extrai Rota:** v4

---

## A pergunta de regressão: respondida, e o ramo passou

`contrato_ok = TRUE` em **20/20**. Zero respostas vazias. Todos os 20 com anexo processado.

O contrato de marcadores `[[INTENCAO]] [[ACAO]] [[ROTA]]` **sobrevive quando a entrada é
uma foto**. As quatro mudanças de prompt entre a v1.1 e a v1.4 não quebraram o ramo de
visão. Era a dúvida que motivou a bateria, e está fechada.

---

## O sintoma: nenhuma resposta usa a receita

Nenhuma das 20 respostas menciona um único dado da receita. Todas são variações de recibo
genérico:

> "Recebemos sua receita. A equipe vai conferir e retornamos ainda hoje com o orçamento."
> "Recebi a imagem. A equipe vai conferir e te retorna por aqui."

Os três casos **M-parcial** são os que mostram o custo: as legendas diziam "orçar os itens
01, 02, 03 e 06", "apenas a T3" e "90 saches". Nenhuma restrição apareceu na resposta nem
foi repassada. Encaminhada assim, a equipe orça a receita inteira.

Os dois casos **M-recompra** viraram `orcamento_com_receita` em vez de `recompra`. E os
dois **sem legenda** produziram respostas do mesmo tipo dos com legenda.

## Achado de amostra: 4 dos 20 anexos eram comprovante

`intencao = pagamento` em 4 casos, identificados corretamente e sem prometer confirmação
de pagamento. O filtro `IDTIPOANEXOWEB = 2` pega anexo em geral, não receita — coerente
com a medição antiga de que só 1 em cada 4 anexos é receita.

**M01** é o conflito: legenda pedindo orçamento sobre imagem de comprovante. A agente
seguiu a imagem.

---

## Correção de uma afirmação minha

Eu disse que esta bateria faria o `rota_prescritor` sair preenchido. **O campo não
existe** — ficou no `registro-bateria-v3.js`, abandonado quando descobri a topologia real.
O `Anexa Prescritor` roda, mas nada do que ele calcula é registrado. `rota` só tem
`atendente` (11) ou vazio (9).

---

## CAUSA RAIZ — encontrada na execução 316310

A hipótese que eu levantei (a instrução estar suprimindo a extração) **estava errada**.
O rastreamento nó a nó da execução 316310, caso **M20**, mostra outra coisa.

### O que sobrevive em cada etapa

| nó | saída | tamanho |
|---|---|---|
| `Analyze image` | JSON da visão | — |
| `Normaliza Visao` | `content` | **3.129 caracteres** |
| `Monta Mensagem da Imagem` | `mensagem` + `classificacao` + 5 campos | 340 + **1.835** |
| `Anexa Prescritor` | os mesmos 7 campos | 340 + 1.835 |
| `Retorno Mensagem` | **só `mensagem`** | **340** |

O `Retorno Mensagem` é um nó Set com *Include Other Input Fields* desligado e um único
campo mapeado. **Os 1.835 caracteres da extração são descartados no último passo antes do
agente.**

### E o que são esses 340 caracteres

> "[EVENTO DO SISTEMA] O cliente enviou uma imagem e não foi possível identificar o
> conteúdo com segurança. Confirme o recebimento, diga que a equipe vai conferir e que
> você retorna ainda hoje. Nunca recite o conteúdo da imagem para o cliente e nunca peça
> que ele digite ativos, dosagens ou concentrações: ler a receita é trabalho da farmácia."

É o **ramo de fallback** do `Monta Mensagem da Imagem`. A agente respondeu genericamente
porque foi instruída a isso — não pela v1.4, mas pelo próprio fluxo.

### Por que o fallback disparou, se a extração funcionou

Os metadados da mesma execução:

| campo | valor |
|---|---|
| `legivel` | **true** |
| `documento.qualidade_imagem` | **boa** |
| `documento.tipo` | `print_orcamento` |
| `intencao` | `orcamento_novo` |
| `itens` | **2 extraídos** |
| `legenda_cliente` | **capturada corretamente** |
| **`confianca`** | **0** |

A extração deu certo em tudo. Só a `confianca` veio **0** — e é ela que o
`Monta Mensagem da Imagem` usa como porteiro.

### A origem do zero

| etapa | `confianca` |
|---|---|
| `Analyze image` (saída crua) | **campo ausente** |
| `Normaliza Visao` | **0** |
| `Monta Mensagem da Imagem` | 0 → dispara fallback |

O modelo de visão **não emitiu** o campo `confianca` — é um entre dezenas do schema 2.2.
O `Normaliza Visao` preencheu a ausência com `0`, que parece um default seguro e é o pior
valor possível: transforma "não informou" em "não confio".

### A cadeia completa

1. A visão extrai a receita corretamente, mas omite `confianca`
2. `Normaliza Visao` preenche o ausente com `0`
3. `Monta Mensagem da Imagem` lê 0 e emite o fallback de 340 caracteres
4. `Retorno Mensagem` descarta os 1.835 caracteres de extração
5. A agente responde genericamente — **corretamente, dado o que recebeu**

Um campo faltando, defaultado para zero, anula todo o trabalho de extração a jusante.

### Correções, em ordem de esforço

1. **`Normaliza Visao`**: ausência de `confianca` não pode virar `0`. Ou default neutro
   (0.7), ou derivar de `legivel` + `qualidade_imagem`, ou usar `null` e fazer o porteiro
   ignorar nulo.
2. **`Monta Mensagem da Imagem`**: usar `legivel` como porteiro primário; `confianca` só
   como desempate quando existir.
3. **`Retorno Mensagem`**: ligar *Include Other Input Fields*, ou mapear `classificacao`
   junto. Sem isso, a nota ao atendente nunca poderá carregar itens, restrição de legenda
   ou prescritor.
4. **Prompt da visão**: tornar `confianca` obrigatório na resposta.

A ordem importa: o item 1 sozinho já deve fazer os 20 casos saírem do fallback, e aí dá
para medir de novo antes de mexer em mais nada.

### Revisão do que eu havia concluído

- "A instrução v1.4 pode estar suprimindo a extração" — **errado**. A instrução não foi
  consultada nesses casos; o fluxo entregou uma ordem direta e ela obedeceu.
- "A legenda não está sendo usada" — **parcialmente errado**. A legenda **é capturada**,
  em `legenda_cliente`, corretamente. Ela morre junto com o resto da extração no
  `Retorno Mensagem`.
