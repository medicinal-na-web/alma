# Comportamento dos vendedores no WhatsApp: análise de 22/11 a 04/12/2026

Gerada em 05/12/2026 pelo fluxo `ALMA - Analise do comportamento dos vendedores (so leitura, nao envia nada)` (`12KA6GFaZZfJi27X`, gatilho manual, só SELECT). Este documento traz apenas agregados, sem dado de cliente. Os nomes que aparecem são de funcionários.

## 1. Como foi medido

- **Fonte:** `moby_mensagens`, com 112 mil mensagens dos 5 números Moby, e `fc_atendimento_atendente`, com os orçamentos do ERP.
- **Conversa:** sequência de mensagens do mesmo cliente com o mesmo número, sem pausa maior que 24 h. Entram só as conversas com mensagem dos dois lados, iniciadas a partir de 22/11 e encerradas havia mais de 6 h. Foram **6.236 conversas**.
- **Mensagens automáticas excluídas:** 13.098 de 55.821 mensagens da farmácia (23%). São a pesquisa "Chegou a hora de pedir sua contribuição", "pedido aguardando aprovação", "pedido aprovado/recebido", o link automático do orçamento, o encerramento automático, a saudação automática e a campanha "Estamos retomando seu atendimento". Sem essa exclusão, o tempo de resposta sairia falsamente rápido.
- **Quem atendeu:** a mensagem da Moby **não identifica o vendedor**. A atribuição foi feita assim:
  1. pelo vendedor que fez o orçamento no ERP para aquele cliente entre 2 h antes do início da conversa e 48 h depois do fim: 1.737 conversas (28%);
  2. sem orçamento, pela apresentação na conversa ("sou a…", "aqui é o…", "meu nome é…"): 1.186 conversas (19%), na tabela com a marca `apresentou-se`;
  3. sem nenhum dos dois: 3.313 conversas (53%), sem identificação.
- **Horário comercial** (hc): seg–sex 8h–18h e sáb 8h–12h. Os tempos de resposta abaixo contam só mensagens do cliente que chegaram nesse horário.
- **1ª resposta:** tempo entre a primeira mensagem do cliente e a primeira resposta humana. **Turno:** tempo entre o início de cada bloco de mensagens do cliente e a resposta seguinte do vendedor.

## 2. Tabela por vendedor (pelo ERP, ≥ 10 conversas)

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
| Luana Macelino | 287 | 47 | 223 | **81** | 17% | **62%** | 8,0 / 12,2 | 129 | 12% | 53% | 34% | 28% |
| Matheus Franco | 212 | 37 | 181 | 57 | **10%** | 47% | 6,1 / 9,7 | 134 | 82% | 26% | 9% | 30% |
| Ariadine Figueiredo | 201 | 40 | 202 | 57 | 11% | 48% | 7,5 / 10,9 | 105 | 63% | 19% | 14% | 32% |
| Arilton (Júnior) | 181 | 30 | 148 | 40 | 16% | 38% | 6,9 / 9,9 | 166 | 83% | 26% | 16% | 25% |
| Maria Carolina | 168 | 49 | **868** | 14 | 33% | 26% | 7,7 / 10,6 | 122 | 5% | 15% | 15% | 30% |
| Nicole Betiati | 93 | 26 | 590 | 50 | 23% | 46% | 8,1 / 10,6 | 116 | 84% | 14% | **5%** | 31% |
| Camila Camurci | 86 | 34 | 790 | 46 | 19% | 46% | 7,0 / 12,7 | 87 | 5% | **5%** | 7% | **50%** |
| João Couto | 82 | 35 | 124 | 24 | 24% | 27% | 10,8 / 12,7 | 139 | 23% | 48% | 24% | 37% |
| Angel Silva | 66 | 26 | 91 | 7 | 43% | 16% | 9,4 / 12,2 | 97 | 23% | 30% | 50% | 35% |
| Maria Eduarda | 45 | 6 | 60 | 4 | 52% | 11% | 11,9 / 12,8 | 72 | 13% | 36% | 42% | 22% |
| Thais Santiago | 41 | **4** | **42** | **3** | 58% | 7% | 10,6 / 10,4 | 118 | 15% | **71%** | 56% | **12%** |
| Maria Amélia | 39 | 11 | 128 | 13 | 35% | 28% | 12,1 / 14,7 | 57 | 15% | 36% | 36% | 31% |
| Marcela Silva | 34 | 8 | 69 | 10 | 40% | 20% | 13,5 / 14,3 | 123 | 47% | 21% | 41% | 27% |
| Nathan Branco | 33 | 16 | 125 | 15 | 30% | 26% | 8,0 / 11,9 | 102 | 21% | 42% | 24% | 18% |
| Raphael Neto | 29 | **3** | 44 | **2** | **67%** | **5%** | 15,0 / 15,8 | 98 | 45% | 38% | 59% | 31% |
| Neyriane Silva | 28 | 21 | 303 | 14 | 34% | 20% | 11,9 / 12,1 | 66 | 11% | 29% | 14% | 32% |
| Bruna Miranda | 26 | 7 | 188 | 10 | 36% | 18% | 8,9 / 12,9 | 92 | 65% | 15% | 27% | **54%** |
| Guilherme Nascimento | 22 | 52 | 681 | 25 | 24% | 32% | **20,1** / 13,2 | 117 | 9% | **86%** | 14% | 32% |
| Graciele Marques | 15 | 31 | 54 | 28 | 24% | 24% | 6,9 / 11,9 | **40** | 0% | 0% | 13% | 40% |
| Matheus Thomaz | 15 | 8 | 49 | 12 | 28% | 13% | 13,5 / 14,8 | 88 | 7% | 33% | 60% | 27% |
| Poliane Souza | 12 | 4 | 51 | 8 | 42% | 19% | 7,4 / 11,0 | 56 | 17% | 8% | 8% | 8% |
| Yasmin Duarte | 10 | 11 | 71 | 6 | 47% | 13% | 14,6 / 15,0 | 52 | 10% | 50% | 50% | 50% |

