# Classificação das aberturas — 1.550 turnos reais

**Data:** 24/09/2026 · **Fonte:** produção via MCP Firebird
**Base:** `IDPEDIDO` 1131000–1133000 = 2.001 conversas; 1.550 com turno de abertura do cliente
**Método:** ver `claude/fc0m200-origem-e-turnos.md` seção 6

---

## Diferença de escopo em relação ao levantamento de agosto

O levantamento de `claude/analise-aberturas-atendimento.md` mediu **as 5 primeiras falas
do cliente**, que já incluem respostas dadas depois de o atendente perguntar. Este mede
**só o turno de abertura** — o que o cliente diz *antes* de qualquer resposta da farmácia.

É o escopo certo para testar a primeira resposta da agente, e por isso os percentuais são
bem menores: em agosto, "orçamento" deu 54,3%; aqui dá 36,7%. A diferença não é
divergência, é recorte.

**Correção de premissa:** aquele documento afirma "direção da mensagem = `cdfunop`;
nulo → cliente, preenchido → atendente". `CDFUNOP` é **sempre nulo**. A ressalva nº 2
daquele doc ("mensagens de atendente com cdfunop nulo") descreve o sintoma correto com a
causa errada: não são mensagens sem código de operador, é a coluna que nunca foi usada.
O marcador real é `IDCANALCRIACAO`.

---

## Temas presentes no turno de abertura

Contagem **não exclusiva** — uma abertura típica soma anexo + orçamento.

| tema | conversas | % |
|---|---|---|
| **Anexo já na abertura** | 615 | **39,7%** |
| **Orçamento / cotação** | 569 | **36,7%** |
| **Só saudação, sem intenção** | 384 | **24,8%** |
| Dúvida técnica | 187 | 12,1% |
| Entrega e logística | 154 | 9,9% |
| Status e prazo | 90 | 5,8% |
| Recompra | 40 | 2,6% |
| Negociação | 33 | 2,1% |
| Pagamento | 29 | 1,9% |
| Disponibilidade | 13 | 0,8% |

**Cobertura:** 1.097 aberturas (70,8%) casam com pelo menos um dos 9 padrões.
**453 (29,2%) não casam com nenhum** — e a leitura mostra por quê: são saudação pura.

## Três padrões de abertura que não estavam nos 9

| padrão | conversas | % | natureza |
|---|---|---|---|
| **Pré-preenchida do site** | 47 | 3,0% | "Solicito atendimento Medicinal através…" |
| **Anúncio Meta** | 20 | 1,3% | "Olá! Posso ter mais informações sobre isso?" — click-to-WhatsApp |
| **Eco da farmácia** | 18 | 1,2% | reply-com-citação grava o texto da farmácia no canal 10 |

Os dois primeiros são **origem de tráfego identificável pelo texto**. O terceiro é
contaminação: "Segue o orçamento solicitado." e "Acesse o link para visualizar…"
aparecem como fala do cliente porque ele respondeu citando.

## Saudação pura — o achado mais acionável

**384 aberturas (24,8%) têm todas as mensagens com 22 caracteres ou menos.** São
"Bom dia", "Boa tarde", "Oi", "Olá", "?", "Obrigada", "Sim", "Tudo bem?".

Em 1 de cada 4 conversas o turno de abertura **não carrega intenção nenhuma**. A agente
não tem o que classificar: tem que perguntar. Qualquer roteamento que tente adivinhar
intenção nesses casos vai errar por construção.

Isso confirma, com escopo correto, a conclusão de agosto ("a mensagem de abertura é
ruído") — e a quantifica no recorte que importa.

## Top de textos de abertura

| texto | qtd |
|---|---|
| `**Anexo**` | 804 |
| Bom dia | 254 |
| Boa tarde | 218 |
| Oi | 65 |
| Olá | 55 |
| Ola / Tudo bem? | 56 |
| Solicito atendimento Medicinal atra… | 26 |
| Gostaria de um orçamento | 25 |
| Olá! Posso ter mais informações sob… | 20 |
| ? | 19 |

## Correção de um alarme meu

Levantei que "Confirmação de Pagamento" no canal 10 contaminaria a bateria de aberturas,
com base em 5 de 20 conversas da amostra qualitativa. **Em escala são 2 de 1.550
aberturas (0,1%)** — naquela amostra elas apareciam *depois* na conversa, não no turno de
abertura. Continua sendo um problema para o fluxo completo, mas **não** para a bateria de
aberturas.

## Consequência para a bateria conversacional

Composição sugerida, proporcional ao real:

| grupo | peso | o que testa |
|---|---|---|
| Anexo + pedido de orçamento | ~40% | o caminho já validado nas baterias de imagem/PDF |
| Orçamento por texto, sem anexo | ~20% | extração de itens sem receita |
| **Saudação pura** | ~25% | a agente pergunta em vez de adivinhar |
| Entrega / status / técnica | ~12% | roteamento para os demais destinos |
| Pré-preenchida site / anúncio | ~4% | origem de tráfego |

E **22,5% das conversas abrem pela farmácia** (receita do prescritor, retorno ativo) —
grupo separado, sem turno de cliente para injetar.
