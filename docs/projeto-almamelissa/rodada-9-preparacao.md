# Rodada 9 — preparação (27/09/2026)

Fecha o último defeito aberto da rodada 8 **e** reabre o ramo de PDF, que tinha
voltado a ficar de fora. Tudo no **rascunho** do `BATERIA - Sandbox Monica` —
**falta publicar**.

## Correção: instrução v1.7 (25.883 caracteres, era 24.751)

O defeito M29: imagem nítida, classificada como rótulo de produto, **zero itens
extraídos**, e o agente respondendo *"A equipe vai localizar o produto e retornar
ainda hoje com o valor"*.

A regra da v1.6 cobria `legivel: false`. Este caso é legível e mesmo assim
inútil — a regra estava chaveando pelo sinal errado.

Nova subseção dentro de *Quando a imagem não pode ser lida*:

> **O teste não é "deu para ver", é "deu para trabalhar".**
>
> Vale igualmente quando a imagem está nítida e mesmo assim não saiu nada de
> aproveitável: rótulo em que o nome do produto não foi capturado, receita em
> que nenhum item foi identificado, documento que você não consegue nomear.
>
> **Nunca prometa agir sobre algo que não foi identificado.** "A equipe vai
> localizar o produto", "vamos conferir a receita" e "retorno com o valor" só
> valem quando existe produto, receita ou item identificado.

## PDF estava fora de novo — segunda vez

O Ricardo perguntou se PDF entrava nas baterias. **Não entrava.** Verificado nos
dois pontos:

1. `Seleciona Amostra` filtrava só `.JPG`, `.JPEG` e `.PNG`
2. em 10 execuções amostradas da rodada 8, **10 passaram pelo `Analyze image`,
   zero pelo `Extrai Texto PDF`**

É a mesma falha registrada em `ramo-pdf-receita-digital.md`, corrigida em 24/09 e
que voltou quando a bateria mista foi montada do zero em 25/09. O ramo de PDF
existe e funciona (4 de 4 acertos de rota naquele teste) — só nunca é exercitado.

E é a fatia mais rica: ~10% dos anexos, quase sempre receita digital com texto
nativo, prescritor e CRM legíveis sem OCR. Cobertura de prescritor: **10% na
imagem contra 100% no PDF com camada de texto.**

### As duas correções

**`Seleciona Amostra`** — acrescentado `or upper(a.CONTEUDOTEXTOWEB) like '%.PDF'`.

**`Junta`** — este era o ponto não óbvio. O nó validava os bytes mágicos do
base64 e **descartava em silêncio** qualquer coisa que não fosse PNG ou JPEG:

```js
const png = b64.slice(0, 8) === 'iVBORw0K';
const jpg = b64.slice(0, 4) === '/9j/';
if (!png && !jpg) { continue; }
const mime = png ? 'image/png' : 'image/jpeg';
```

Só mudar a consulta não bastaria — os PDFs sumiriam aqui sem erro nenhum. Agora:

```js
const pdf = b64.slice(0, 7) === 'JVBERi0';
if (!png && !jpg && !pdf) { continue; }
const mime = png ? 'image/png' : (jpg ? 'image/jpeg' : 'application/pdf');
```

`Injeta` segue mandando `Tipo: "Imagem"` de propósito — o `E PDF?` decide pelo
mime calculado no `Anexo em Binario`, não pelo tipo declarado.

**Não precisa de coluna nova na planilha:** o `anexo_url` guarda os 120 primeiros
caracteres, que incluem `data:application/pdf;base64,` — dá para separar os dois
ramos na análise.

## `comp_sem_concentracao` — investigado, não é regressão

Subiu de 1/79 (rodada 7) para 6/87 (rodada 8). Os 6 são **veículos, bases e
produtos de nome comercial**: Gel Transdérmico PLO ou Pentravan, TrichoSol,
Shampoo, OMEGA 3 DHA 900 PURE e dois de nome comercial. Não têm concentração por
natureza.

**Consequência:** a coluna não serve sozinha como sinal de qualidade. O que
importaria é "ativo sem concentração", e separar ativo de veículo exige
vocabulário que ainda não temos. Deixei como está em vez de inventar heurística
por nome, que daria falsa confiança.

## Risco medido para amostra maior

| | 40 casos | 100 casos |
|---|---|---|
| tempo | ~13 min | ~30 min |
| consultas Firebird | 193 | ~480 |
| chamadas de modelo | 80 | 200 |

O gargalo é o **vazamento de conexões do node Firebird**
(`firebird-n8n-vazamento-conexoes.md`, limiar ~11 conexões). Medição de 27/09 no
ERP (`C:\BANCO\ALTERDB.IB`): **20 conexões, 19 ociosas, `OAT` congelado em 8819**
enquanto o contador andava de 42.832 para 42.838. Quadro exatamente igual ao que
travou a extração em 22/09.

Ressalva: esse não é o banco das imagens (`alterim.ib`, outra máquina, fora do
alcance do MCP). É sinal de que o vazamento está ativo, não medição do que
importa para a bateria.

A planilha não é risco: `anexo_url` já vem truncado em 120 caracteres, ~1,2 KB
por linha.

**A amostra é determinística** (`order by ID desc`), então as rodadas 7, 8 e 9
testam praticamente as mesmas imagens. Bom para comparar regressão, ruim para ver
material novo. Subir o N mantém os casos antigos e acrescenta novos.

## Planilha

Aba **`rodada-9`**, gid `499733056`, 48 colunas em valores estáticos.
`Grava Resultado` já aponta para ela.

## Falta fazer

1. **Publicar** o `BATERIA - Sandbox Monica` — o botão não responde ao clique
   pelo navegador, quarta sessão seguida.
2. Decidir o N (40 atual, sugerido 100).
3. Pedir ao Diogenes para olhar as 19 conexões ociosas — independente da bateria.

## O que medir

| o que | esperado |
|---|---|
| casos com `data:application/pdf` no `anexo_url` | > 0 — o ramo PDF finalmente exercitado |
| prescritor nos PDFs | cobertura bem acima da imagem |
| `leitura_status = falha` | resposta pede foto/nome, **não** promete localizar |
| `leitura_status = ilegivel` | `responder`, rota vazia, pedido de foto |
| `intencao_multipla` | 0 |
| legenda × imagem em conflito | as duas coisas tratadas |
| `contrato_ok` · resposta vazia | 100% · 0 |