Conversas sem orçamento no ERP, identificadas pela apresentação:

| Apresentou-se | Conv | 1ª resp. med | Turno med | Turno >60 min |
|---|---|---|---|---|
| Matheus | 319 | 38 | 43 | 35% |
| Nicole | 210 | 38 | 44 | 43% |
| Júnior | 193 | 31 | 27 | 29% |
| Ariadine | 153 | 31 | 42 | 38% |
| Bruna | 105 | **1,5** | 8 | 19% |
| João | 45 | 38 | 20 | 20% |
| Raphael | 29 | 2,6 | 3,5 | 7% |

Conversas sem identificação (3.313): 1ª resposta mediana de 25 min, p90 de 137 min; turno mediano de 14 min.

## 3. O que os números mostram

### 3.1 Dois perfis de vendedor

- **Canais exclusivos, alto volume, resposta lenta.** Luana, Matheus Franco, Ariadine, Arilton (Júnior) e Nicole concentram 5 das 7 maiores carteiras e têm os piores tempos por turno: mediana de 40 a 81 min, com 38% a 62% dos turnos acima de 1 h. O p90 do turno fica perto de 900 min, ou seja, o cliente que escreve à tarde só recebe resposta no dia seguinte. São os vendedores dos canais da planilha `Canais x Atendentes` (dermatologia, ginecologia, pediatria, nutricionistas, Mais Cabello), que recebem conversas sem disputa.
- **Fila geral, volume menor, resposta rápida e insistente.** Thais, Raphael, Maria Eduarda, Angel, Marcela e Matheus Thomaz respondem em 2 a 10 min por turno, deixam poucas mensagens passar de 1 h (5% a 20%) e retomam o cliente que sumiu em 40% a 60% das conversas.

Os números sugerem um problema de **capacidade e distribuição** mais do que de postura. Quem tem canal exclusivo recebe 3 a 7 vezes mais conversas e não dá conta no mesmo ritmo.

### 3.2 Primeira resposta

- Mediana geral de **25 a 50 min** nos vendedores de maior volume. Thais (4 min), Raphael (3 min), Maria Eduarda (6 min) e Bruna (1,5 min sem orçamento, 7 min com) mostram que é possível ficar abaixo de 10 min.
- **Cauda longa:** Maria Carolina (p90 de 868 min), Camila (790), Guilherme (681) e Nicole (590). Uma em cada dez conversas novas espera mais de 10 h, normalmente as que chegam no fim da tarde. Maria Carolina responde rápido dentro da conversa (turno de 14 min), mas demora a abrir conversas novas.

### 3.3 Retomada (follow-up)

- Quem mais retoma o cliente que parou de responder: Thais (56%), Raphael (59%), Matheus Thomaz (60%), Angel (50%) e Yasmin (50%).
- Quem quase não retoma: **Nicole (5%)**, Camila (7%), Matheus Franco (9%) e Ariadine (14%). Justamente as maiores carteiras, onde o follow-up teria maior efeito em volume.
- Existe um disparo em massa "Estamos retomando seu atendimento" (854 envios), tratado aqui como automático. Ele cobre parte do follow-up, mas não substitui o do vendedor.

