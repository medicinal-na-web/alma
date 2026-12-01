# Rodada 8 — preparação (26/09/2026)

Os quatro defeitos da rodada 7 foram atacados. Tudo está no **rascunho** do
`BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`) — **falta publicar**.

## Correções

### 1 e 2 — instrução v1.6 (24.751 caracteres, era 22.944)

**Legenda e imagem em conflito.** Nova seção: a classe da imagem é o que a
farmácia enxerga, a legenda é o que o cliente disse, e as duas precisam ser
atendidas. Se a legenda pede orçamento e chegou um comprovante, confirmar o
comprovante **e** tratar o orçamento. Se a legenda anuncia um documento que não
chegou, dizer o que chegou e pedir o que falta. A nota registra os dois fatos.

**Imagem ilegível.** Comportamento único: pedir foto mais nítida dizendo o que
não deu para ler, emitir `[[ACAO: responder]]` e **nenhuma rota** — a conversa
fica com o agente até chegar imagem legível. Exceção: se a legenda já basta para
orçar (item nomeado com quantidade, ou recompra), segue `encaminhar`. E a regra
explícita: nunca dizer "a equipe vai conferir" sobre imagem que não deu para ler.

**Intenção única.** Um `[[INTENCAO: ...]]` por mensagem; o segundo assunto vai
para a `[[NOTA: ...]]`.

### 3 — `Extrai Rota` v5.1 (145 linhas, era 139)

Novo campo `intencao_multipla`: captura o marcador e marca `true` quando há
vírgula ou ponto-e-vírgula. **Não** alterei o `contrato_ok` — mudar o significado
dele quebraria a comparação entre rodadas. A cardinalidade passa a ser medida,
não silenciada.

### 4 — `leitura_status` ganhou o valor `ilegivel`

Antes, imagem ilegível caía em `nao_aplica` — justo o caso em que a leitura
falhou. Agora:

- `legivel: false` **ou** classe vazia → `ilegivel`
- receita / fórmula → `ok` ou `falha`
- rótulo (agora incluindo `rotulo_outra_farmacia` e
  `print_produto_outra_farmacia`) → `ok` se tem itens
- demais → `nao_aplica`

Simulado sobre os 39 casos da rodada 7 antes de aplicar:

| | antes | depois |
|---|---|---|
| `ok` | 26 | 28 |
| `nao_aplica` | 13 | 9 |
| `ilegivel` | — | 2 |

Os 2 que viraram `ilegivel` são M32 e M08; os 2 que entraram em `ok` são os
rótulos de concorrente, que antes não eram medidos.

## Planilha

Aba **`rodada-8`**, gid `705009876`, **48 colunas** em valores estáticos —
as 47 da rodada 7 mais `intencao_multipla`, logo depois de `intencao`.
`Grava Resultado` já aponta para ela.

## Falta fazer

1. **Publicar** o `BATERIA - Sandbox Monica`. O botão de Publish não respondeu a
   quatro tentativas pelo navegador — precisa de clique humano. Sem isso, a
   bateria roda com o código da rodada 7 (ver `n8n-publicacao-e-api.md`).
2. Executar o `BATERIA - Mista Texto e Imagem`.

## O que medir na rodada 8

| defeito | como saber se resolveu |
|---|---|
| legenda × imagem | casos com legenda pedindo orçamento e imagem de comprovante: a resposta trata dos dois? |
| ilegível | `leitura_status = ilegivel` → todos com `acao: responder`, rota vazia e pedido de foto nítida |
| intenção dupla | `intencao_multipla = true` em zero casos |
| instrumentação | `nao_aplica` só em classes que realmente não têm o que ler |

E o que não pode regredir: `contrato_ok` em 100%, zero resposta vazia, nota
preenchida nos casos com restrição operacional, nenhum endosso a concorrente.
