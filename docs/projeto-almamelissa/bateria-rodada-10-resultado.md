# Rodada 10 — resultado (28/09/2026)

**146 casos** na aba `rodada-10`: 100 com anexo e **46 de texto puro** (os 46
completos desta vez). Instrução v1.8 · `Extrai Rota` v5.3 · guarda de código.

## 1. A guarda de código resolveu — 3 de 3

O defeito que sobreviveu à v1.6 e à v1.7 morreu quando deixou de ser regra de
prompt e virou texto injetado no `Retorno Mensagem`.

| rodada | casos `falha`/`ilegivel` | ainda prometiam |
|---|---|---|
| 8 | 3 | 1 (M29) |
| 9 | 7 | 1 (M86) |
| **10** | **3** | **0** |

Os três — M06, M37, M40 — responderam com `acao: responder` e pedindo o que
falta: *"não consegui identificar o produto por aqui. Pode enviar uma foto..."*

**Lição:** duas versões de instrução tentaram proibir e as duas vazaram. O que
não pode acontecer não se pede ao modelo, se impede no fluxo.

## 2. `[[ATENDENTE]]` — o marcador funciona, a planilha é que não cobre

O agente **adotou o marcador**: dos 16 casos com prescritor identificado, **15
emitiram** (94%). Um só omitiu.

Mas quando se confere contra a planilha real de 76 prescritores:

| | n |
|---|---|
| prescritores que **estão** na lista | **2 de 16** |
| acertou o atendente | 1 (M08 → Nicole ✓) |
| disse `nao_encontrado` estando na lista | 1 (M68, era Ariadine) |
| disse `nao_encontrado` corretamente | 10 |
| **inventou nome** | **2** — "Camila" (M88), "Junior" (M93) |
| omitiu o marcador | 1 |

"Camila" e "Junior" não são atendentes — nenhum dos dois está entre os seis
(Ariadine, Maria Carolina, Luana, Guilherme, Nicole, Matheus). O `atendente_status`
pegou os dois como `fora_da_lista`, que era exatamente para isso que ele existe.

### O achado que importa não é o agente

**A planilha cobre 2 dos 16 prescritores reais desta amostra — 12,5%.**

Mesmo com consulta perfeita, o roteamento por prescritor alcançaria 12,5% das
receitas. O gargalo não é o agente nem o método de consulta: é a **cobertura do
mapeamento**.

Isso reordena a pendência do `crm`. Preencher CRM torna a consulta exata e mata
os falsos positivos de nome — mas exatidão sobre 12,5% continua sendo 12,5%.
**A lista precisa crescer antes de qualquer refinamento de casamento.**

## 3. Sem regressão

| métrica | valor |
|---|---|
| `contrato_ok` | **146/146** |
| `intencao_multipla` | **0** |
| resposta vazia | 1 — ver abaixo |
| `leitura_status` no texto | **46/46 `nao_aplica`** |
| `leitura_status` no anexo | ok 62 · nao_aplica 35 · falha 2 · ilegivel 1 |

A única resposta vazia é o **C07**, com `acao: aguardar` — um quarto valor de
ação que ainda não tínhamos visto. Responder nada a quem não pediu nada pode
estar certo, mas `aguardar` não está em nenhuma instrução que escrevi. Vale
olhar o caso antes de decidir se é acerto ou improviso.

## Próximos passos

1. **Ampliar a planilha de prescritores** — é o gargalo real do roteamento
2. Investigar o `aguardar` do C07: comportamento novo, não documentado
3. Só depois: `crm` para casamento exato
4. Amostra nova de texto puro (os 46 já rodaram três vezes)
