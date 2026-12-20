# Comportamento dos vendedores no WhatsApp: análise de 22/11 a 04/12/2026

Fluxo `ALMA - Analise do comportamento dos vendedores (so leitura, nao envia nada)` (`12KA6GFaZZfJi27X`), gatilho manual, só SELECT, com dois nós: `Parte 1 - conversas` e `Parte 2 - pos-orcamento`. Este documento traz apenas agregados, sem dado de cliente. Os nomes que aparecem são de funcionários.

> **Correção de 06/12:** a primeira versão deixou de fora a maior parte das conversas de vários vendedores, com a Maria Carolina como caso mais visível (168 conversas em vez de 405). Houve dois motivos:
>
> 1. **`fc_atendimento_atendente.primeiro_item` só tem a data**, com todas as horas em 00h00, e a regra procurava orçamento "a partir de 2 h antes da conversa". Agora o casamento é pela data.
> 2. **A frase "Meu nome é Carol" não era reconhecida.** A regex exigia dois espaços. Agora apelidos são ligados ao código do vendedor no ERP: Carol → Maria Carolina, Júnior → Arilton etc.
>
> Quando existem as duas fontes, a apresentação e o orçamento do ERP apontam o mesmo vendedor em 90% das conversas e 95% dos orçamentos.

## 1. Como foi medido

- **Fonte:** `moby_mensagens`, com 112 mil mensagens dos 5 números Moby, e `fc_atendimento_atendente`, com os orçamentos do ERP.
- **Conversa:** sequência de mensagens do mesmo cliente com o mesmo número, sem pausa maior que 24 h. Entram só conversas com mensagem dos dois lados, iniciadas de 22/11 a 04/12. Foram **6.666 conversas**.
- **Mensagens automáticas excluídas:** 13.098 de 55.821 mensagens da farmácia (23%). São a pesquisa de satisfação, "pedido aguardando aprovação", "pedido aprovado/recebido", o link automático do orçamento, o encerramento automático, a saudação automática e a campanha "Estamos retomando seu atendimento".
- **Quem atendeu:** a mensagem da Moby não identifica o vendedor. A atribuição foi feita assim:
  1. orçamento do cliente no ERP com data entre o início da conversa e o dia seguinte ao fim: 4.473 conversas (67%);
  2. sem orçamento, a apresentação na conversa ligada ao vendedor: 370 conversas (6%);
  3. sem nenhum dos dois: 1.816 conversas (27%), sem identificação.
- **Horário comercial** (hc): seg–sex 8h–18h e sáb 8h–12h. Os tempos contam só mensagens do cliente que chegaram nesse horário.
- **1ª resposta:** da primeira mensagem do cliente até a primeira resposta humana. **Turno:** do início de cada bloco de mensagens do cliente até a resposta seguinte do vendedor.

## 2. Tabela por vendedor (≥ 50 conversas)

Legenda das colunas:

- **Conv:** conversas atribuídas ao vendedor.
- **1ª resp. med/p90:** primeira resposta em minutos, mediana e percentil 90.
- **Turno med:** mediana do tempo de resposta por turno, em minutos.
- **Turno ≤5 min** e **Turno >60 min:** parte dos turnos respondida em até 5 min e em mais de 60 min.
- **Msg vend/cli:** mensagens por conversa, do vendedor e do cliente.
- **Car./msg:** caracteres por mensagem do vendedor.
- **Apresenta:** conversas em que o vendedor diz o próprio nome.
- **Negocia:** conversas em que o vendedor fala de desconto, "condição especial", "conseguimos um valor" ou "consigo chegar".
- **Retoma:** conversas em que o vendedor volta a escrever depois de mais de 4 h sem resposta do cliente.
- **Cliente por último:** conversas que terminam com mensagem do cliente.