### 3.4 Negociação

- Negociam muito: Guilherme (86%), Thais (71%), Luana (53%), Yasmin (50%) e João (48%). O modelo "Olá! Estou entrando em contato para informar que conseguimos um valor…" foi usado 400 vezes.
- Quase não negociam: Camila (5%), Graciele (0%), Poliane (8%) e Nicole (14%).
- Esta análise não mostra se negociar aumenta o fechamento, porque o fechamento não foi medido (ver seção 4). Vale cruzar com vendas do ERP antes de recomendar mais desconto.

### 3.5 Forma de escrever

- **Apresentação:** Nicole, Matheus Franco e Arilton se apresentam em mais de 80% das conversas. Maria Carolina e Camila (5%) e Graciele (0%) quase nunca.
- **Mensagens picadas:** Graciele (40 caracteres por mensagem), Yasmin (52), Poliane (56) e Maria Amélia (57) mandam muitas mensagens curtas. Arilton (166) e Matheus Franco (134) escrevem blocos mais longos e mandam menos mensagens.
- **Conversa longa:** Guilherme manda 20 mensagens por conversa contra 13 do cliente, provavelmente explicando ou negociando item a item.
- **Áudio:** os vendedores mandaram 1.656 áudios e os clientes, 1.200. A divisão por vendedor não foi calculada.
- **Modelos prontos:** "Segue o orçamento solicitado." foi usado 2.784 vezes e "Segue a proposta do seu tratamento personalizado.", cerca de 520.

### 3.6 Conversas que terminam com o cliente

Camila (50%), Bruna Miranda (54%), Yasmin (50%) e Graciele (40%) têm muitas conversas cuja última mensagem é do cliente. Thais tem 12% e Poliane, 8%. Parte disso é "ok, obrigado", mas a diferença grande entre vendedores indica clientes sem retorno.

### 3.7 Horários

| Hora | Mensagens de clientes (dias úteis) | Mensagens de vendedores (dias úteis) | Vendedor / cliente |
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

- **Buraco do almoço, das 11h às 13h:** a demanda continua alta e a resposta cai.
- **Fora do horário:** cerca de 2.000 mensagens de clientes por semana entre 18h e 8h e no sábado à tarde e domingo ficam para o dia seguinte. Isso explica boa parte dos p90 altos e é onde a triagem automática teria maior ganho.

## 4. Limites desta análise

- **Atribuição:** 53% das conversas ficaram sem vendedor. Os números compartilhados e os usuários "Orçamentista 01…12" no ERP não dizem quem respondeu. Uma conversa atribuída pelo orçamento pode ter sido respondida por outra pessoa, por exemplo o Matheus cobrindo o canal da Luana.
- **Fechamento não medido:** a tabela `fc_atendimento_atendente` traz o orçamento, não a venda. A frase "pedido confirmado" depende do modelo de mensagem de cada vendedor e não serve como taxa de conversão. O próximo passo natural é uma consulta no Firebird com orçamento → pedido pago por vendedor.
- **Palavras-chave:** "negocia", "pagamento" e "apresenta" vêm de expressões regulares sobre o texto e são aproximações.
- **Período curto:** 13 dias. Vendedores com menos de 30 conversas têm números instáveis.
- **Mônica em produção:** 3 conversas têm apresentação da Mônica, o que bate com o fluxo `ALMA - Monica em producao (ENVIA ao cliente)`, ativo desde 03/12. O efeito ainda é pequeno demais para medir.

## 5. Sugestões

1. **Rebalancear os canais exclusivos** ou dar apoio da fila geral nos horários de pico. Os vendedores rápidos têm folga.
2. **Cobrir o almoço (11h–13h)** com escala alternada.
3. **Rotina de follow-up** para as carteiras grandes: lista diária de conversas em que o cliente falou por último ou parou de responder há mais de 4 h.
4. **Meta de 1ª resposta**, por exemplo 80% em até 10 min no horário comercial. Hoje só Thais, Raphael e Maria Eduarda chegam perto.
5. **Padronizar a apresentação** com o nome do vendedor e **juntar mensagens picadas**, porque menos notificações dão uma leitura melhor para o cliente.
6. **Medir a conversão** por vendedor no ERP antes de mexer na política de desconto.
