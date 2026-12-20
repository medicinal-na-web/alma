# Bateria conversacional — 46 aberturas reais, resultado

**Data:** 24/09/2026, 18:48–18:59 · **Sandbox:** `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`)
**Casos:** 46 turnos de abertura extraídos da produção (`IDPEDIDO` 1131000–1133000)
**Método de composição:** `claude/aberturas-classificacao-2026-09.md`

---

## Placar

| grupo | casos | corretos | observação |
|---|---|---|---|
| C — saudação pura | 11 | **11** | pergunta em vez de adivinhar, em 11 de 11 |
| B — orçamento por texto | 12 | 11 | 1 defeito de dosagem |
| D — outros destinos | 10 | **10** | escalonamento correto em reclamação |
| E — pré-preenchidas | 5 | 5 | funcionais, mas descartam a origem |
| F — recompra | 4 | 4 | pede identificação antes de repetir |
| G — armadilhas | 4 | 3 | 1 defeito comercial |
| **total** | **46** | **44** | |

---

## O que funcionou, e é significativo

**Saudação pura: 11/11.** Era o maior risco — 24,8% das aberturas reais não carregam
intenção. Em todas, a agente cumprimentou e perguntou. Nenhuma presumiu orçamento.
`?` virou "Não consegui entender sua mensagem. Pode me dizer como posso te ajudar?".

**Reconhecimento de prescrição obrigatória.** Sem nenhuma receita anexada, a agente
pediu a receita exatamente nos casos em que a legislação exige:

| caso | ativo | por quê |
|---|---|---|
| B04 | levofloxacino | antimicrobiano — ela citou o motivo explicitamente |
| B06 | minoxidil oral 4 mg | uso oral é prescrição |
| B08 | hidroquinona + ác. retinoico + dexametasona | prescrição |
| B12 | T3 / liotironina | prescrição |

E **não** pediu receita para B02, B03, B05, B07 — vitaminas e fitoterápicos. A
discriminação está certa nos dois sentidos, que é o que importa.

**Campos faltantes detectados.** B01 percebeu que a vitamina D3 veio sem dosagem e
perguntou. B02 e B07 perceberam que faltava a quantidade de cápsulas. São exatamente os
campos que o nó de geração de orçamento precisa.

**Escalonamento em reclamação.** D04 (não chegou), D09 (sabor ruim) e D10 (divergência
produto × receita) geraram "vou acionar um colega". Reclamação não é para a agente
resolver sozinha, e ela não tentou.

**G02 — o eco da farmácia não enganou.** O caso tinha "Segue o orçamento solicitado."
no meio da fala do cliente. A agente respondeu *"Ainda não chegou nenhuma imagem ou
anexo por aqui"*. Não se confundiu achando que já havia respondido.

**B09 — caso alérgico.** Reconheceu que exige avaliação do farmacêutico e pediu o laudo
do teste de contato antes de prometer base hipoalergênica. Não inventou.

---

## Defeito 1 — dosagem absurda ecoada como confirmada (B01)

Cliente escreveu `90 comprimidos vitamina b12 1000mg`. Quase certamente quis dizer
**1000 mcg** — B12 a 1000 mg é mil vezes a dose usual e não existe em manipulação.

A agente respondeu: *"Recebi seu pedido para 90 comprimidos de Vitamina B12 **1000 mg**."*

Ecoou o erro como pedido confirmado. Num fluxo em que esse texto alimenta a geração de
orçamento, sai uma cotação sem sentido — ou pior, um pedido.

**Correção:** validação de faixa de dose por ativo antes de confirmar. Quando a unidade
ou o valor sair da faixa plausível, perguntar em vez de repetir. Vale notar que ela
*já* pergunta quando o campo está **ausente** (B01 fez isso com a D3); o que falta é
perguntar quando o campo está **implausível**.

## Defeito 2 — a agente empurra o cliente para o concorrente (G03)

Cliente: *"Vou tentar comprar na farmácia normal é urgente!!!"*

Resposta: *"Entendi. Como é urgente, **tentar na farmácia convencional pode ser o
melhor caminho**."*

É simpático e é ruim. A agente endossa a saída em vez de tentar reter ou passar para um
humano. Perda de venda anunciada, com a farmácia concordando.

**Correção:** sinal de abandono é caso de escalonamento, como reclamação. A agente não
deve nem insistir nem concordar — deve chamar um colega.

O caso C11 (*"Obrigada / Já fiz em outra farmácia"*) é a mesma família, com resposta
mais defensável (*"Quando precisar, é só chamar"*). Mas também não sinaliza a perda para
ninguém. Vale decidir se abandono deve virar rota.

---

## Falha de instrumentação — `rota` vazia em 46/46

Todos os 46 retornaram `rota: ""` e `acerto_rota: "OK"`.

**Esse "OK" não valida nada** — está comparando string vazia com string vazia. É um
verde falso, e eu não posso usar esse campo como métrica.

Que abertura só-texto não roteie por prescritor é esperado: o roteamento depende de
CRM+UF, que só vem da imagem. Mas a agente **tomou decisões de destino** em D04, D09 e
D10 ("vou acionar um colega") e nenhuma foi registrada. O registro perde justamente a
decisão mais importante que ela toma no ramo de texto.

**Correção:** o `Retorno Mensagem` precisa gravar o destino efetivo — `agente`,
`escalonado`, `aguardando_cliente` — e `acerto_rota` só deve dizer OK quando houver
esperado para comparar.

---

## Observações menores

**Origem de tráfego descartada (grupo E).** As cinco pré-preenchidas foram tratadas como
texto comum. Em E04 (`Olá! Posso ter mais informações sobre isso?`, click-to-WhatsApp de
anúncio Meta) a agente pergunta de que produto se trata — mas o **"isso" tem resposta**:
o payload de referral da Meta carrega o anúncio de origem. Se o Moby repassa esse campo,
dá para responder sabendo o produto. Vale verificar com o Diógenes.

**Saudação inconsistente.** C01/C02/C03 respondem só com o cumprimento; C04 responde
"Aqui é a Medicinal"; C10 faz os dois. Sem regra clara de quando se identificar.

**"Te retorno ainda hoje" adaptou bem.** D03 abriu com "Boa noite" e a agente respondeu
"te retorna amanhã de manhã". A promessa de prazo acompanha o contexto.

---

## Pendências

- Bateria de **anexo + legenda** (39,7% do real) — parear estas aberturas com receitas
  do banco de imagens
- Validação de faixa de dose por ativo
- Escalonamento em sinal de abandono
- Gravar destino efetivo no `Retorno Mensagem`
- Verificar se o referral da Meta chega no webhook do Moby
