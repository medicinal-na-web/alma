# Limites de taxa do Gemini (Nível 1) — a restrição que decide o modelo

Data: 28/09/2026 · Projeto `n8n Monika` (`gen-lang-client-0219314634`) · AI Studio → Limite de taxa

## Os números

| Modelo | RPM | TPM | **RPD (requisições por dia)** |
|---|---|---|---|
| **Gemini 3.1 Pro** | 3 / 25 | 5,94K / 2M | **256 / 250 — ESTOURADO** |
| **Gemini 3.8 Flash** | 9 / 1.000 | 10,93K / 2M | **38 / 10.000** |

## O que isso significa

**Gemini 3.1 Pro no Nível 1 permite 250 requisições por DIA.**
Uma bateria de 799 casos **não cabe** — precisaria de 4 dias.

Não era limite por minuto: RPM estava em 3 de 25 e TPM em 5,94K de 2M, ambos folgadíssimos.
Era a cota diária, esgotada por volta das 19h de hoje. Daí em diante, **100% das chamadas
voltaram 429** e a bateria gravou linhas completamente vazias por mais de uma hora.

**Gemini 3.8 Flash permite 10.000 por dia e 1.000 por minuto.** Uma bateria de 799 cabe com
folga de 12×, e hoje só foram usadas 38.

## Correção de recomendação

Eu havia recomendado `gemini-3.1-pro-preview` como "o teste mais forte da hipótese", tratando
o flash como alternativa pragmática de custo. **Estava errado por uma restrição dura que eu não
tinha verificado:** no Nível 1, o pro não consegue completar a bateria de jeito nenhum.

Flash não é o compromisso — é **a única opção viável neste nível**.

Alternativas para usar o pro, se um dia fizer sentido:
- Subir de nível na conta (exige histórico de gasto)
- Quebrar a bateria em 4 dias de 250 casos — inviável na prática para comparação controlada

## Consequência prática imediata

**Não é preciso esperar o reset da cota.** Trocando para flash, dá para validar hoje: o flash
está em 38 de 10.000.

## Regra que fica

**Antes de escolher modelo para lote grande, abrir AI Studio → Limite de taxa e conferir o RPD.**
O RPD não aparece em nenhum erro do n8n — o sintoma é 429 genérico, indistinguível de
sobrecarga temporária. E o custo de descobrir tarde é uma bateria inteira perdida.

Hoje isso custou duas baterias: uma por `maxOutputTokens` curto (32% truncado) e outra pelo
RPD do pro (100% vazio depois das 19h).
