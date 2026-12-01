# Classe faltante na taxonomia: print de acompanhamento de pedido

Data: 29/09/2026 · Descoberto ao avaliar as 9 imagens do teste dirigido

## O que são as 9 imagens

**Todas as 9 são a mesma coisa:** captura de tela da página de acompanhamento de pedido da
própria Medicinal (`web.mobypay.com.br`), com o cabeçalho "Dados do seu pedido nº…" e a régua
de status — *Pedido Realizado → Pagamento Confirmado → Em Preparação → Liberado para entrega
ou retirada* — seguida do bloco "Informações Pessoais" com nome e telefone do cliente.

Uma delas (`1473228`) tem até um **círculo vermelho desenhado à mão** em volta de
"Pagamento Confirmado" — o cliente apontando para o status.

**Não é foto de produto. Não é rótulo. Não é receita.**

## Quem estava certo

| | Classificou como | Veredito |
|---|---|---|
| gpt-4o | `print_produto_medicinal` (e 1 `print_produto_outra_farmacia`) | **errado** |
| Gemini flash | `outro` | **certo** |

O gpt-4o classificava como foto de produto e depois não conseguia extrair item nenhum — o que
aparecia como `leitura_status = falha`, isto é, "o modelo errou a leitura". Não errou a leitura:
**errou a classificação**. Não havia produto para ler.

## Consequência para o teste dirigido

O conjunto endereçável não era 24 — era **15**:

| | Antes | Corrigido |
|---|---|---|
| Conjunto endereçável | 24 | **15** |
| Consertados pelo flash | 7 | 7 |
| Taxa | 29% | **47%** |

O ganho no corpus inteiro continua o mesmo: **7 casos em 799, menos de 1%.**

## O achado que vale mais que a troca de modelo

**Existe um tipo de imagem recorrente que a taxonomia não prevê.** Cliente manda print do
acompanhamento do próprio pedido — comportamento comum e legítimo — e o sistema não tem classe
para isso. Hoje o gpt-4o força para `print_produto_medicinal`, o pipeline tenta extrair itens,
falha, e o agente responde alguma coisa sobre produto.

**Proposta:** criar uma classe `print_acompanhamento_pedido` (ou nome equivalente) na taxonomia
da instrução de visão. Com ela:

- some a falha fantasma de `leitura_status` nesses casos;
- o agente pode responder sobre **status do pedido**, que é o que o cliente quer;
- o roteamento vai para quem cuida de pedido (expedição/atendimento), não para orçamento;
- o número do pedido está legível na própria imagem (`Dados do seu pedido 10667456`), então dá
  para consultar o status de verdade.

São 9 casos em 799 (1,1%) — **maior que o ganho da troca de modelo**, e resolve a causa em vez
de melhorar o palpite.

## A legenda sintética: não é escolha de desenho, é falta de chave

As legendas dos casos vêm de uma **lista fixa dentro do nó `Junta`**
(`"tipo": "texto-rico", "legenda": "Bom dia, tudo bem?\nGostaria de fazer orçamento de…"`),
rotacionadas sobre imagens reais do Firebird. Por isso as 9 telas de pedido aparecem com
textos como *"Podem orçar essa receita?"*.

**Por que ficou assim:** `claude/fc0m200-origem-e-turnos.md` já documenta que, na tabela de
mensagens `FC0M200`, a coluna **`IDANEXO` é sempre nula** — o anexo é identificado apenas pelo
texto literal `**Anexo**`. Ou seja, **não existe chave ligando a mensagem à imagem**.

Não é que alguém tenha escolhido legenda sintética por realismo. É que o caminho direto não
existe, e a lista fixa foi o atalho.

### O caminho que existe

`FCIMAGEM0M000` tem **`IDPEDIDO`**, e `IDPEDIDO` é o identificador da conversa em `FC0M200`.
Então dá para recuperar a legenda real assim:

1. da imagem, pegar `IDPEDIDO`;
2. em `FC0M200`, buscar as mensagens daquela conversa com `IDCANALCRIACAO = 10` (cliente),
   ordenadas por `ID`;
3. usar o texto vizinho ao marcador `**Anexo**` — ou o turno de abertura inteiro, já que
   72,1% das aberturas têm 2+ mensagens.

É um join por conversa com ordenação, não uma FK. Mais trabalhoso, mas viável.

### O que isso invalida

Qualquer métrica que dependa de **coerência entre legenda e imagem** mede uma situação
fabricada. Em particular, os "conflitos legenda × imagem" comemorados na
`bateria-rodada-8-resultado.md` foram conflitos criados pela própria bateria — não
comportamento real de cliente. O que aquele teste mediu de fato foi *"o agente trata dois
assuntos quando o texto e a imagem discordam"*, que é uma capacidade real, mas a frequência
com que isso acontece na vida real **não foi medida**.

**Regra prática até corrigir:** para avaliar classificação de imagem, julgar pela imagem,
nunca pela legenda.

## Nota sobre o Firebird

A tentativa de consultar `FC0M200` para recuperar as legendas reais **travou de novo** — até
uma consulta trivial em `RDB$RELATION_FIELDS` ficou pendurada e precisou ser cancelada. É a
terceira ocorrência do problema documentado em `firebird-n8n-vazamento-conexoes.md`.

Antes de implementar o join por `IDPEDIDO`, vale resolver a instabilidade da conexão — caso
contrário a montagem da bateria nova vai esbarrar nisso a cada passo.
