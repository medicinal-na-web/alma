# Regras de lotes e ciclos — versão 2

**Data:** 23/11/2026 · **Situação:** proposta para aprovação do Ricardo. Nada disto está implementado; a ponte está pausada e o coletor segue rodando.

Substitui a regra da versão 1 descrita em `monica-sombra-producao.md` (lote fecha em 5 min dos dois lados; sessão por 12h de silêncio; todo `MensagemEnviada: true` conta como atendente).

## 1. Objetivo

Comparar, ao longo de um **ciclo de atendimento inteiro**, o que a farmácia fez e o que a Monica faria, para treinar a Monica a conduzir grande parte do atendimento.

Para isso a conversa é organizada em três níveis:

| Nível | O que é |
|---|---|
| **Mensagem** | cada evento gravado em `moby_mensagens` |
| **Lote** | um turno: tudo o que um lado disse antes de o outro falar |
| **Ciclo** | um atendimento, do primeiro contato (ou retomada) até o encerramento |

## 2. Base e escopo

1. Fonte: `public.moby_mensagens`, alimentada pelo coletor a partir do `Webhook Moby - Producao`.
2. A cópia duplicada de cada mensagem (`Produto: moby60`) já é descartada na coleta.
3. Uma **conversa** é o par *cliente × número da farmácia*. O mesmo cliente falando com dois números da farmácia são duas conversas.
4. Ordem das mensagens: horário de envio (`enviado_em`); em empate, ordem de chegada (`execucao_id`).
5. Horários sempre em America/Sao_Paulo.

## 3. Classificação de cada mensagem

Toda mensagem recebe um **papel**. A classificação é feita nesta ordem; vale a primeira regra que casar.

### 3.1 Mensagens do cliente

| Papel | Regra |
|---|---|
| `cliente` | toda mensagem com `MensagemEnviada: false` |

### 3.2 Mensagens da farmácia (`MensagemEnviada: true`)

| Ordem | Papel | Regra | Exemplos |
|---|---|---|---|
| 1 | `marco_pesquisa` | mensagem da farmácia que chega com `Produto: phusion`, ou texto que começa por "Chegou a hora de pedir sua contribuição" | pesquisa de satisfação (962 envios em 2,5 dias) |
| 2 | `marco_encerramento` | texto que começa por "Prezado cliente, 😊 Encerramos este atendimento" | encerramento formal (53) |
| 3 | `marco_retomada` | texto que começa por um dos modelos de reabertura da tabela 3.3 | "Seu pedido está aguardando aprovação…" |
| 4 | `humano` | todo o resto | respostas digitadas e respostas prontas disparadas pelo atendente |

Consequências:

- **Marco não é resposta de atendente.** Não entra em lote, não desliga a Monica, não é comparado com ela.
- **Resposta pronta usada no meio do atendimento é `humano`.** "Segue o orçamento solicitado." foi enviada em mediana 36 min depois do cliente falar: é ação de atendente, mesmo sendo texto fixo.

### 3.3 Modelos de reabertura (marco_retomada) e a etapa que cada um indica

Enviados mais de um dia depois da última fala do cliente, quando a janela de 24h do WhatsApp já fechou.

| Texto começa por | Etapa registrada | Envios |
|---|---|---|
| "Olá! 😊 Seu pedido está aguardando aprovação." | `aguardando_aprovacao` | 397 |
| "Olá! 😊 Aqui é da Medicinal. Estamos retomando seu atendimento" | `retomada_generica` | 117 |
| "Olá, preciso de mais informações sobre sua solicitação." | `pedindo_informacao` | 101 |
| "Olá! 👋 Tudo bem? Aqui é a Medicinal 💙 Para que possamos te atender" | `pedindo_informacao` | 97 |
| "Olá! Estou entrando em contato para informar que conseguimos um valor" | `oferta_de_valor` | 79 |
| "Olá! 🎉 Seu pedido foi aprovado!" | `pedido_aprovado` | 43 |
| "Olá! 😊 Seu pedido foi recebido!" | `pedido_recebido` | 42 |
| "Olá! Somos da Medicinal. Recebemos a sua prescrição encaminhada" | `prescricao_recebida` | 40 |

