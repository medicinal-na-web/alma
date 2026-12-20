# Performance do Gemini: o que foi medido e o que ainda não se sabe

Data: 28/09/2026 · Complementa `claude/troca-visao-gpt4o-para-gemini.md`

## Resposta curta

**A qualidade de leitura ainda não foi medida.** O que foi provado é que o nó **funciona**,
não que **lê melhor**. Todos os testes até agora usaram **uma única imagem** (caso M800).

## O que FOI medido

### Latência (comparação legítima)

| Modelo | n | Mediana | Faixa |
|---|---|---|---|
| gpt-4o (`Analyze image`, rodada 11) | 15 | **6,3 s** | 3,9 – 20,0 s |
| gemini-3.1-pro-preview | 3 | **7,9 s** | 7,8 – 26,6 s |
| gemini-flash-latest | 1 | 15,1 s | — |

Gemini pro é um pouco mais lento no caso típico, com um outlier de 26,6 s.
Para um lote de 800 imagens, a diferença de mediana (~1,6 s) soma ~20 min — irrelevante
num lote que já leva horas.

### Confiabilidade do encanamento

7 execuções ponta a ponta sem erro de integração após a liberação do faturamento.
O `Normaliza Visao` extraiu a resposta em todas.

## O que NÃO foi medido

**Qualidade de leitura de receita.** E há um motivo para não tentar concluir isso agora:
nas três execuções do mesmo modelo, na mesma imagem, o resultado mudou.

| Rodada | `n_itens` | `leitura_status` | `intencao` | `acao` / `rota` |
|---|---|---|---|---|
| 1 | 1 | `ok` | `entrega_logistica` | `encaminhar` / `expedicao` |
| 2 | 0 | `falha` | `orcamento_com_receita` | `responder` / — |
| 3 | 0 | `falha` | `orcamento_com_receita` | `responder` / — |

**Se o modelo discorda de si mesmo na mesma imagem, comparar um caso contra o gpt-4o não
prova nada.** A diferença observada no caso M800 (gpt-4o disse `outro`/0 itens, Gemini disse
`print_produto_medicinal`/1 item) está dentro da própria variação do Gemini.

## Desenho do teste que responde a pergunta

1. **Mesmos 800 IDs da rodada 11**, fixados no `Filtra` do `BATERIA - Mista`.
   Amostra nova não serve: a diferença tem que ser do modelo, não do sorteio.
2. **Métrica principal:** `leitura_status = ok` e `n_itens > 0` nos casos de
   `classe ∈ {receita_medica, formula_papel}`. Não é "deu para ver", é "deu para trabalhar".
3. **Recorte que importa:** os **24 casos** da rodada 11 classificados como
   "imagem boa, modelo errou". São eles que uma troca de modelo pode resolver.
   Os outros ~70% são problema de captura — foto torta, escura, cortada — e nenhum modelo salva.
4. **Controle de ruído:** repetir um subconjunto (ex.: 50 casos) 3× com o mesmo modelo
   para estimar a variação intrínseca. Sem isso não dá para saber se uma diferença de 3%
   entre modelos é sinal ou ruído.

## Expectativa honesta

O teto da troca de modelo é **~3%** (24 de 799). Com a variação intrínseca medida acima,
é possível que o resultado seja **"não dá para distinguir"** — e isso também é um resultado
útil: significa que o esforço deve ir para **qualidade de captura**, não para escolha de modelo.
