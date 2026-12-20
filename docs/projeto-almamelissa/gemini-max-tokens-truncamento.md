# Defeito: `maxOutputTokens` e o truncamento do JSON no Gemini

Data: 28/09/2026 · Nó `Analisa Imagem Gemini` · Workflow `BATERIA - Sandbox Monica`

## O defeito

`gemini-3.1-pro-preview` é um modelo de **raciocínio**. Os tokens de pensamento saem do
**mesmo orçamento** de `maxOutputTokens`. Configurado em **4000**, em parte dos casos o
raciocínio consome quase tudo e o JSON da visão sai **cortado no meio**.

### Prova

| Execução | Imagem | `finishReason` | Tamanho do JSON | Tempo | `classe_payload` |
|---|---|---|---|---|---|
| 321768 | 1472717 | **MAX_TOKENS** | **497 chars** (cortado em `"recebed`) | 30,3 s | *(vazio)* |
| 321767 | 1472714 | STOP | 1.689 chars | 10,2 s | `outro` |
| 321781 | 1472718 | STOP | 3.144 chars | 11,4 s | `print_orcamento_medicinal` |

O caso truncado levou **3× mais tempo** que os bons — assinatura de raciocínio consumindo
o orçamento antes de emitir a saída.

### Cadeia de consequências

JSON inválido → `Corrige Confianca` não extrai nada (sai só com `content`, sem `_confianca`)
→ `classe_payload` vazio → agente responde *"Recebi a imagem, mas não consegui identificar…"*.

## Tamanho do estrago na bateria de 28/09 15:25

Nos primeiros 205 casos gravados:

| | Classificação vazia |
|---|---|
| Gemini (rodada em curso) | **84 / 205 — 41%** |
| gpt-4o (rodada 11) | 13 / 205 — 6% |

## Por que NÃO se pode concluir "o Gemini lê pior"

A leitura parcial pareada por `imagem_id`, nos 28 casos de receita:

| | `leitura_status = ok` |
|---|---|
| gpt-4o | 27 |
| Gemini | 14 |

Discordâncias: 13 a favor do gpt-4o, **0** a favor do Gemini. Parece devastador —
**mas 11 dos 13 são payload truncado**, com `legivel: FALSE`, `classe` vazia e
`qualidade_imagem` vazia. Isso é falha de configuração, não de leitura.

**Medir isso seria medir o meu erro, não o modelo.** A comparação só vale depois da correção.

Os outros 2 discordantes são divergência real de classificação: o Gemini chamou de
`print_orcamento` o que o gpt-4o chamou de `formula_papel` / `receita_medica`.

## Correção

1. Subir `maxOutputTokens` de 4000 para **32000** (o nó `googleGemini` expõe esse parâmetro
   na coleção `options` para `resource: image`, `operation: analyze`).
2. Rodar novamente, **em aba nova**.
3. Validar antes do lote: conferir que `finishReason` é `STOP` em ~20 casos seguidos,
   e que a taxa de `classe_payload` vazia volta ao patamar do gpt-4o (~6%).

Alternativa: usar um modelo sem raciocínio, ou um `flash`, que gasta menos tokens pensando.
Custa menos, mas muda a hipótese que se quer testar.

## Lição

Ao trocar de modelo, **`finishReason` é a primeira coisa a instrumentar**. O sintoma visível
era "classificação vazia", que parece falha de leitura; a causa era orçamento de tokens.
Um lote de 8 horas teria produzido uma conclusão errada e confiante sobre qualidade de modelo.

Vale como regra: **antes de qualquer lote longo com modelo novo, checar `finishReason` numa
amostra.** Um `MAX_TOKENS` silencioso não aparece como erro em lugar nenhum — o workflow
termina em `success`.