| Vendedor | Conv | 1ª resp. med | 1ª resp. p90 | Turno med | Turno ≤5 min | Turno >60 min | Msg vend/cli | Car./msg | Apresenta | Negocia | Retoma | Cliente por último |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Matheus Franco | 581 | 38 | 155 | 48 | **11%** | 41% | 5,0 / 7,8 | 140 | **89%** | 16% | **7%** | 27% |
| Luana Macelino | 517 | 50 | 186 | **81** | 16% | **62%** | 6,9 / 10,7 | 135 | 82% | 46% | 29% | 27% |
| Ariadine Figueiredo | 490 | 37 | 166 | 52 | 13% | 45% | 6,2 / 8,9 | 111 | 68% | 16% | 12% | 29% |
| Arilton (Júnior) | 480 | 31 | 144 | 34 | 19% | 33% | 5,8 / 8,1 | 168 | 76% | 22% | 12% | 23% |
| **Maria Carolina (Carol)** | **405** | 42 | 178 | **16** | **33%** | 25% | 6,7 / 8,8 | 126 | 54% | 16% | 11% | 24% |
| Nicole Betiati | 383 | 34 | 172 | 46 | 24% | 45% | 7,2 / 9,3 | 125 | 86% | 11% | **7%** | 25% |
| João Couto | 326 | 33 | 116 | 19 | 26% | 23% | 8,3 / 9,7 | 151 | 72% | 35% | 20% | 29% |
| Angel Silva | 184 | 21 | 81 | 6 | 45% | 14% | 7,5 / 10,1 | 104 | 63% | 27% | 34% | 27% |
| Camila Camurci | 179 | 34 | 216 | 46 | 20% | 45% | 6,0 / 10,2 | 89 | **6%** | 6% | **6%** | 37% |
| Maria Amélia | 159 | 10 | 89 | 14 | 34% | 27% | 9,0 / 10,5 | 56 | 16% | 29% | 28% | 24% |
| Maria Eduarda | 150 | 7 | 59 | **4** | 54% | 8% | 9,7 / 10,4 | 75 | 11% | 30% | **39%** | 17% |
| Nathan Branco | 128 | 21 | 87 | 14 | 30% | 20% | 6,4 / 8,9 | 118 | 52% | 29% | 17% | 16% |
| Thais Santiago | 123 | **5** | **42** | **4** | 58% | 7% | 10,2 / 10,4 | 123 | 15% | 38% | 28% | **11%** |
| Bruna Miranda | 121 | **2** | 29 | 7 | 44% | 14% | 6,0 / 8,7 | 82 | 88% | 8% | 14% | **44%** |
| Marcela Silva | 109 | 6 | 68 | 9 | 39% | 16% | 11,3 / 12,0 | 122 | 45% | 21% | 31% | 22% |
| Neyriane Silva | 85 | 21 | 171 | 10 | 38% | 17% | 9,9 / 10,5 | 65 | 13% | 31% | 17% | 31% |
| Raphael Neto | 81 | **1** | **19** | **2** | **68%** | **5%** | 13,3 / 14,0 | 100 | 58% | 30% | 36% | 32% |
| Matheus Thomaz | 75 | 29 | 88 | 9 | 38% | 17% | 7,7 / 9,9 | 83 | 4% | 20% | 29% | 28% |
| Guilherme Nascimento | 66 | 44 | 189 | 17 | 31% | 27% | **17,6** / 9,3 | 193 | 26% | **80%** | 5% | 27% |
| Graciele Marques | 62 | 31 | 92 | 17 | 30% | 24% | 4,7 / 7,5 | **55** | 3% | 3% | 10% | 40% |
| Yasmin Duarte | 55 | 5 | 70 | 4 | 53% | 9% | 6,9 / 6,8 | **54** | 20% | 15% | 22% | 16% |
| Poliane Souza | 53 | 10 | 83 | 11 | 34% | 18% | 5,8 / 8,0 | 68 | 9% | 9% | 9% | 23% |

Sem identificação (1.816 conversas): 1ª resposta mediana de 31 min, turno mediano de 20 min.

## 3. O que os números mostram

### 3.1 Dois perfis, com uma exceção

- **Grandes carteiras, resposta lenta dentro da conversa.** Matheus Franco, Luana, Ariadine, Nicole, Camila e Arilton têm turno mediano de 34 a 81 min, com 33% a 62% das respostas acima de 1 h. São os canais exclusivos da planilha `Canais x Atendentes`.
- **Maria Carolina é a exceção.** Tem a 5ª maior carteira (405 conversas) e responde dentro da conversa como os vendedores rápidos: turno de 16 min, um terço das respostas em até 5 min. O ponto fraco dela é a **primeira resposta**, com mediana de 42 min, igual à das outras grandes carteiras.
- **Fila geral, volume menor, resposta rápida.** Raphael, Thais, Maria Eduarda, Yasmin, Angel e Bruna respondem por turno em 2 a 7 min e retomam mais o cliente.