### 3.4 Sinais de etapa dentro de mensagens humanas

Não mudam o papel (continua `humano`), mas marcam a etapa do ciclo.

| Texto começa por | Sinal |
|---|---|
| "Segue o orçamento solicitado." · "Acesse o link para visualizar os dados do seu orçamento" · "Segue a proposta do seu tratamento personalizado." | `orcamento_enviado` |
| "Vamos prosseguir com o pedido?" | `cobranca_de_decisao` |
| "Consegui uma condição especial pra concluir o seu pedido" | `negociacao` |
| "Seu pedido foi confirmado!" | `pedido_confirmado` |
| "Olá! Tudo bem? 😊 Aqui é o Júnior" · "Olá! Sou o consultor Matheus Franco" · "Olá, tudo bem? Sou a vendedora Carol" · "Oi, Tudo bem? Sou a Ariadine" | `apresentacao` (e identifica o atendente) |

### 3.5 Texto repetido que não está nas tabelas

Toda semana, os textos da farmácia que se repetem 25 vezes ou mais e não estão nas tabelas 3.3 e 3.4 entram numa lista de **modelos a classificar**. Até serem classificados, valem como `humano`. Assim um modelo novo não passa despercebido nem é tratado como marco por engano.

## 4. Ciclo

### 4.1 Quando um ciclo começa

Um ciclo abre na primeira mensagem que chega **sem ciclo aberto** naquela conversa. A origem fica registrada:

| Origem | Mensagem que abriu |
|---|---|
| `cliente` | mensagem do cliente |
| `retomada` | um `marco_retomada` (a farmácia reabriu por modelo) |
| `contato_ativo` | mensagem `humano` da farmácia sem o cliente ter falado |

### 4.2 Quando um ciclo termina

O ciclo fecha no primeiro destes eventos:

| Fim | Regra |
|---|---|
| `pesquisa` | chegou um `marco_pesquisa` |
| `encerramento` | chegou um `marco_encerramento` |
| `silencio` | 24 horas sem mensagem de nenhum lado |

Se chegarem encerramento e pesquisa em sequência, o ciclo fecha no primeiro e o segundo fica anexado a ele como marco final, sem abrir ciclo novo.

### 4.3 Depois do fim

- Mensagem do cliente em até 24h depois de um `marco_pesquisa` é tratada como **resposta à pesquisa**: fica anexada ao ciclo encerrado, marcada `pos_pesquisa`, e não aciona a Monica.
- Se depois disso um atendente humano responder, ou o cliente escrever de novo após essa primeira resposta, abre-se **ciclo novo**.
- Qualquer mensagem depois de fim por `silencio` abre ciclo novo.

### 4.4 Ciclos descartados

Ciclo **sem nenhuma mensagem de cliente** (disparo sem resposta) é contado, mas não entra em comparação nem aciona a Monica. Em 2,5 dias foram cerca de 1.000 de 2.276.

### 4.5 O que se registra por ciclo

- origem e fim;
- início, fim e duração;
- quantidade de lotes de cada lado e de marcos;
- **etapas alcançadas**, na ordem em que apareceram (`orcamento_enviado`, `aguardando_aprovacao`, `pedido_aprovado`, `pedido_confirmado`, …);
- tempo até a primeira reação humana;
- atendente identificado, quando houver `apresentacao`.

## 5. Lotes

Dentro de um ciclo, as mensagens `cliente` e `humano` são agrupadas em lotes alternados. Marcos ficam fora dos lotes, na linha do tempo do ciclo.

### 5.1 Lote do cliente — `rodN`

1. Abre na primeira mensagem `cliente` depois de um lote `resp`, de um marco, ou no início do ciclo.
2. Reúne as mensagens `cliente` seguintes.
3. **Fecha** no primeiro destes:
   - chega uma mensagem `humano` (fechado por `humano`);
   - passam **5 minutos desde a primeira mensagem do lote** (fechado por `tempo`);
   - o ciclo termina.
