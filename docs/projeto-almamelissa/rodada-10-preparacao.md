# Rodada 10 — preparação (28/09/2026)

Três ajustes no rascunho do `BATERIA - Sandbox Monica`. **Falta publicar.**

## 1. Guarda de código para anexo sem conteúdo

O M29 (rodada 8) e o M86 (rodada 9) são o mesmo defeito: imagem legível, zero
itens extraídos, e o agente prometendo *"a equipe vai localizar o produto e
retornar com o valor"*. Duas versões de instrução tentaram proibir e as duas
vazaram.

**Conclusão: não é problema de prompt.** O campo `mensagem` do `Retorno Mensagem`
passou a anexar, quando o anexo não rendeu nada aproveitável:

```
[RESTRICAO DO SISTEMA] Nada de aproveitavel foi identificado neste anexo.
E PROIBIDO prometer localizar, conferir, orcar ou retornar com valor.
Peca ao cliente o nome do produto ou uma foto legivel.
```

Dispara quando `legivel === false`, **ou** quando a classe implica conteúdo
(receita, fórmula, rótulo próprio ou de concorrente) e `itens` está vazio.

Testado antes de aplicar, contra payloads reais da rodada 9:

| caso | antes | depois | restrição |
|---|---|---|---|
| M86 (`falha`) | 331 | 531 | **sim** |
| M99 (`ok`) | 439 | 547 | não |
| texto puro | inalterado | inalterado | não |

## 2. `[[ATENDENTE: ...]]` — a porta que eu tinha fechado

Correção de rumo, apontada pelo Ricardo: **a ferramenta já existe**. O
`Roteamento - Prescritores` devolve os 76 prescritores com o atendente de cada
um, e o agente a chamou em 29 dos 100 casos da rodada 9.

O problema nunca foi acesso ao dado. Foi que na rodada 2 eu classifiquei "rota
com nome de pessoa" como defeito e construí a validação de vocabulário que só
aceita `atendente`, `alcada`, `farmaceutico`, `expedicao`, `financeiro`. O agente
consultava, recebia "Maria Carolina", e não tinha onde colocar — nome de pessoa
virava `fora_da_lista` e derrubava o `contrato_ok`.

**A proposta anterior (acrescentar um nó de planilha no fluxo) era desnecessária.**

### O que foi feito

**Instrução v1.8** (27.138 caracteres, era 25.883): nova seção mandando consultar
a ferramenta sempre que houver `[PRESCRITOR IDENTIFICADO]` e responder em
marcador próprio, separado da rota:

```
[[ATENDENTE: Maria Carolina]]
[[ATENDENTE: nao_encontrado]]   ← quando não estiver na lista
```

Com a regra explícita de não chutar o mais parecido.

**`Extrai Rota` v5.3** (158 linhas): captura o marcador em `rota_prescritor` e
classifica em `atendente_status` — `valido` (bate com um dos 6 atendentes
conhecidos), `nao_encontrado`, `fora_da_lista` ou `ausente`.

**O `contrato_ok` não foi tocado.** `atendente_status` mede, não reprova — se
virasse critério de contrato, a comparação com as rodadas anteriores quebrava.

A `ROTA` continua sendo o setor, com o mesmo significado de sempre.

## 3. Planilha

Aba **`rodada-10`**, gid `1749794917`, **50 colunas**: as 48 da rodada 9 mais
`rota_prescritor` e `atendente_status`, logo após `prescritor_base`.
`Grava Resultado` já aponta para ela.

## Falta decidir: composição da amostra

A rodada 9 mostrou que **texto puro é o ramo mais rico**: 11 intenções distintas
e o único a produzir `escalar`, contra um ramo de anexo que quase só diz "segue
um documento". Mas os casos de texto são 46 fixos, e 7 se perderam no crash.

Três caminhos:

1. **Mais texto**: montar amostra nova de aberturas do FC0M200. Mede o agente
   onde ele realmente decide, mas dá trabalho de montar.
2. **Repetir a rodada 9**: 100 anexo + 46 texto. Comparação limpa, mede se a
   guarda do item 1 resolveu.
3. **Só os 7 perdidos**: barato, mas não testa a guarda, que só atua com anexo.

## O que medir

| o que | esperado |
|---|---|
| `leitura_status = falha` ou `ilegivel` | **zero** promessas de localizar/conferir/orçar |
| `rota_prescritor` | preenchido nos casos com prescritor identificado |
| `atendente_status` | `valido` na maioria; `fora_da_lista` denuncia invenção |
| `contrato_ok` · resposta vazia | 100% · 0 — sem regressão |

Cuidado que continua valendo: conferir `rota_prescritor` contra a mesma planilha
é circular. Gabarito de verdade é quem atendeu a conversa em produção (FC0M200).