Os números sugerem um problema de **capacidade e distribuição** mais do que de postura. Quem tem canal exclusivo recebe de 3 a 10 vezes mais conversas.

### 3.2 Primeira resposta

- Nas grandes carteiras, a mediana fica entre 31 e 50 min e o p90 entre 144 e 216 min. Raphael (1 min), Bruna (2), Thais (5), Yasmin (5) e Marcela (6) mostram que é possível responder em poucos minutos.

### 3.3 Retomada (follow-up)

- Mais retomam: Maria Eduarda (39%), Raphael (36%), Angel (34%), Marcela (31%), Luana (29%) e Thais (28%).
- Quase não retomam: **Matheus Franco e Nicole (7%)**, Camila (6%) e Guilherme (5%). Maria Carolina, Ariadine e Arilton ficam entre 11% e 12%.

### 3.4 Negociação

- Guilherme (80%), Luana (46%), Thais (38%) e João (35%) negociam muito.
- Camila (6%), Graciele (3%), Bruna (8%) e Poliane (9%) quase não negociam.

### 3.5 Forma de escrever

- **Apresentação:** Matheus Franco, Bruna, Nicole, Luana, Arilton e João se apresentam em mais de 70% das conversas; Maria Carolina, em 54%. Camila (6%), Matheus Thomaz (4%) e Graciele (3%) quase nunca.
- **Mensagens picadas:** Graciele, Yasmin e Maria Amélia escrevem de 54 a 56 caracteres por mensagem. **Mensagens longas:** Guilherme (193 caracteres e 17,6 mensagens por conversa) e Arilton (168).

### 3.6 Conversas que terminam com o cliente

Bruna (44%), Graciele (40%) e Camila (37%) contra Thais (11%) e Nathan (16%).

### 3.7 Horários (dias úteis)

| Hora | Mensagens de clientes | Mensagens de vendedores | Vendedor / cliente |
|---|---|---|---|
| 06h–07h | 1.075 | 201 | 0,19 |
| 08h | 3.138 | 2.550 | 0,81 |
| 10h | 6.650 | 5.498 | 0,83 |
| **11h** | 5.178 | 3.419 | **0,66** |
| **12h** | 3.454 | 1.936 | **0,56** |
| 13h | 3.980 | 2.932 | 0,74 |
| 15h | 5.611 | 4.604 | 0,82 |
| 18h | 1.638 | 889 | 0,54 |
| 19h–23h | 945 | 27 | 0,03 |

- **Buraco do almoço, das 11h às 13h.**
- **Fora do horário:** cerca de 2.000 mensagens de clientes por semana ficam para o dia seguinte.

---

# Parte 2: comportamento depois do envio do orçamento

## 4. Como foi medido

- **Orçamento enviado:** mensagem com "Segue o orçamento/a proposta" ou o link automático "Acesse o link para visualizar os dados do seu orçamento". Envios ao mesmo cliente em menos de 48 h contam como um. Foram **2.994 orçamentos** de 23/11 a 01/12, cada um acompanhado por **72 h**.
- **Vendedor:**
  - orçamento no ERP com data no mesmo dia ou no dia anterior ao envio: 1.923 (64%);
  - sem orçamento no ERP, a apresentação nos 3 dias anteriores: 621 (21%);
  - sem identificação: 442 (15%).
- **Reação do cliente:** primeiras mensagens do cliente nos 30 min depois que ele volta a falar, classificadas por palavras-chave:
  - **preço/pagamento:** "caro", "desconto", "valor", "parcela", "pix"…
  - **aceite:** "pode fazer", "quero", "fechado"…
  - **adiar:** "vou pensar", "depois", "te retorno"…
  - **dúvida:** tem "?".
  - **outro:** o resto.
- **Follow-up:** mensagem humana do vendedor mais de 1 h depois do orçamento e antes de o cliente responder.
- **Limite:** vendedores que mandam o orçamento com outra frase ficam subcontados. O caso da Camila, com só 40 orçamentos detectados, deve ser conferido.

## 5. Visão geral

**O cliente responde rápido ou não responde mais.**

