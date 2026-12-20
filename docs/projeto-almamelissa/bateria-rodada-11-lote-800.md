# Lote de 800 — material inédito (28/09/2026)

**799 de 800 casos**, das 02:57 às 07:23 — **4h26**, bem abaixo das 6h estimadas.
Amostra nova: filtro `imagem_id < 1.474.204` garantiu zero sobreposição com as
rodadas 7 a 10. Gravado na aba `rodada-10` (decisão consciente para evitar um
publish de madrugada); os casos novos se separam pelo `imagem_id`.

Estado: instrução v1.8 · `Extrai Rota` v5.3 · guarda de código.

## O contrato aguenta escala

| métrica | valor |
|---|---|
| execuções concluídas | **799/800**, zero erro |
| `contrato_ok` | **799/799** |
| resposta vazia | **0** |
| `intencao_multipla` | **0** |
| restrição de itens preservada na nota | **38/38** |
| `nota_atendente` preenchida | 553/799 |

Composição: 730 imagem, 69 PDF (8,6%). Classes: print de produto próprio 448,
comprovante 154, receita 70, outro 29, fórmula em papel 28, rótulo de
concorrente 20, print de concorrente 5, sem classe 44.

Leitura: **ok 547 · nao_aplica 217 · falha 24 · ilegivel 11**.
Receitas e fórmulas: 98, com **96 de leitura `ok`**.

## A guarda de código: 31 de 35 — não 35 de 35

Primeira medição minha deu "zero promessas". Estava errada: o regex não pegava
as formas brandas. Com busca mais ampla:

- **31 dos 35** casos com `falha`/`ilegivel` pedem informação, com `responder` e
  rota vazia — comportamento correto
- **4 ainda encaminham prometendo**: M566, M697, M752, M795 — *"já encaminhei
  para a equipe avaliar e preparar o orçamento"*, *"conferir"*

Todos os 4 são `falha` (classe reconhecida, zero itens). A guarda injeta a
`[RESTRICAO DO SISTEMA]`, mas ela proíbe prometer **localizar/orçar/retornar com
valor** e não cobre *"encaminhei para a equipe avaliar"*. É a mesma promessa com
outra roupa.

**Correção para a próxima:** a guarda deve barrar o `encaminhar` quando
`n_itens = 0`, não só vetar frases.

## O roteamento por prescritor: o agente acerta 10 de 10

93 casos com prescritor lido, **92 emitiram o marcador** (99%).

Confronto com a planilha real de 76 prescritores:

| | n |
|---|---|
| `[[ATENDENTE]]` com nome | 10 |
| **corretos** | **10 de 10** |
| `nao_encontrado` | 82 |
| **falsos negativos** (estava na lista e ele não achou) | **0** |
| invenções | **0** |

### Minha comparação estava errada, a do agente não

Meu casamento por string exata achou só 4 dos 10 na lista. Os outros 6 eu
classifiquei como invenção. Fui conferir um a um:

| lido do documento | na planilha | atendente | agente |
|---|---|---|---|
| Ubirajara Cunha de Aguiar | Dr. Ubirajara Aguiar | Guilherme | Guilherme ✓ |
| JOSE TROTE NETO | Dr. José Trote | Maria Carolina | Maria Carolina ✓ |
| Robson Luiz Dal Bem Pires | Dr. Robson Dal Bem | Ariadine | Ariadine ✓ |
| Nathalia Dal Prá | Dra. Nathalia Dal-Pra | Maria Carolina | Maria Carolina ✓ |
| Dr. Diogo Cardoso Pereira | Dr. Diogo Cardoso | Luana | Luana ✓ |
| Dra. Maria Letícia Mur | Dra. Maria Letícia Murba | Luana | Luana ✓ |

Sobrenome a mais, "Neto", hífen, nome truncado na leitura — **exatamente as
ambiguidades que `prescritores-crm-resultado.md` registrou como o motivo para
precisar do CRM.** O agente resolveu todas, e sem nenhum falso positivo nos 82
que declarou não encontrar.

**Isso reordena a prioridade do `crm`.** Ele continua valendo como chave estável,
mas não é o gargalo: o casamento por nome está funcionando.

## O gargalo real, agora com número grande

**10 dos 93 prescritores estão cadastrados — 10,8%.**

Na rodada 10, com 16 casos, deu 12,5%. Com 93 casos, 10,8%. O número se
confirma: **quase 9 em cada 10 receitas trazem um prescritor que a planilha não
conhece**, e por isso não têm para onde ser roteadas.

Ampliar a planilha é a única coisa que move esse ponteiro. Nem instrução, nem
CRM, nem método de consulta.

## Defeitos menores

- **`formulário_papel`** apareceu 1 vez — variante acentuada de `formula_papel`.
  Taxonomia vazando por grafia.
- **44 casos sem classe** (5,5%), todos com `nao_aplica` e `responder` —
  coerente, mas é a maior fatia de leitura perdida depois dos comprovantes.

## Próximos passos

1. Guarda barrando `encaminhar` com `n_itens = 0` (os 4 casos)
2. **Ampliar a planilha de prescritores** — 10,8% é o teto de tudo
3. Normalizar `formulário_papel` na taxonomia
4. Investigar os 44 sem classe: o que a visão não conseguiu nomear
