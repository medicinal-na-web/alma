# Rodada 9 — resultado (27/09/2026)

**139 casos** na aba `rodada-9`: 100 com anexo (86 imagem, 14 PDF) e 39 de texto
puro. Instrução v1.7 · `Extrai Rota` v5.1 · PDF reincluído.

## Contrato — sólido em escala e nos três ramos

| métrica | anexo (100) | texto (39) |
|---|---|---|
| `contrato_ok` | **100/100** | **39/39** |
| resposta vazia | **0** | **0** |
| `intencao_multipla` | **0** | **0** |
| execuções com erro | 0 | 0 |

Receitas e fórmulas: 19, **19/19 com `leitura_status = ok`**. Restrição de itens
preservada na nota: **5/5**. Extração no ramo imagem: **122 itens, 329
componentes**; 9 de 108 componentes de receita sem concentração, pela razão já
conhecida (veículos, bases, nomes comerciais).

## PDF finalmente rodou — e a expectativa não se confirmou

**14 dos 100** casos com anexo passaram pelo `Extrai Texto PDF`. Confirmado: o
ramo converge no `Normaliza Visao` e **passa pelo agente**, igual ao de imagem.

Conteúdo dos 14: 8 comprovante de pagamento, 3 receita, 2 outro, 1 sem classe.
`leitura_status`: 9 `nao_aplica`, 3 `ok`, 2 `ilegivel`. **Nesta janela, PDF é mais
recibo que receita digital.**

### A comparação de cobertura de prescritor caiu

`ramo-pdf-receita-digital.md` registrou, com 2 casos, "10% na imagem contra 100%
no PDF". Restrito a receitas, com amostra maior:

| ramo | receitas | com prescritor |
|---|---|---|
| imagem | 16 | **11 (69%)** |
| PDF | 3 | **2 (67%)** |

Empate. A vantagem do PDF era artefato de dois casos escolhidos a dedo. **PDF
segue valendo pelo CRM com UF** — que é outra coisa, e ainda não foi medida.

## Texto puro — o ramo mais rico em decisão

39 casos, todos com `leitura_status = nao_aplica` e `anexo_url` vazio, como
devia ser.

| intenção | n | | ação | n | | rota | n |
|---|---|---|---|---|---|---|---|
| saudacao_sem_intencao | 11 | | responder | 20 | | (vazio) | 20 |
| orcamento_item_nomeado | 9 | | encaminhar | 14 | | atendente | 11 |
| orcamento_sem_item | 3 | | **escalar** | **5** | | farmaceutico | 6 |
| problema · status_prazo · entrega_logistica | 3 cada | | | | | expedicao | 2 |
| recompra · duvida_tecnica | 2 cada | | | | | | |
| disponibilidade · indefinido · abandono | 1 cada | | | | | | |

Onze intenções distintas contra as poucas do ramo de anexo, e um terceiro valor
de ação (`escalar`) que não aparecia nas rodadas com imagem. Faz sentido: texto
diz o que a pessoa quer; imagem quase sempre diz apenas "segue um documento".

**Consequência:** avaliar o agente só com anexo subestima o que ele faz. As
rodadas 5 a 8 mediram o ramo mais pobre.

## v1.7 funcionou pela metade

7 casos com `falha` ou `ilegivel` no ramo de anexo: 5 pedem informação com
`responder` e rota vazia — certo. **1 ainda promete agir.**

**M86** — `print_produto_medicinal`, `legivel: true`, **zero itens**:

> "Recebi a foto, obrigado! Vou encaminhar para a equipe localizar o produto e
> retornar com o valor."

É o padrão M29 da rodada 8. A v1.7 reduziu, não eliminou. Conclusão: isso não
deveria ser regra de instrução. Quando `n_itens = 0`, o fluxo não deveria
**permitir** a promessa — é guarda de código, não de prompt.

## Correção feita durante a rodada

A regra do `leitura_status` marcava como `ilegivel` qualquer caso sem classe — o
que incluiria os 39 de texto puro, que não têm imagem alguma. Corrigido antes de
rodar: `_semPayload = !P.classificacao` separa "não havia anexo" de "havia e não
deu para ler". Resultado: 39/39 corretamente `nao_aplica`.

## Incidente

A `BATERIA - Conversacional Aberturas v2` terminou com status **`crashed`** após
injetar 39 dos 46 casos. Os 39 foram processados e gravados normalmente; a
execução do injetor é que morreu, e sem `resultData` — não deu para ler a causa.
Sete casos ficaram de fora. Vale repetir para fechar os 46.

## Rota — confirma o diagnóstico

No ramo de anexo: atendente 56, vazio 21, financeiro 18, farmacêutico 4,
expedição 1. O agente chamou a ferramenta de prescritores em **29 dos 100** e
nenhum virou atendente nomeado. Ver `rota-nao-e-roteamento.md`.

## Próximos passos

1. Guarda de fluxo para `n_itens = 0` — o M86 mostra que instrução não basta
2. `Anexa Prescritor` resolvendo atendente (`rota_prescritor`)
3. Preencher o `crm` — gargalo de tudo que é roteamento
4. Repetir a conversacional para recuperar os 7 casos perdidos
5. Considerar amostra de texto puro maior: é onde o agente realmente decide