| Resposta do cliente ao orçamento | Orçamentos | % |
|---|---|---|
| em até 1 h | 1.742 | 58% |
| em até 4 h | 2.130 | 71% |
| em até 24 h | 2.394 | 80% |
| em até 72 h | 2.515 | 84% |
| **não respondeu em 72 h** | **479** | **16%** |

**Reação do cliente:**

| Reação | Orçamentos | % |
|---|---|---|
| preço/pagamento | 694 | 23% |
| aceite | 511 | 17% |
| dúvida | 422 | 14% |
| adiar | 106 | 4% |
| áudio | 58 | 2% |
| outro | 724 | 24% |
| sem resposta | 479 | 16% |

**O que o vendedor faz em cada caso:**

| Reação do cliente | Vendedor responde em (mediana) | Vendedor negocia | Manda link de pagamento |
|---|---|---|---|
| **aceite** | **30 min** | 23% | **59%** |
| preço/pagamento | 23 min | **42%** | 52% |
| adiar | 12 min | 42% | 26% |
| dúvida | 39 min | 22% | 41% |
| outro | 47 min | 21% | 33% |

- **O cliente que diz "pode fazer" espera, na mediana, 30 min.** Em 41% dos aceites não há link de pagamento em 72 h. Parte disso pode ser o fluxo automático "pedido aguardando aprovação".
- **58% das objeções de preço ficam sem proposta.**

**Pouco follow-up.**

| Indicador | Valor |
|---|---|
| Orçamentos em que o vendedor procurou o cliente antes de ele responder | 437 (15%) |
| ...entre 1 e 4 h depois do orçamento | 188 |
| ...entre 4 e 24 h | 197 |
| ...entre 24 e 72 h | 52 |
| Cliente em silêncio 4 h depois do orçamento | 864 |
| ...e o vendedor não procurou nas 72 h seguintes | **586 (68%)** |

- **Efeito do follow-up:** dos clientes em silêncio por 4 h, **56%** voltaram a falar quando procurados, contra **39%** sem procura. É correlação, não prova.
- **Primeiro follow-up mais comum:** "conseguimos um valor…" (93). A retomada começa com desconto.

## 6. Por vendedor (≥ 20 orçamentos)

Legenda das colunas:

- **Cliente respondeu:** cliente respondeu em até 72 h.
- **Vendedor procurou:** o vendedor voltou a procurar o cliente antes da resposta.
- **Silêncio sem procura:** dos clientes que não responderam, quantos o vendedor não voltou a procurar.
- **Responde à reação** e **Responde ao aceite (min):** mediana do tempo até o vendedor responder à primeira reação do cliente e ao aceite.
- **Negocia se preço:** vendedor negocia quando o cliente reclama do preço.
- **Link se aceite:** vendedor manda link de pagamento quando o cliente aceita.
- **Usa áudio:** vendedor mandou áudio depois do orçamento.

