# Rodada pareada Gemini × gpt-4o — preparação

Data: 28/09/2026

## Publish confirmado (pelo teste certo)

`POST /webhook/bateria-moby` — endpoint de **produção**, não o de teste. A execução `320710`
rodou `Analisa Imagem Gemini` (e **não** `Analyze image`), emitiu os 45 campos, confiança 0,8.

Isso fecha a armadilha da rodada 6: comparar rascunho com `?status=published` não testa nada;
só o webhook de produção prova que o publish pegou.

## Achado crítico: o rótulo do caso NÃO é chave entre rodadas

A aba `rodada-10` continha **duas baterias diferentes**:

| Lote | Horário | Linhas | Casos | Faixa de `imagem_id` |
|---|---|---|---|---|
| Madrugada | 00:43 – 01:10 | 100 | M01–M100 | 1474204 – 1474353 |
| **Rodada 11** | 02:57 – 07:23 | **799** | M01–M800 | **1472102 – 1474202** |

Os dois lotes **reusaram os mesmos rótulos** M01, M02… para **imagens completamente
diferentes**. Sobreposição de `imagem_id` entre eles: **zero**.

**Consequência:** parear por `caso` compararia imagens diferentes e produziria resultado sem
significado. **A única chave válida entre rodadas é `imagem_id`.**

Vale também para a leitura das rodadas antigas: qualquer análise que tenha agrupado por `caso`
nessa aba misturou os dois lotes.

## Desenho simplificado (o que fazer)

Tentei fixar os 799 IDs no `Filtra` e **isso era desnecessário**. O caminho simples:

1. **Rodar a bateria sem alterar nada.** O SQL é `a.ID < 1474204 order by a.ID desc` sobre
   dados que não mudam (IDs não são reatribuídos, blobs não mudam de tamanho) — logo a amostra
   é determinística por construção.
2. **Gravar numa aba nova** (não na `rodada-10`), para não repetir a mistura de lotes.
3. **Parear na análise, por `imagem_id`.** Cada imagem presente nas duas rodadas é uma
   observação pareada. Se a sobreposição for parcial, usa-se a interseção — estatisticamente
   isso é aceitável e não exige cirurgia no workflow.

## Incidente do Firebird (28/09, ~15:00–15:10)

- `320723` — cópia truncada (`Seleciona Amostra → Filtra`), SQL original de 4.000 linhas com
  `octet_length` sobre BLOBs. **Pendurou 5 min; cancelei** para não segurar conexão.
- `320724` — mesma coisa com a faixa reduzida (`between 1472102 and 1474202`, ~2.100 linhas).
  **Terminou como `crashed` em 3,3 min, sem `resultData` nenhum.**

Sem dado de nó registrado — comportamento de conexão caindo de forma dura, compatível com o
que está documentado em `firebird-n8n-vazamento-conexoes.md` (degradação a partir de ~11
conexões ociosas). O cancelamento do `320723` provavelmente contribuiu.

**Antes de disparar o lote de 800, conferir o estado das conexões do Firebird.** Um lote longo
sobre uma conexão já degradada é desperdício de horas.

Todas as demais execuções das duas workflows no período continuam em `success`.

## Pendências

1. Conferir saúde das conexões do Firebird.
2. Criar a aba nova de resultados (duplicar `rodada-10` e limpar as linhas garante as 50 colunas
   idênticas) e apontar `Grava Resultado` para ela.
3. Rodar a bateria sem alterações.
4. Parear por `imagem_id` na análise.
5. Definir critério de significância — ver `gemini-performance-o-que-ainda-nao-sabemos.md`:
   o modelo varia sozinho na mesma imagem, então diferença de ~3% pode ser ruído.

## Limpeza

A execução de produção `320710` (validação do publish) deixou **1 linha** na aba `rodada-10`
com `ts` de 14:57. Precisa sair.
