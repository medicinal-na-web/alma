# Agente de IA no atendimento — escopo de intervenção e plano de estudos

Documento de desenho. Complementa `claude/analise-aberturas-atendimento.md` (estatística das aberturas).

Data: 15/08/2026

---

## Postura definida

Três papéis, na ordem de risco crescente:

1. **Resolutivo em informações padronizadas** — responde sozinho o que é factual e verificável.
2. **Encaminhamento por setor** — classifica e roteia, sem resolver.
3. **Condução por inatividade** — acompanha e posiciona, explicitamente **não resolutivo**.

O que fica fora nesta primeira versão: preço, desconto, prazo prometido, qualquer orientação farmacêutica.

---

## Descoberta que destrava a medição

`FC0M000.ID` = `fc0m200.idpedido`. Confirmado por amostra (ID 733964, com `CDFUNOP 5129` batendo com o atendente das mensagens).

`FC0M000` é a tabela de desfecho e tem tudo que faltava:

| Campo | Uso |
|---|---|
| `IDSTATUSPEDIDO`, `IDSTATUSPEDIDOWEB` | desfecho do atendimento |
| `VRTOT`, `VRLIQ`, `PTDSC`, `VRDSC` | valor cotado, valor fechado, desconto concedido |
| `STATUSPAGO`, `FLG_PAGO`, `DTPAGAMENTO` | pagamento |
| `TIPORETIRADA`, campos de endereço/CEP | entrega ou retirada |
| `CDFUNOP`, `CDCONOP` | atendente responsável |
| `NRPEDIDO`, `CDFILPEDIDO` | número do pedido no ERP |
| `DTCRIACAOWEB`, `DTAULTATUALIZACAOWEB` | janela do atendimento |
| `IDCANALCRIACAOWEB`, `IDCANAL_ATUAL` | canal |
| `TEMPOEXPIRACAO`, `ENVRESPAUTOMATICA` | já existe conceito de expiração e resposta automática |

`FC0M100` é a ponte para o item cotado: `IDPEDIDO` + `NRORC`/`SERIEO` (o número `ORC:` que aparece nas mensagens) + `VRTOT`/`VRLIQ` + `IDSTATUSITEMPEDIDO`.

`FC0M240` é o log de entrega/leitura por mensagem (`IDMSG`, `IDSTATUS`, `DATA_STATUS`) — insumo para medir latência real e se o cliente leu.

### Duas consequências de arquitetura

**O Firebird está atual, o espelho Postgres não.** `FC0M100.DTALT` chega a 21/08/2026; o `dtmsg` máximo no Postgres é 20/06/2026. Um agente que responda status de pedido lendo o espelho vai **mentir para o cliente**. Ou ele lê o Firebird ao vivo, ou o sync passa a ser quase tempo real. Não é detalhe de infra — é requisito de correção.

**`idpedido` não é uma conversa, é uma thread longa.** O ciclo 733964 foi criado em 21/10/2024 e ainda recebia mensagens em 05/03/2025. Média de 20 mensagens por ciclo. Para lógica de inatividade o agente precisa de um conceito de **sessão** (intervalo maior que N horas = nova sessão), que não existe na base. Definir N é um estudo.

---

## Papel 1 — resolutivo em informações padronizadas

Candidatos, com volume medido na janela de 12 meses:

| Interação | Volume | Fonte do dado | Guardrail |
|---|---|---|---|
| Status e prazo do pedido | 11.628 ciclos (6,4%) | `FC0M000.IDSTATUSPEDIDO`, `STATUSPAGO`, `NRPEDIDO` | só responde se achar o pedido; nunca estima prazo novo |
| Acusar recebimento de receita | 95.191 ciclos (52,2%) têm anexo | evento da própria mensagem | não interpreta a receita, só confirma recebimento e informa o fluxo |
| Coleta e confirmação de endereço | 27.901 ciclos (15,3%) | campos de endereço da `FC0M000` | grava, não decide taxa |
| Reenvio de link de pagamento | subgrupo de 32.450 (17,8%) | link do ERP | reenvia o mesmo; não cria condição nova |
| Horário e disponibilidade de catálogo | 4.313 ciclos (2,4%) | cadastro | responde existência, nunca preço |

O maior deles — acusar recebimento de receita — é o que menos exige do agente e o que mais muda a experiência: metade das conversas começa com um anexo, e hoje o cliente fica sem sinal até um humano abrir.

## Papel 2 — encaminhamento por setor

A classificação por tema já existe e funciona. O roteamento natural:

- técnica / viabilidade de manipulação → farmacêutico
- negociação e desconto → quem tem alçada
- logística e entrega → expedição
- pagamento → financeiro
- status → pode ser resolvido no papel 1, sem encaminhar

**Lacuna:** não existe (ainda) mapa de `cdfunop` → setor. `FC0M000` tem `CDFUNOP` e `CDCONOP`, mas a tabela de funcionários e sua lotação não foi localizada. Sem isso, roteamento é chute.