| Vendedor | Orç. | Cliente respondeu | Reação de preço | Vendedor procurou | Silêncio sem procura | Responde à reação (min) | Responde ao aceite (min) | Negocia se preço | Link se aceite | Usa áudio |
|---|---|---|---|---|---|---|---|---|---|---|
| Matheus Franco | 335 | 82% | 19% | **4%** | 90% | 62 | 67 | **63%** | 64% | 10% |
| Arilton (Júnior) | 311 | 85% | 24% | 10% | 77% | 36 | 29 | 34% | 74% | 3% |
| Ariadine Figueiredo | 273 | 88% | 23% | 14% | 46% | 58 | 68 | 31% | 57% | 11% |
| Nicole Betiati | 254 | **95%** | 32% | **3%** | **92%** | 61 | 57 | 33% | **91%** | 2% |
| João Couto | 232 | **68%** | 18% | 19% | 83% | 19 | 19 | 33% | 63% | 8% |
| **Maria Carolina (Carol)** | **197** | 85% | **34%** | 8% | 70% | **16** | **21** | 47% | 54% | 0% |
| Luana Macelino | 164 | 92% | 23% | **29%** | 29% | **104** | **117** | 40% | 35% | **42%** |
| Angel Silva | 109 | 88% | 22% | **33%** | 31% | **7** | **4** | 54% | 6% | 3% |
| Maria Amélia | 95 | 82% | 21% | **34%** | **6%** | 16 | **4** | 50% | 29% | 17% |
| Nathan Branco | 87 | 81% | 18% | 15% | 71% | 14 | 15 | 44% | 64% | 0% |
| Marcela Silva | 67 | 93% | 22% | 19% | **0%** | 22 | 6 | 53% | 29% | 0% |
| Thais Santiago | 64 | 83% | 17% | 19% | 64% | **4** | **2** | 46% | 50% | 5% |
| Maria Eduarda | 53 | 94% | 11% | 13% | 67% | **6** | **3** | 17% | 40% | **42%** |
| Neyriane Silva | 40 | 88% | 33% | 13% | 60% | 14 | 15 | 46% | 33% | 0% |
| Camila Camurci | 40 | **33%** | 8% | 5% | 93% | 96 | **177** | 0% | 33% | 10% |
| Raphael Neto | 40 | 88% | 33% | 23% | 0% | **2** | 5 | 31% | **100%** | 15% |
| Bruna Miranda | 38 | 76% | 13% | 24% | 11% | 13 | 58 | 40% | 63% | 8% |
| Poliane Souza | 31 | 74% | 23% | 13% | 75% | 9 | 1 | 14% | 0% | 0% |
| Guilherme Nascimento | 28 | 75% | 29% | 0% | 100% | 24 | 23 | **88%** | 0% | 4% |
| Matheus Thomaz | 27 | 89% | 19% | 11% | 67% | 8 | 3 | 40% | 14% | 0% |
| Yasmin Duarte | 23 | **52%** | 4% | 13% | 82% | 10 | 8 | 0% | 40% | 0% |
| Graciele Marques | 22 | 73% | 9% | 18% | 83% | 15 | 6 | 50% | 25% | 0% |

## 7. Leitura

1. **As grandes carteiras quase não procuram o cliente em silêncio.** Matheus Franco (4%), Nicole (3%), Maria Carolina (8%) e Arilton (10%) somam quase 1.100 orçamentos no período.
2. **Nicole é a que mais converte o aceite em link (91%)** e tem a maior taxa de resposta do cliente (95%), mas leva quase 1 h para responder à reação e quase não faz follow-up.
3. **Maria Carolina** é a única grande carteira que responde rápido depois do orçamento: 16 min à reação e 21 min ao aceite. É também a que mais recebe objeção de preço (34%) e contra-propõe em 47% dos casos. Os pontos a melhorar são o follow-up (8%) e o link no aceite (54%).
4. **Luana** é a que mais procura o cliente e mais usa áudio, mas responde ao aceite em quase 2 h (117 min).
5. **Rápidos depois do orçamento:** Thais, Angel, Maria Eduarda, Raphael e Maria Amélia respondem ao aceite em até 5 min.
6. **Atenção:** João Couto (68%), Yasmin (52%) e Camila (33%) têm baixa resposta do cliente ao orçamento. Vale olhar o formato do orçamento deles. No caso da Camila, também conferir se o orçamento é enviado com outra frase.

## 8. Limites

- **Fechamento não medido:** o ERP copiado traz o orçamento, não a venda. O próximo passo é ligar orçamento → pedido pago no Firebird.
- **Palavras-chave:** negociação, reação e link vêm de expressões regulares sobre o texto e são aproximações.
- **Atribuição por data:** se o mesmo cliente teve orçamentos de dois vendedores no mesmo dia, fica o primeiro na parte 1 e o mais recente na parte 2.
- **Período curto:** 13 dias.
- **Mônica em produção:** o fluxo `ALMA - Monica em producao (ENVIA ao cliente)` está ativo desde 03/12. O efeito dele ainda não aparece nos números.

## 9. Sugestões

1. **Prioridade para o aceite:** resposta e link em minutos.
2. **Cadência de follow-up** 4 h e 24 h depois do orçamento sem resposta, começando por "ficou alguma dúvida?" e deixando o desconto para o segundo toque.
3. **Roteiro para objeção de preço**, com a margem de negociação definida.
4. **Rebalancear os canais exclusivos** e **cobrir o almoço (11h–13h)**.
5. **Automatizar o follow-up** com a Mônica ou um lembrete, com o vendedor assumindo na resposta.
6. **Medir a conversão no ERP** antes de mexer na política de desconto.
