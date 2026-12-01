# Bateria de anexos sequenciais reais (FC) — resultado

**Data:** 30/09/2026, 11h25–12h08 (BRT) · injetor `329125`
**Massa:** 20 casos / 48 anexos de `casos-anexos-sequenciais-fc0m200.md`
**Aparato:** `injetor-anexos-sequenciais-fc.md`
**Execuções:** 48 no Replay Monica, 48 no Debounce clone — **48/48 `success`, zero erro**

---

## 1. Resultado por caso

`grupos` = como o debounce juntou os anexos (`enviados→analisados` por grupo).
Classificação: tipo (1 orçamento · 3 comprovante · 4 entrega · 99 fora das categorias), `/1.1` = sem
assinatura, ✓/✗ = assinatura, a/b = confiança alta/baixa.

| caso | faixa | anexos | grupos | classificação | rótulo à Monica | respostas |
|---|---|---|---|---|---|---|
| S01 | A | 2 | 2→2 | 1 ✗ a | Pedido de orçamento | 1 |
| S02 | A | 2 | 2→2 | 1 ✓ a | Pedido de orçamento | 1 |
| S03 | A | 2 | 2→2 | 1 ✓ a | Pedido de orçamento | 1 |
| S04 | A | 2 | 2→2 | 1 ✓ a | Pedido de orçamento | 1 |
| S05 | B | 2 | 2→2 | 1 ✓ a | Pedido de orçamento | 1 |
| S06 | B | 2 | 2→2 | 1 ✓ a | Pedido de orçamento | 1 |
| S07 | B | 2 | 2→2 | 1 ✓ a | Pedido de orçamento | 1 |
| **S08** | B | 2 | 2→2 | **99** | **nenhum — fluxo morre** | **0** |
| S09 | C | 2 | **1→1 + 1→1** | 1/1.1 · 1/1.1 | imagem incompleta ×2 | **2** |
| S10 | C | 2 | **1→1 + 1→1** | 3 · 3 | Comprovante ×2 | **2** |
| S11 | C | 2 | **1→1 + 1→1** | **4 · 3** | **Entrega/Rastreio + Comprovante** | **2** |
| S12 | C | 2 | **1→1 + 1→1** | 1 · 1 | Pedido de orçamento ×2 | **2** |
| S13 | C | 2 | **1→1 + 1→1** | 1/1.1 (b) · 1 ✓ | **incompleta + orçamento** | **2** |
| S14 | D | 4 | **3→3 + 1→1** | 1/1.1 · 1/1.1 | imagem incompleta ×2 | **2** |
| S15 | D | 3 | 3→3 | 1/1.1 (b), lote 99+1 | imagem incompleta | 1 |
| S16 | D | 3 | 3→3 | 1 ✗ a | Pedido de orçamento | 1 |
| S17 | D | 4 | 4→4 | 1 ✓ a | Pedido de orçamento | 1 |
| S18 | D | 3 | 3→3 | 1 ✗ a | Pedido de orçamento | 1 |
| S19 | E | 2 | 1→1 + 1→1 | 1 ✓ · 1 ✓ | Pedido de orçamento ×2 | 2 (legítimo) |
| S20 | E | 3 | 2→2 + 1→1 | 1 ✓ · **99** | orçamento · **nenhum** | 1 |

**Totais:** 48 anexos → 28 grupos → **48 análises (100%)**; 20 execuções abortadas pela reivindicação
atômica (comportamento correto); 26 respostas da Monica; nenhum envio real (todos os nós de envio
desligados devolveram `{}`).

## 2. O que a bateria confirma

**A correção do debounce funciona com material real.** Todo anexo de todo grupo foi analisado —
inclusive grupos de 3 e 4 (S14–S18), PDFs (S04, S10, S17, S20) e anexos simultâneos (+0s).
Nenhuma perda, nenhuma análise duplicada.

**A janela de 30 s se comportou exatamente como previsto** em `casos-anexos-sequenciais-fc0m200.md`:
A e B (até 30 s) agrupam; **todos os 5 casos C (36–127 s) fragmentam**; S14 fragmenta no 4º anexo
(+59 s); D dentro de 30 s agrupa; E separa.

## 3. Três problemas reais

### 3.1 Fragmentação em C gera resposta dupla — e às vezes contraditória

Cliente que manda o 2º anexo entre 31 s e 180 s recebe **duas respostas**. Em dois casos elas
**se contradizem**:

- **S11** — mesmo cliente recebe "problema de entrega" e "comprovante de pagamento";
- **S13** — recebe "imagem incompleta" (página 1 sem assinatura) e "pedido de orçamento"
  (página 2 assinada). É **exatamente o defeito 3.4** de `anexos-sequenciais-comportamento-real.md`,
  agora acontecendo por fragmentação em vez de `executeOnce`: a regra "basta uma página assinada"
  só funciona se as páginas caírem no mesmo grupo.

S09 e S14 levam **dois avisos de "não qualificada" + duas respostas** cada.

C é **354 de 1.640 turnos** (~22%) no levantamento de 01–12/09. Com 30 s, esse quinto das sequências
reais fragmenta.

### 3.2 `tipo 99` mata o fluxo em silêncio

**S08**: duas fotos, classificadas como 99 (fora das categorias). `Retorna Tipo Analisado` não tem
saída para 99 → **o cliente não recebe nada**. Mesmo destino no 2º grupo de S20. Já tinha
aparecido na bateria sintética de 29/09; agora com material real, 2 de 28 grupos (7%).

S15 mostra o lado bom da consolidação: um anexo 99 no meio de receitas foi absorvido pelo tipo 1.

### 3.3 A espera de 30 s vs 180 s

Com 180 s, os 5 casos C e S14 teriam agrupado — **6 de 20 casos a menos com resposta dupla**, e S13
teria saído como "pedido de orçamento" (página 2 assinada salva a página 1). O custo: todo anexo
esperaria até 3 min pela primeira resposta. Alternativa intermediária a medir: 60 s pegaria S09,
S10, S11 (36–68 s) e deixaria S12, S13 fragmentarem.

## 4. Planilha coletora

Aba `anexos-multiplos` recebeu as linhas de `grupo` e `resposta` durante a bateria (checagem de
meio: 13 + 12 sem erro de gravação). Leitura: mais de um `grupo` do mesmo `fone` em < 180 s =
fragmentação; mais de uma `resposta` por caso = resposta duplicada.

## 5. Pendências

- ~~Desativar os dois clones~~ — **feito em 01/10**: `o6M5zxIJbonTQOnS` e `rjyK90Zm1wPbIyJi`
  inativos; PRINCIPAL e Debounce de produção seguem ativos.
- Decidir a janela (30 / 60 / 180 s).
- Tratar `tipo 99` no `Retorna Tipo Analisado` (saída de fallback).
- Próxima etapa: textos do cliente no mesmo turno e áudios.
- Limpeza: `bateria_midias` (48 linhas), memória de chat das sessões `5500000003NN_…`.
