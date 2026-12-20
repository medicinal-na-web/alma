# Teste dirigido — os 24 casos que uma troca de modelo pode consertar

Data: 29/09/2026 · **Concluído**

## Resultado

23 dos 24 casos rodados com `gemini-3.8-flash` (todos eram `leitura_status = falha` no gpt-4o
por definição do conjunto). `finishReason: STOP` em **23 de 23** — nenhum truncamento.

| Resultado com flash | Casos |
|---|---|
| **Consertou** (`leitura_status = ok`) | **7** |
| Continua falhando | 7 |
| Reclassificou para `outro` / vazio (`nao_aplica`) | 9 |

Os 7 consertos extraíram **13 itens** no total (a maioria 1 item; um com 4, um com 2, e a
receita M20/`1474057` com 2).

### Ganho no corpus inteiro

7 casos consertados em 799 = **menos de 1%**.

### A prévia de 5 casos era otimista

A amostra de 5 (rodada por acaso na noite de 28/09) mostrou 3 consertos — 60%. O teste
completo deu **30%**. Sorte de amostra pequena. Foi certo rodar os 24.

## O achado que pode mudar a conta

**9 dos 23 o flash reclassificou como `outro`** — ou seja, decidiu que a imagem não é produto
nem receita. Nesses casos não há item a extrair, e `leitura_status` vira `nao_aplica`.

Isso é ambíguo e **não dá para resolver sem olhar as imagens**:

- Se o flash estiver **certo**, essas 9 imagens nunca foram "modelo errou" — foram
  **classificação errada do gpt-4o**. O conjunto endereçável real seria ~14, e o flash teria
  consertado 7 de 14 = **50%**.
- Se o flash estiver **errado**, ele piorou: trocou uma falha honesta por uma classificação
  incorreta que some do radar (`nao_aplica` não conta como falha em lugar nenhum).

**Pedido concreto:** olhar essas 9 imagens e dizer se são foto de produto/rótulo ou não.
São 9 imagens, e a resposta decide se o ganho do flash é 30% ou 50% do conjunto endereçável.

## Contraste com a comparação geral (107 casos pareados)

| | Gemini flash | gpt-4o |
|---|---|---|
| Classificação vazia | 0 | 5 |
| Receitas com `leitura_status = ok` | 12 de 13 | 12 de 13 |
| Itens extraídos (total) | 172 | 154 |
| Classe idêntica | 85 de 107 (79%) |

Na leitura de receita, **empate exato**. O flash não é pior; é marginalmente diferente.

## Conclusão estratégica

O teto da troca de modelo era 24 casos em 799 (3%). Medido: **7 consertos, <1% do corpus** —
podendo chegar a ~1,8% se as 9 reclassificações estiverem certas e o denominador cair para 14.

**O gargalo não é o modelo. É a captura.** ~70% dos problemas de leitura são foto torta,
escura ou cortada, e nenhum modelo resolve isso. O próximo investimento com retorno real é
orientar o cliente a fotografar melhor — não trocar de IA.

## Nota metodológica reforçada

Esta rodada **reatribuiu os rótulos M01–M23** para as mesmas imagens que na rodada 11 eram
M187, M188, M193… Terceira confirmação de que **`caso` não é chave entre rodadas — só
`imagem_id` é**. A análise foi feita inteira sobre `imagem_id`.

## Ganho operacional de lambuja

Trocar a faixa do SQL (`a.ID < 1474204`) por uma lista explícita `a.ID in (24 ids)` fez a
consulta que antes travava 5 minutos (e uma vez derrubou o worker) responder em **24 segundos**.
Para testes dirigidos, sempre usar lista de IDs no SQL em vez de varrer 4.000 blobs.

## Estado do workflow

**Revertido.** `Seleciona Amostra` voltou para `a.ID < 1474204`; `Filtra` voltou para
`return out;` (18 linhas). O `BATERIA - Mista` está como estava antes do teste.

Os 24 resultados ficaram na aba `rodada-12-gemini`, junto com os 107 de 28/09 — separáveis por
`ts` e pela lista de `imagem_id`. Cinco imagens aparecem duas vezes (rodaram nas duas), o que
serve como medida de repetibilidade do mesmo modelo.
