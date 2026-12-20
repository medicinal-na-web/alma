# Extração estruturada da imagem — esquema 2.0

Escrito em 23/09/2026. Trata do JSON que o nó `Analyze image` produz a partir de
cada imagem que o cliente manda, e do que ele revelou sobre o fluxo real.

## A descoberta: metade do que chega é pedido de repetição

Levantamento sobre **54 imagens reais** (os três primeiros lotes, relidos com o
campo de intenção):

| Intenção | Casos | |
|---|---|---|
| **repetição** | **30** | **56%** |
| orçamento novo | 14 | 26% |
| outro | 10 | 18% |

Os cruzamentos são limpos demais para ser ruído:

- **Todas as 30 repetições são print de rótulo** (29 Medicinal, 1 de outra
  farmácia). Nenhuma receita foi classificada como repetição.
- **Todas as 30 trazem número impresso. As outras 24, nenhuma.** Correlação
  perfeita entre "é rótulo" e "tem número".
- Prescritor aparece em 10 dos 14 orçamentos novos, contra 4 das 30 repetições.
  Receita tem médico; rótulo tem número.

### Os números do rótulo existem no ERP

Comparando 24 números lidos com o `nrorc` do pedido onde o anexo foi arquivado:
**7 batem exatamente** (188832, 194231, 191899, 200505, 203899…). Os demais
seguem padrões reais, não inventados — uma família de 12 dígitos
(`003110647607`), uma de 8 (`10652653`), e vários de 6 dígitos no mesmo formato
do orçamento mas com valor diferente (177005, 172153, 134984, 151761).

A leitura mais provável para os de 6 dígitos: são **orçamentos anteriores**. O
rótulo traz o número da fórmula que o cliente já tem; o `nrorc` comparado é o
pedido onde o anexo foi arquivado. O número aponta para trás — exatamente o que
se espera de uma repetição.

**Verificação pendente:** conferir se 177005, 172153, 134984, 151761, 199060 e
204166 existem em `FC15000` e pertencem ao mesmo cliente. Se pertencerem, a tese
está fechada.

### Por que isso importa mais que o roteamento

Se metade do fluxo é repetição, e toda repetição carrega um número que existe no
ERP, então essa metade **não precisa de OCR de prescritor**: o pedido anterior já
sabe o médico, a fórmula e qual atendente cuidou. O roteamento dessa metade
deixa de ser inferência e vira consulta exata — independente de a lista da
gerência estar completa.

## Correção de uma conclusão anterior

Em `claude/bateria-roteamento-imagem.md` eu registrei "cobertura de 27%, baixa".
Está errado como diagnóstico. Cruzando classe com extração nas 55 imagens:

| Classe | Casos | Com prescritor |
|---|---|---|
| print de produto Medicinal | 29 | 4 (14%) |
| **receita médica** | 11 | **11 (100%)** |
| outro | 11 | 0 |
| fórmula em papel | 3 | 0 |
| print de outra farmácia | 1 | 0 |

**Quando a imagem é receita, a leitura funciona em 100% dos casos.** Os 27% não
medem falha de leitura — medem quanta receita existe no fluxo. São coisas
diferentes.

## O esquema 2.0

Decisão do Ricardo em 23/09: o JSON alimentará um nó intermediário de geração de
orçamentos, então **estrutura vale mais que economia** — capturar o máximo agora,
mesmo que o agente use pouco.

```
intencao · confianca · legivel · classe
documento { tipo, origem, nome_farmacia, numero_impresso, tipo_numero,
            data_emissao, data_validade, qualidade_imagem }
prescritor { nome, conselho, numero, uf, rqe, especialidade,
             registro, texto_original }
paciente   { nome, idade, texto_original }
itens[]    { ordem, descricao_original, forma_farmaceutica,
             quantidade, unidade_quantidade, volume_total, unidade_volume, via,
             componentes[] { ativo, concentracao_valor,
                             concentracao_unidade, concentracao_texto },
             posologia { texto_original, dose, frequencia, horario, duracao_dias },
             observacao }
controlado { suspeita, tipo_receituario }
extracao   { campos_ilegiveis[], avisos[], texto_bruto_relevante }
```

Quatro decisões de projeto:

**Item e componente são coisas diferentes.** Item é uma fórmula ou produto; os
ativos ficam em `componentes`, um objeto por ativo. O esquema 1.0 espremia tudo
numa string — o R44 saiu com `"TESTOSTERONA BASE, PENTRAVAN"` e `"1 MG, 1 G"`
grudados, impossível de consumir sem parsear.

**Número nunca vem colado à unidade.** `quantidade: 30` +
`unidade_quantidade: "capsula"`. Quem monta orçamento calcula, não interpreta.

**Todo campo normalizado tem o original ao lado** — `descricao_original`,
`texto_original`, `concentracao_texto`. Se a normalização errar, o bruto
continua lá. Sem isso não há auditoria nem correção posterior.

**`extracao.campos_ilegiveis` e `extracao.avisos`** existem para o modelo
declarar o que não conseguiu ler, em vez de chutar. Vira a fila de conferência
humana.

`maxTokens` subiu para 4000. `classe`, `confianca`, `legivel` e
`prescritor.registro` foram mantidos no topo por compatibilidade: o
`Monta Mensagem da Imagem` lê esses campos e quebraria sem eles.

## O que o fluxo faz com o JSON hoje

Quase nada. O `Monta Mensagem da Imagem` transforma tudo numa frase em prosa
para a Monica e guarda o JSON num campo `classificacao` que ninguém lê. Foi por
isso que o prescritor não chegava ao agente até o nó `Anexa Prescritor` ser
criado em 22/09.

O JSON inteiro fica gravado na execução, disponível para o nó de orçamento
quando ele existir. É deliberado: estruturar muito agora, usar pouco por
enquanto.
