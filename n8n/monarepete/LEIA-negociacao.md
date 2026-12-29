# MONAREPETE: do orçamento enviado até a entrada da fórmula

Pedidos do Ricardo em 28/12/2026 (16h24, 16h25, 16h58 e 16h59). É a continuação do fluxo `11GINMqRgcHeT2t9`, não um fluxo novo. **Publicado em 28/12 (87075183, volta 76488ccb), só no pedido e no número de teste dele, e parado: o robô ainda está em ensaio e o Pagamento 1 está travado.**

1. O robô terminou de mandar o orçamento: a Mônica avisa que manteve o valor do último pedido (se for verdade) e pede que o cliente confira fórmula, doses, quantidade e valor.
2. Cliente confirma: lê o cadastro e pergunta se o CPF termina em XX.
3. Cliente confirma: Pagamento 1. O Pipão gera e manda o link (W9 a cada 5 min, W13 a cada minuto).
4. Link pago, com valor igual ao do orçamento: calcula a retirada e põe na fila do robô a linha `aprovar`.
5. O robô deu entrada: a Mônica avisa o cliente.

Desconto: no 1º pedido, diz que já está mantendo o valor da última negociação; insistiu, vendedor. Vão ao vendedor: CPF que não confere ou não cadastrado (sem dizer que está errado), forma de pagamento, valor contestado, mudança, dúvida, arquivo, desistência, mais de uma opção de quantidade, valor pago diferente, sem data de retirada, link que não sai em 30 min, robô parado.

## Onde está cada código

| Nó do `11GINMqRgcHeT2t9` | Arquivo |
|---|---|
| Esta negociando? | `esta_negociando.js` |
| Monta contexto | `contexto.js` |
| Decide a negociacao | `negocia.js` (sem a linha do `module.exports`) + `decide_fim.js` |
| O que fazer | `executa_negociacao.js` |
| CPF e Pagamento 1 (`4d198g21RIllQdQV`) | `cpf_pagamento1.js` |
| Agenda da retirada (`6YAwr20wEbJPYwVT`) | `n8n/confirmacao/` |

Testes: `testar_negocia.js` (114 casos) e `testar_negociacao.js` (22 conversas inteiras).

Pagamento 1 só sai de Em Atendimento (tipo 2) ou Aguardando Confirmação (tipo 4), que é como o robô deixa o atendimento depois de enviar. Qualquer outro status quer dizer que alguém mexeu: vendedor.

## Para o teste do ciclo inteiro

1. Instalar no 208 o `robo-repeticao.zip` de 28/12 e ensaiar.
2. Trocar 10718046 pelo pedido novo em: `11GIN…` (só na consulta de "Mensagens do teste"; o resto lê o pedido da etapa guardada), `4d198…` ("Preparar", `PEDIDOS`) e `t1Ix…` (`PODE_ENVIAR`). Cada teste começa com uma chave de conversa nova (hoje `ciclo-4544-d`) e o `INICIO` em "Junta mensagens novas".
3. `Monta fila` do `11GIN…`: modo `enviar`. `4d198…`: `PODE_MUDAR = true` em "Preparar". Só com o "pode começar" do Ricardo; voltar às travas depois.
4. No 208: `.\fila.ps1 -Gravar -Enviar -Aprovar`.

## Falta antes de clientes

Parar quando uma pessoa assumir (`c.humano` ainda não é preenchido), avisar e transferir de verdade ao vendedor (hoje só fica anotado), usuário próprio do robô, validação da farmacêutica.