4. Se o cliente continua escrevendo depois dos 5 minutos sem resposta, abre-se o lote seguinte (`rod2` logo após `rod1`). Em 2,5 dias isso ocorreu em 8% dos lotes.
5. Um marco que chegue no meio **não fecha** o lote.

### 5.2 Lote do atendente — `respN`

1. Abre na primeira mensagem `humano` depois de um lote `rod`, de um marco, ou no início do ciclo.
2. Reúne **todas** as mensagens `humano` seguintes. **Não há limite de 5 minutos.**
3. **Fecha** no primeiro destes:
   - o cliente escreve (fechado por `cliente`);
   - o ciclo termina (fechado por `fim_ciclo`).
4. Um marco que chegue no meio não fecha o lote e fica registrado dentro do intervalo dele.

Para cada `resp` guarda-se:

| Campo | O que mede |
|---|---|
| primeira reação | tempo da última mensagem do cliente até a **primeira** mensagem do lote |
| resposta completa | tempo da última mensagem do cliente até a **última** mensagem do lote |
| mensagens e anexos | quantidade de cada |
| sinais de etapa | os da tabela 3.4 presentes no lote |
| horário de cada mensagem | para reconstruir a sequência |

Exemplo:

```
10:00  cliente    "Quero orçamento dessa receita"          rod1
10:18  humano     "Bom dia! Vou verificar e já retorno"    ┐ resp1
11:05  humano     "Segue o orçamento solicitado..."        ┘ primeira reação 18 min · completa 65 min · sinal: orcamento_enviado
14:30  marco      "Seu pedido está aguardando aprovação"   marco_retomada: aguardando_aprovacao (não fecha nada)
15:10  cliente    "Pode fazer"                             rod2
15:12  humano     "Seu pedido foi confirmado!..."          resp2 · sinal: pedido_confirmado
15:40  marco      "Chegou a hora de pedir sua contribuição" marco_pesquisa → fim do ciclo
```

### 5.3 Numeração

`rod1, rod2, …` e `resp1, resp2, …` contam dentro do ciclo e recomeçam a cada ciclo.

### 5.4 Lote trivial do cliente

Um `rod` é **trivial** quando, sem anexo, o texto inteiro é só agradecimento, despedida ou reação: "obrigado(a)", "valeu", "de nada", "boa tarde" de despedida, 👍, 🙏, 😊 e variações.

**Não é trivial**, mesmo curto:

- qualquer confirmação ou decisão: "sim", "ok", "pode", "pode fazer", "quero", "fechado", "não";
- qualquer texto com pergunta;
- saudação que **abre** o ciclo ("bom dia" como primeira mensagem).

Confirmação curta logo depois de um `resp` com sinal `orcamento_enviado` é marcada `possivel_aprovacao`: é o momento mais importante do ciclo.

Lote trivial continua existindo como lote e aparece na comparação, mas não aciona a Monica.

## 6. Quando a Monica é acionada

### 6.1 Gatilho

A Monica é acionada **uma vez para cada `rod` fechado**, com o lote inteiro como entrada, exceto quando:

- o lote é trivial (5.4);
- o lote é `pos_pesquisa` (4.3);
- o lote tem só arquivo (PDF) e nenhum texto;
- o ciclo foi descartado (4.4).

### 6.2 O que ela recebe

1. **Entrada:** o texto do lote, mensagens separadas por quebra de linha, mais o primeiro anexo de imagem ou áudio.
2. **Memória:** os lotes reais anteriores **do mesmo ciclo**, em ordem. `rod` como fala do cliente, `resp` como fala da farmácia.
3. **Marcos anteriores do ciclo** entram na memória como nota de sistema, por exemplo "[sistema: enviado ao cliente o aviso de pedido aguardando aprovação]", para ela saber em que etapa a conversa está.
4. Ciclos anteriores do mesmo cliente **não** entram.

As respostas que a Monica deu em lotes anteriores nunca entram na memória: o cliente não as viu.

### 6.3 Agente ligado ou desligado

Regra pedida pelo Ricardo: registrar o desligamento quando o humano responde.

