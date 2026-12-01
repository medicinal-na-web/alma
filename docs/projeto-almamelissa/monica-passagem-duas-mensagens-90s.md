# Monica: passagem em duas mensagens, com pausa de 90 segundos

Registro de 24/11/2026, 18:40. Complementa `claude/monica-prompt-1-9-2-fases-triagem-vendedor.md`.

## Regra do Ricardo

A mensagem da Monica (triagem) e a primeira mensagem do agente como vendedor "nao pode ser no mesmo bloco de conversa... tem que haver um delay de ao menos 1min 30s pra resposta do agente".

## Como ficou

- O agente continua gerando a passagem em uma resposta com dois parágrafos separados por linha em branco (seção 0.0 do prompt).
- O nó `Resposta Sombra` do `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`) separa essa resposta e devolve:
  - `mensagem_triagem`: primeiro parágrafo, da Monica, para envio imediato;
  - `mensagem_vendedor`: o restante, do agente como vendedor;
  - `atraso_vendedor_segundos`: 90 quando houve passagem, 0 nos outros casos;
  - `fase`: `triagem` ou `vendedor`.
- A separação acontece quando a resposta tem mais de um parágrafo e o primeiro cita "Monica".
- Versão publicada: `28d61323-0cbd-43dd-96c3-3e5efc75ece0`.
- O painel "Triagem das novas conversas" mostra as duas mensagens separadas, com a pausa entre elas.

## O que falta

**O envio real ainda não existe.** Hoje nada é enviado a clientes. Quando o caminho de envio for construído, ele precisa: enviar `mensagem_triagem`, esperar pelo menos `atraso_vendedor_segundos` e só então enviar `mensagem_vendedor`; e cancelar a segunda mensagem se o vendedor de verdade escrever nesse intervalo. Entra na lista de `claude/monica-fluxo-atual-e-lacunas-producao.md`.

## Outras confirmações do Ricardo no mesmo momento

- Entrega ou retirada: a informação é dada pelo cliente no link de pagamento (a resposta "Anotado... essa opção é confirmada no link de pagamento" está de acordo).
- Se o cliente perguntar se fala com robô ou pessoa: "nao negar mesmo". A salvaguarda fica.
