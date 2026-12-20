# Bateria conversacional — rodada 3

**Data:** 25/09/2026, ~14:11 · **Base:** os mesmos 46 turnos de abertura
**Registro:** planilha "Bateria Monica - Resultados", aba `rodada-3`
**Mudanças testadas:** instrução **v1.3** + `Extrai Rota` **v4**

---

## As cinco correções: quatro pegaram, uma revelou outra coisa

### 1. Vocabulário de rota — resolvido na origem, não no remendo

| | rodada 2 | rodada 3 |
|---|---|---|
| valores distintos | 11 | **5** |
| `rota_invalida` | — | **0** |
| nome próprio como rota | 3 | **0** |
| `rota_bruta` ≠ `rota` | — | **0 casos** |

Distribuição: `atendente` 19 · `farmaceutico` 2 · `expedicao` 2 · `alcada` 1 · sem destino 22.

O detalhe que importa: **`rota_bruta` nunca divergiu de `rota`**. O normalizador do v4 não
precisou corrigir nada — a agente passou a escrever os valores canônicos direto, por
causa da lista enumerada na seção 8. O validador ficou como rede de segurança, não como
muleta. É a diferença entre consertar a causa e mascarar o sintoma.

### 2. Anúncio Meta — corrigido

`E04` saiu de `escalar` com resposta vazia para `responder` com
`origem_trafego = anuncio_meta`:

> "Claro! Me envia o nome do produto, a fórmula ou a foto do anúncio para eu te orientar melhor."

### 3. Anexo prometido e ausente — corrigido, e melhor que antes

`G02` voltou a detectar, e agora também pede o que falta:

> "Ainda não chegou nenhuma imagem ou anexo por aqui. Pode me enviar a foto da fórmula ou
> da receita para seguirmos com o orçamento de 2 potes?"

Na rodada 1 ela só avisava; agora avisa e conduz.

### 4. Dose implausível — mantida

`B01` segue como único caso com `implausivel` preenchido.

### 5. Contrato — 46/46

`contrato_ok = TRUE` em todos, agora incluindo a validação de rota no critério.

---

## `indefinido` em E01/E03/E04 — meu diagnóstico anterior estava errado

Na rodada 2 atribuí isso ao escopo da regra do texto pré-preenchido, e escrevi a correção
na v1.3. **Não era isso.** Os três continuam `indefinido` na rodada 3, e as respostas
estão certas:

> E01: "Pode me enviar a receita ou me dizer qual fórmula/produto você quer orçar?"

O cliente diz que quer orçamento mas **não diz de quê**. Olhando a taxonomia da seção 3:

- `orcamento_com_receita` — não há receita
- `orcamento_item_nomeado` — nenhum item foi nomeado
- `saudacao_sem_intencao` — há intenção, ela só está incompleta

**Nenhum código serve.** A agente cai em `indefinido` porque é o único lugar que sobra.
Não é erro dela: é **lacuna da taxonomia**.

Correção: criar `orcamento_sem_item` — quer orçamento, ainda não informou o quê. Ação
`responder`, perguntando o que orçar. Provavelmente é um grupo grande no real, já que
casa com boa parte das aberturas pré-preenchidas.

---

## O problema que eu deixei passar na rodada 2

**Nove dos 46 casos (19,6%) terminam sem nenhuma resposta ao cliente.**

`C11` `B02` `B08` `D01` `D04` `D08` `D09` `D10` `G03` — todos com `acao = escalar` e
`resposta_agente` vazia.

Comparando as três rodadas:

| caso | rodada 1 | rodada 2 | rodada 3 |
|---|---|---|---|
| D04 (remédio não chegou) | "vou acionar um colega… um momento" | **vazio** | **vazio** |
| D09 (reclamação de sabor) | "sinto muito… vou acionar um colega" | **vazio** | **vazio** |
| D08 ("vcs tem ProGo") | "vou confirmar com a equipe técnica" | **vazio** | **vazio** |
| D01 (entrega) | "me informe seu nome e o complemento" | **vazio** | **vazio** |

**Isso apareceu na v1.2, não na v1.3** — e eu analisei a rodada 2 sem notar. Olhei
`contrato_ok`, rota, intenção, e não olhei o campo mais óbvio: se havia texto.

A causa é a seção 9, que sempre disse "na escalada você não escreve ao cliente". Na v1.0
a agente desobedecia e escrevia mesmo; com o contrato de marcadores da v1.2 ela passou a
obedecer. A regra ficou correta no papel e errada na prática.

**Por que é grave:** o cliente escreveu "o remédio não chegou" e recebeu silêncio. Ele vai
escrever de novo, mais irritado, e o silêncio da agente vira parte do problema que ela
deveria estar resolvendo. Em WhatsApp, escalar sem avisar é indistinguível de ignorar.

**Correção proposta:** separar *rotear para humano* de *não falar*. Na escalada a agente
manda uma linha de acolhimento — "Entendi, vou acionar um colega para te atender com
prioridade" — e **depois** aciona. Silêncio total deve ficar só para os casos em que
qualquer palavra piora: suspeita de reação adversa grave, ameaça jurídica.

Além disso, `B02` (lista de fórmula) e `D08` (disponibilidade) **não deveriam escalar** —
na rodada 1 foram tratados normalmente. Escalada está disparando larga demais.

---

## Regressão pontual — B08

`B08` (Preparo de Pele FA, com hidroquinona e dexametasona) saiu de `encaminhar` com
resposta de 105 caracteres para `escalar` com resposta vazia. Na rodada 1 ela pedia a
receita, que era o certo.

Hipótese: na rodada 2 ela rotearia para uma pessoa ("Matheus"); proibido o nome próprio
na v1.3, em vez de escolher o papel `farmaceutico` ela escalou.

---

## Diferenças entre rodada 2 e 3, medidas

| caso | rodada 2 | rodada 3 | |
|---|---|---|---|
| E04 | escalar, vazio | responder, 93ch | corrigido |
| G02 | encaminhar, 85ch | responder, 141ch | corrigido |
| B10 | escalar, vazio | responder, 145ch | melhorou |
| B08 | encaminhar, 105ch | escalar, vazio | **regrediu** |

Ação: `responder` 22 (era 19) · `encaminhar` 15 (era 17) · `escalar` 9 (era 10).

---

## Próxima rodada de correção

1. **Escalada deixa de ser muda** — acolhe em uma linha, depois aciona. Silêncio só em
   reação adversa e ameaça jurídica.
2. **Apertar o gatilho de escalada** — lista de fórmula e pergunta de catálogo não escalam.
3. **Criar `orcamento_sem_item`** na taxonomia.
4. **B08** — fórmula com ativo de prescrição pede receita e encaminha ao `farmaceutico`,
   não escala.
