# A "rota" que a gente vinha medindo não é roteamento (27/09/2026)

O Ricardo olhou a rodada 8 e disse que os atendimentos não tiveram rota definida
pelo agente. Está certo. Fui aos dados.

## O que a coluna `rota` realmente contém

Nas 40 linhas da `rodada-8`, `rota` e `setor` são **idênticas linha a linha**:

| valor | n |
|---|---|
| atendente | 28 |
| (vazio) | 8 |
| financeiro | 3 |
| farmaceutico | 1 |

`atendente` é o destino padrão. Dizer "rota: atendente" em 70% dos casos é dizer
"vai para o atendimento" — que é para onde iria de qualquer jeito. Não é decisão
de roteamento, é rótulo de setor.

E a medição estava inerte: **`atendente_esperado` vazio em 40/40** e
**`acerto_rota` = `SEM_ESPERADO` em 40/40**. Eu vinha reportando "rota: atendente
28" como se significasse alguma coisa.

## O agente tinha a resposta na mão

`Roteamento - Prescritores` é um `googleSheetsTool` ligado ao agente. Em **8 de
15 execuções amostradas o agente chamou a ferramenta**, e ela devolveu a planilha
inteira:

```json
{"row_number":2,"prescritor":"Dr. Gustave Camargo","crm":"","uf_crm":"",
 "canal":"","atendente":"Maria Carolina","ativo":"SIM"}
```

A planilha tem **76 prescritores, todos os 76 com atendente atribuído**, 6
atendentes distintos (Ariadine 29, Maria Carolina 26, Luana 6, Guilherme 6,
Nicole 5, Matheus 4) e **zero com CRM preenchido**.

Ou seja: o agente consultou, recebeu o nome do atendente, e mesmo assim emitiu
`[[ROTA: atendente]]`.

## Por quê — e a parte que é erro meu

Na rodada 2 eu classifiquei "rota vindo com nome de pessoa" como **defeito** e
construí a validação de vocabulário no `Extrai Rota`, que só aceita
`atendente`, `alcada`, `farmaceutico`, `expedicao`, `financeiro`. Qualquer outra
coisa vira `fora_da_lista` e derruba o `contrato_ok`.

O agente provavelmente estava fazendo a coisa certa e eu o treinei para parar.
Desde então todo relatório meu de "rota" mediu conformidade com uma lista que eu
mesmo escrevi, não acerto de encaminhamento.

## O que "dar uma rota" deveria significar

São **duas decisões diferentes**, e misturá-las foi o erro de desenho:

| decisão | natureza | de quem é |
|---|---|---|
| setor / escalonamento | julgamento sobre a conversa | **do agente** |
| atendente nomeado | consulta determinística prescritor → atendente | **de um nó**, não do agente |

Pedir a um modelo que memorize 76 linhas e faça o join é caro (12 KB injetados
por chamada) e frágil. Um `Code` faz isso com exatidão e custo zero.

## Proposta para a rodada 10

1. **`Anexa Prescritor` passa a resolver o atendente** e emitir
   `rota_prescritor` (nome) e `prescritor_match` (`exato` / `aproximado` /
   `nao_encontrado`). É a pendência aberta desde a rodada 4.
2. **Encolher ou remover a ferramenta de planilha do agente.** Ele deixa de ser
   responsável por saber quem é o atendente; segue decidindo setor e
   escalonamento.
3. **Reavaliar a validação de vocabulário** — ela continua útil para o setor, mas
   não pode ser lida como "acerto de rota".
4. **Preencher o `crm`.** Hoje o join é por nome, com a fragilidade já registrada
   em `prescritores-crm-resultado.md` (Artur/Arthur, "Neto"/"Filho", o falso
   positivo do Rafael Costa). Os PDFs entregam CRM com UF — é o caminho.

## Cuidado com a validação

Comparar `rota_prescritor` contra `atendente_esperado` tirado **da mesma
planilha** é circular: mede se o join funciona, não se o encaminhamento está
certo. Gabarito de verdade é quem **de fato** atendeu a conversa em produção,
que está no FC0M200. Isso precisa ser montado antes de qualquer número de
"acerto de rota" valer alguma coisa.