## Papel 3 — condução por inatividade

É onde o dado é mais rico e o risco menor. E há um achado forte:

**A operação já faz isso à mão.** O template *"Vi que já enviei o orçamento há alguns minutos. Vamos prosseguir com o pedido?"* aparece **9.419 vezes em 9.062 ciclos** nos últimos 12 meses. Existe outro: *"teve tempo de analisar o orçamento"*, com 461 usos em 424 ciclos.

Mas 9.062 ciclos contra **98.881 com orçamento** significa **cobertura de 9,2%**. Nove de cada dez orçamentos enviados nunca recebem follow-up. O agente não precisa inventar comportamento novo — precisa industrializar um comportamento que a casa já reconhece como correto e só consegue executar em 9% dos casos.

Três gatilhos de inatividade:

1. **Orçamento enviado, cliente calado** — o caso acima. Não resolutivo: reposiciona e pergunta se pode seguir.
2. **Cliente esperando o atendente** — silêncio da farmácia após pergunta do cliente. Depende do estudo de latência.
3. **Chegada fora do horário** — 7,1% das aberturas (~13 mil/ano), incluindo ~500 de madrugada. Acusa recebimento, informa quando será atendido.

---

## Plano de estudos

Em ordem de dependência. Os três primeiros são pré-requisito para escrever a instrução.

### 1. Dicionário de status — bloqueante

`IDSTATUSPEDIDO = 4` cobre 208.237 de ~216 mil pedidos (96%). Um status que cobre quase tudo não separa desfecho. O mesmo vale para `IDSTATUSITEMPEDIDO`, onde 1 e 4 somam 99,9%.

Sem o significado desses códigos não há como dizer se um atendimento converteu. **A tabela de domínio não foi localizada no Firebird** — pode estar só no código do CRM. Perguntar ao Diogenes ou ao fornecedor do Fórmula Certa.

Alternativa se o dicionário não vier: definir conversão por proxy — existe `NRPEDIDO` no ERP? `FLG_PAGO = 1`? `VRLIQ > 0`? Menos preciso, mas mensurável.

### 2. Latência de resposta

Calcular, dentro de cada ciclo, o intervalo entre mensagem do cliente e a resposta seguinte do atendente. Dá a distribuição real de espera, por horário e por atendente, e define o limiar do gatilho 2. Computável hoje, só com `fc0m200`. O `FC0M240` refina, mostrando se a mensagem foi lida.

### 3. Definição de sessão

Histograma dos intervalos entre mensagens consecutivas do mesmo `idpedido`. O vale natural na distribuição define o N que separa "mesma conversa" de "conversa nova". Sem isso o agente confunde thread com sessão e manda follow-up de algo resolvido há três semanas.

### 4. Efeito do follow-up manual — experimento natural

Já existe grupo de tratamento (9.062 ciclos que receberam o nudge) e grupo de controle (os ~90 mil que não receberam). Comparar conversão entre os dois, controlando por valor do orçamento e atendente.

Se o nudge manual eleva conversão, o retorno de industrializá-lo fica quantificado antes de qualquer linha de código. Se não eleva, economizamos a construção. Depende do estudo 1.

### 5. Conversão por tema de abertura

Cruzar os temas da `ia_ciclo_intencao` com o desfecho da `FC0M000`. Responde qual tipo de conversa mais escapa, e portanto onde o agente deve entrar primeiro. Depende do estudo 1.

### 6. Mapa atendente → setor

Localizar a tabela de funcionários e lotação. Pré-requisito do papel 2.

### 7. Repertório dos melhores atendentes

Comparar atendentes por conversão e desconto médio concedido, e extrair o repertório de frases dos melhores. Vira a voz do agente — e evita que ele soe como um bot genérico numa operação que hoje trata cliente pelo nome.

### 8. Higiene de dados

- Acentuação perdida na `mensagemdescrweb` — corrigir no n8n (ler Firebird como WIN1252). Sem isso, qualquer classificação semântica trabalha com texto mutilado.
- Mensagens de atendente com `cdfunop` nulo — o agente pode confundir a fala da farmácia com a do cliente. Usar `idcanalcriacao = 10` como critério auxiliar até resolver na origem.

---

## O que já dá para escrever na instrução

Independente dos estudos:

- os nove grupos de intenção e seus sinais de reconhecimento
- a regra de que a primeira mensagem é ruído e a intenção mora entre a 2ª e a 4ª fala
- a fronteira do que o agente nunca decide: preço, desconto, prazo, orientação farmacêutica
- o comportamento fora do horário
- o texto do acuse de recebimento de receita
- o tom, derivável da amostra já lida

## O que precisa esperar

- limiares de tempo dos gatilhos de inatividade (estudos 2 e 3)
- prioridade entre os grupos (estudo 5)
- regras de encaminhamento (estudo 6)
- justificativa de retorno do follow-up automático (estudo 4)