- `ligado`: lotes `rod` antes do primeiro `resp` do ciclo.
- `desligado_humano`: lotes `rod` depois do primeiro `resp` do ciclo.
- **Marco não desliga.** Um ciclo aberto por `marco_retomada` começa com o agente ligado.
- O primeiro `resp` de cada ciclo gera o evento `agente_desligado_humano` em `monica_sombra_eventos`.
- Na sombra a Monica responde nos dois estados; o estado fica gravado em cada resposta.

### 6.4 Quanto processar por dia

O custo medido foi de cerca de US$ 0,019 por lote. Para o gasto ser previsível:

1. **Meta diária** de lotes respondidos (proposta: 400, cerca de US$ 8 por dia). O teto conta só lotes respondidos, não tentativas.
2. **Prioridade** na escolha, até completar a meta:
   1. `rod1` de ciclos de origem `cliente` (primeiro contato);
   2. lotes anteriores ao sinal `orcamento_enviado`;
   3. lotes marcados `possivel_aprovacao`;
   4. demais lotes.
3. Dentro de cada prioridade, distribuição pelas horas do dia, para não gastar a meta toda de manhã.
4. Um ciclo escolhido é processado **inteiro**, lote a lote, para a comparação ser do ciclo completo.

### 6.5 Falhas

- Lote que falha volta à fila; até 3 tentativas, com 30 minutos entre elas.
- Seis falhas seguidas: a ponte passa a enviar um lote por rodada, só para testar, e volta ao normal no primeiro sucesso.
- Enquanto o coletor estiver recuperando histórico atrasado, a ponte não processa.

## 7. O que se compara

**Por lote:** texto do `rodN` × resposta da Monica × `resp` real completo, com ação e setor que a Monica escolheu, primeira reação e resposta completa do atendente, e estado do agente.

**Por ciclo:** a sequência inteira de lotes e marcos, as etapas alcançadas e o fim; ao lado, o que a Monica faria em cada ponto. É aqui que se vê se ela conduziria o atendimento até o orçamento e a aprovação ou se pararia no encaminhamento.

## 8. Convivência com o que já foi gravado

- As 528 respostas de 21/11 foram geradas pela regra da versão 1. Ficam guardadas e marcadas como `regra = 1`.
- Tudo o que for gerado daqui em diante leva `regra = 2`.
- Como as mensagens brutas estão todas em `moby_mensagens`, os lotes e ciclos da versão 2 podem ser recalculados sobre o período inteiro desde 21/11, sem custo de modelo.
- Os 1.899 lotes que falharam por falta de crédito são descartados; o que interessar deles será reprocessado já na versão 2.

## 9. Pontos para o Ricardo decidir

| # | Ponto | Proposta |
|---|---|---|
| 1 | Silêncio que encerra o ciclo | 24 horas (antes eram 12) |
| 2 | Lista de modelos de reabertura e etapas (3.3) | conferir se as etapas atribuídas estão certas |
| 3 | Respostas prontas contam como humano (3.4) | sim |
| 4 | Resposta do cliente à pesquisa | anexada ao ciclo encerrado, sem acionar a Monica |
| 5 | Lote trivial | só agradecimento, despedida e reação; confirmações nunca |
| 6 | Meta diária de lotes | 400 |
| 7 | Memória da Monica | só o ciclo atual |
| 8 | Monica responde também com o agente "desligado" | sim, marcado |

## 10. Limites conhecidos

- A base tem 2,5 dias (21 a 23/11), com um domingo no meio. Os tempos dos modelos de reabertura (mediana de 44 h) refletem o intervalo sábado–segunda; o que os dados sustentam é "mais de um dia depois".
- Só o primeiro anexo de cada lote vai para a Monica.
- Menos de 2% das mensagens da farmácia trazem assinatura de atendente; a identificação por `apresentacao` cobre só parte dos ciclos.
- O reconhecimento de modelos é por início de texto. Mudança de redação num modelo exige atualizar as tabelas 3.3 e 3.4; a lista semanal de 3.5 é a proteção contra isso.
