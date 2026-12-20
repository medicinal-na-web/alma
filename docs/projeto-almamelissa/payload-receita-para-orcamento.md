# O payload da receita serve para gerar orçamento? (26/09/2026)

Pergunta: o `classificacao` traz composição e dosagem, a ponto de outro nó
conseguir montar o orçamento a partir dele?

**Sim.** O JSON tem 3.308 caracteres e carrega a receita inteira em estrutura,
não só a classificação. Medido sobre as 20 execuções da rodada 6.

## Estrutura relevante

```
classificacao
├─ versao_esquema, intencao, classe, confianca, legivel
├─ legenda_cliente          ← o que o cliente escreveu junto
├─ documento   { tipo, origem, numero_impresso, data_emissao, data_validade, qualidade_imagem }
├─ prescritor  { nome, conselho, numero, uf, rqe, especialidade, registro, texto_original }
├─ paciente    { nome, idade }
├─ controlado  { suspeita, tipo_receituario }
├─ itens[]
│   ├─ ordem, forma_farmaceutica, via
│   ├─ quantidade, unidade_quantidade
│   ├─ volume_total, unidade_volume
│   ├─ descricao_original        ← a linha da receita, literal
│   ├─ componentes[]  { ativo, concentracao_valor, concentracao_unidade, concentracao_texto }
│   └─ posologia      { texto_original, dose, frequencia, horario, duracao_dias }
├─ pagamento   { valor, moeda, meio, pagador_nome, id_transacao, ... }
└─ extracao    { campos_ilegiveis[], avisos[], texto_bruto_relevante }
```

Exemplo real (execução 317452, item 1 de 3):

| campo | valor |
|---|---|
| forma_farmaceutica | comprimido |
| quantidade | 90 unidades |
| via | oral |
| componentes[0].ativo | Sulfato de Hidroxicloroquina |
| concentracao | 400 mg |
| posologia.dose | meio comprimido |
| posologia.frequencia | uma vez ao dia |

## Taxa de preenchimento — 9 receitas e fórmulas da rodada 6

| métrica | valor |
|---|---|
| itens extraídos | 23 |
| receitas com zero itens | **0** |
| componentes | 69 |
| componentes com `ativo` | **69 / 69** |
| componentes com `concentracao_valor` | 66 / 69 |
| itens com `quantidade` | 18 / 23 |
| receitas com prescritor nomeado | 7 / 9 |

## As lacunas são explicáveis, não aleatórias

**`quantidade` nula em creme** (2 casos): a quantidade está em `volume_total`
(120 e 70), com `unidade_volume`. Não é perda — é outro campo. Quem consumir
precisa ler `quantidade` **ou** `volume_total`.

**`quantidade` nula em cápsula** (2 casos, mesma receita): ausência real. O
orçamento precisaria perguntar.

**`concentracao_valor` nula** (3 casos, mesma receita): são produtos de prateleira
com nome comercial (UNIZINC, OMEGA 3 DHA 900, ZIRVIT KIDS), não fórmulas
manipuladas. Não precisam de concentração — precisam de match por nome no
catálogo.

## Onde um nó de orçamento deve se pendurar

O `classificacao` viaja até o **`Retorno Mensagem`** e está disponível para
qualquer nó depois dele. Dois detalhes:

- O **agente não vê** o `classificacao` — o prompt dele é `{{ $json.mensagem }}`,
  de propósito. O orçamento não deve depender do agente.
- O **`Extrai Rota` não repassa** o `classificacao`: sua saída tem 19 campos e
  nenhum deles é esse. A cadeia termina ali.

Ou seja: o nó de orçamento sai de `Retorno Mensagem` (ou de `Anexa Prescritor`),
em paralelo ao agente — não depois dele.

## O que o orçamento ainda precisa resolver

1. **Normalizar quantidade**: `quantidade` × `volume_total`, com a unidade certa.
2. **Separar manipulado de pronto**: com `concentracao_valor` → fórmula;
   sem, com nome comercial → produto de catálogo.
3. **Casar com o catálogo da Fórmula Certa**: `componentes[].ativo` para o
   manipulado, `descricao_original` (a linha literal da receita) como fallback.
4. **Respeitar a `legenda_cliente`**: "apenas os itens 01, 02, 03 e 06" precisa
   filtrar `itens[].ordem` antes de orçar.
5. **`controlado.suspeita`**: decide se pode seguir sem a via física.

Nota: `print_produto_medicinal` também produz `itens` (4 casos na rodada 6) — é
o caminho natural para recompra a partir da foto do rótulo.
