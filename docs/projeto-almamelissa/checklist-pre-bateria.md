# Checklist pré-bateria — o que conferir antes de gastar 8 horas

Data: 28/09/2026 · Escrito depois de duas baterias perdidas no mesmo dia

## Por que esta lista existe

Duas baterias foram desperdiçadas em 28/09 por defeitos **invisíveis**: o workflow termina em
`success`, a planilha enche, e o resultado parece qualidade de modelo quando é configuração.

## O que está comparável com a rodada 11 (gpt-4o) ✅

| Item | Estado |
|---|---|
| Instrução do agente | 27.138 chars = **v1.8, inalterada** |
| `Extrai Rota` | 158 linhas, inalterado |
| Amostra (SQL + `Filtra`) | inalterada — **e comprovadamente determinística**: a bateria em curso reproduziu os mesmos `imagem_id` da rodada 11 (1472102, 1472110, 1472112…) |
| `Corrige Confianca` | 55 linhas (era 53) — mudança só na escala da confiança; para o gpt-4o os valores já eram 0–1, então é no-op. Comparável. |

**A amostra é determinística — não é preciso fixar lista de IDs.** Ficou provado por observação,
não por suposição.

## Correções já aplicadas ao RASCUNHO (28/09, 17:50)

| # | Correção | Estado |
|---|---|---|
| 1 | `maxOutputTokens` 4000 → **32000** | ✅ no rascunho |
| 2 | Aba de destino → **`rodada-12-gemini`** (gid `1517078395`, 50 colunas, 0 linhas) | ✅ criada e apontada |
| 3 | Retry em `OpenAI Chat Model` e `Monica V3.0` (3× / 5 s) | ✅ |
| 4 | Retry em `Grava Resultado` (5× / 3 s) — antes uma falha de escrita perdia a linha em silêncio | ✅ |
| 5 | Retry em `Roteamento - Prescritores` (3×) e `Postgres Chat Memory` (3×) | ✅ |
| 6 | `Modelo PDF` de 2 → 5 tentativas | ✅ |

**7 nós agora têm retry.** Antes, só 2.

Nada disso está em produção: o webhook serve a versão publicada. **Falta o Publish manual.**

## Evidência do defeito que invalidou a bateria de 15:25

| Execução | `finishReason` | JSON | Tempo | `classe_payload` |
|---|---|---|---|---|
| 321768 | **MAX_TOKENS** | 497 chars (cortado em `"recebed`) | 30,3 s | *(vazio)* |
| 321767 | STOP | 1.689 chars | 10,2 s | `outro` |
| 321781 | STOP | 3.144 chars | 11,4 s | `print_orcamento_medicinal` |

Amostra de 28 execuções: **32% com MAX_TOKENS**. Truncadas são mais lentas (mediana 33,9 s
contra 24,4 s) — raciocínio consumindo o orçamento antes de emitir saída.

## Recomendação de modelo: piloto antes do lote

Mantido `gemini-3.1-pro-preview`, mas **em duas fases**:

**Fase A — validação, N=20.** `finishReason = STOP` em 20 de 20 e taxa de `classe_payload`
vazia ≤ ~6% (patamar do gpt-4o). Se falhar, subir mais o orçamento ou trocar de modelo.

**Fase B — piloto, N=200.** Pareado por `imagem_id` contra a rodada 11. Dá estimativa real
do efeito em ~1,7 h em vez de 9 h.

**Fase C — lote completo, só se o piloto justificar.** Se os 200 não mostrarem diferença
material, o lote de 799 não vai mostrar: o teto é ~3% (24 de 799 casos "imagem boa, modelo
errou") e o modelo varia sozinho na mesma imagem. Nesse caso a conclusão útil é
**"investir em qualidade de captura, não em troca de modelo"** — e economizam-se 9 horas.

O `flash` fica de fora por enquanto: responde outra pergunta (custo), não a que está em aberto.

## Decisão consciente sobre instrumentação

`finishReason` **não vai para a planilha** nesta rodada. Levá-lo exigiria mexer em
`Normaliza Visao`, `Corrige Confianca` e na cadeia até `Extrai Rota` — três nós, um deles
ilegível por automação, na véspera de um lote longo. O risco de introduzir defeito novo supera
o ganho. O sintoma observável (`classe_payload` vazia) já sinaliza, e a causa se confirma
amostrando execuções. Fica como melhoria para depois.

## Pendências que dependem do Ricardo

1. **Parar a bateria em curso.** O driver **não está no n8n** — `BATERIA - Mista` não tem
   execução ativa. Foi disparado de fora e precisa ser parado na origem.
2. **Publish** do Sandbox (o diálogo não abre por automação).

Depois disso: apagar as ~205 linhas inválidas da `rodada-10` (autorizado), rodar a Fase A.

## Regras que ficam

- **Antes de qualquer lote longo com modelo novo: conferir `finishReason` numa amostra.**
  `MAX_TOKENS` não gera erro em lugar nenhum — o workflow termina em `success`.
- **A chave de pareamento entre rodadas é `imagem_id`, nunca `caso`.** Rótulos de caso são
  reatribuídos entre baterias.
- **Publish se verifica pelo webhook de produção**, nunca pelo de teste.
