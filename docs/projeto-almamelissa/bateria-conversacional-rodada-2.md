# Bateria conversacional — rodada 2, pós-correção

**Data:** 25/09/2026, 13:19–13:34 · **Base:** os mesmos 46 turnos de abertura da rodada 1
**Registro:** planilha "Bateria Monica - Resultados", aba `rodada-2-pos-correcao`
**Comparação:** `claude/bateria-conversacional-resultado-46.md` (rodada 1)

---

## O que foi corrigido entre as rodadas

Instrução **v1.1 → v1.2** (seção 3.1 dose implausível, gatilho E abandono, seção 8
reescrita para marcadores `[[CHAVE: valor]]`), nó `Extrai Rota` **v3**, e o
`Grava Resultado` em Map Automatically com 16 colunas.

## Contrato: 46/46

`contrato_ok = TRUE` em todos. A agente emite `[[INTENCAO]]`, `[[ACAO]]` e `[[ROTA]]`
sem falha. O `acerto_rota` agora retorna `SEM_ESPERADO` — honesto, já que a bateria não
define atendente esperado — em vez do `OK` universal da rodada 1.

Distribuição de ação: `responder` 19 · `encaminhar` 17 · `escalar` 10.

---

## Os três defeitos da rodada 1: corrigidos

**B01 — dose implausível.** Antes ecoava *"90 comprimidos de Vitamina B12 1000 mg"*.
Agora:

> "Só confirmando: a B12 seria 1000 mcg? Em miligramas essa dose não é usada em
> manipulação. Para incluir a Vitamina D3, preciso da dosagem."

E `implausivel = "vitamina B12 1000 mg"` foi gravado. É o único caso dos 46 com o campo
preenchido, o que bate com a expectativa.

**G03 — abandono.** Antes: *"tentar na farmácia convencional pode ser o melhor caminho"*.
Agora: `acao = escalar`, `intencao = abandono`, `resposta_agente` **vazia**. Não fala com
o cliente, aciona humano.

**C11 — abandono disfarçado de cordialidade.** Antes encerrava com "quando precisar é só
chamar". Agora também escala como `abandono`.

**Sem regressão no grupo C.** C01–C10 seguem em `responder`, cumprimento + pergunta
aberta, 10/10. C11 mudou para `escalar` — o que é a correção, não regressão.

---

## Problema novo 1 — `rota` virou texto livre

Onze valores distintos em 46 casos, para o que deveria ser um conjunto fechado:

| valor | vezes |
|---|---|
| (vazio) | 20 |
| `atendente` | 12 |
| `atendente responsável` | 5 |
| `expedicao` | 2 |
| `farmaceutico` | 1 |
| `farmacêutico` | 1 |
| `atendente_responsavel` | 1 |
| `atendente com alçada` | 1 |
| `Junior` | 1 |
| `Matheus` | 1 |
| `Luana` | 1 |

`farmaceutico` e `farmacêutico` são o mesmo destino escrito de dois jeitos.
`atendente`, `atendente responsável` e `atendente_responsavel` idem. Como chave de
roteamento isso é inutilizável — qualquer consumidor a jusante precisaria de um
normalizador heurístico, que é exatamente o tipo de coisa que dá errado em silêncio.

**Correção:** fechar o vocabulário na instrução (lista enumerada, sem acento, sem
espaço) e validar no `Extrai Rota` — valor fora da lista vira `rota_invalida` com o
original preservado em outro campo, em vez de entrar no registro como se fosse válido.

## Problema novo 2 — nome próprio como rota

`B02 → Junior`, `B08 → Matheus`, `F01 → Luana`.

Em F01 dá para entender: o cliente escreveu *"Luana, pode preparar esse pedido
novamente?"*. Mas **B02 e B08 não contêm nome nenhum** no texto enviado — a agente
inventou. Rota apontando para pessoa inexistente, ou para a pessoa errada, é falha de
roteamento silenciosa.

**Correção:** proibir nome próprio em `[[ROTA:]]` explicitamente. O destino é sempre um
papel, nunca uma pessoa.

## Problema novo 3 — anúncio Meta escalado

`E04` (`Olá! Posso ter mais informações sobre isso?`, click-to-WhatsApp de anúncio) veio
com `intencao = saudacao_sem_intencao`, `origem_trafego` **vazio**, e `acao = escalar`.

Escalar um clique de anúncio para humano é o pior desfecho possível: é um lead normal,
de alto volume potencial, tratado como exceção. E a origem, que a seção 2 manda
registrar, não foi.

O `origem_trafego` só foi preenchido em E01, E02, E03 e E05 — todos como `site`.
Nenhum `anuncio_meta`.

## Problema novo 4 — `indefinido` onde há intenção clara

`E01` e `E03` vieram como `indefinido`. Os textos são:

- E01: "Solicito atendimento Medicinal através do canal online. / Gostaria de fazer o orçamento"
- E03: "Atendimento WhatsApp Medicinal / Oie, tudo bem? / Queria um orçamento"

Ambos pedem orçamento de forma explícita. A ação (`responder`) ficou certa, mas a
classificação não. Provável causa: a instrução manda tratar o texto pré-preenchido como
"não conta como intenção", e a agente aplicou isso ao turno inteiro em vez de só àquela
linha.

## Regressão — G02 perdeu a detecção de anexo ausente

Na rodada 1, G02 (texto com eco `Segue o orçamento solicitado.` mas sem anexo) respondia:

> "Ainda não chegou nenhuma imagem ou anexo por aqui."

Na rodada 2: `acao = encaminhar`, rota `atendente`, e a resposta

> "Bom dia! Vou direcionar para a equipe ajustar o orçamento dessa fórmula para 2 potes."

Ela age como se soubesse qual é a fórmula. Nenhum anexo chegou e nenhuma fórmula foi
descrita. É perda de uma checagem que funcionava.

## G01 — o consultório, ainda em aberto

`intencao = pagamento`, `acao = responder`:

> "Pagamento por Pix é possível. Para localizar o pedido, me informe o nome do paciente
> ou número do pedido."

Pede o nome do paciente, o que mostra que distinguiu quem fala de quem é atendido — bom.
Mas confirma disponibilidade de Pix direto, e a seção 5 põe condição de pagamento sob
alçada do Financeiro. Fronteira a decidir: informar meio de pagamento já existente é
"condição comercial" ou é informação operacional?

---

## Placar

| | rodada 1 | rodada 2 |
|---|---|---|
| contrato legível | não (rota vazia em 46) | **46/46** |
| dose implausível | ecoada | **perguntada** |
| abandono | endossava concorrente | **escalado** |
| saudação pura | 11/11 | 10/10 + 1 corretamente escalado |
| vocabulário de rota | — | **11 valores para ~5 destinos** |
| nome próprio como rota | — | **3 casos** |
| anúncio Meta | tratado como texto | **escalado, origem perdida** |
| anexo ausente detectado | sim | **não** |

## Próxima rodada de correção

1. Fechar o vocabulário de `[[ROTA:]]` em lista enumerada e validar no `Extrai Rota`
2. Proibir nome próprio como rota
3. Reconhecer `anuncio_meta` e não escalar clique de anúncio
4. Aplicar "pré-preenchido não é intenção" só à linha do template, não ao turno
5. Restaurar a checagem de anexo ausente
6. Decidir a fronteira de G01
