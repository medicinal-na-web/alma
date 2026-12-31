# MONAREPETE: do orçamento enviado até a entrada da fórmula

Pedidos do Ricardo em 28/12/2026 (16h24, 16h25, 16h58 e 16h59). É a continuação do fluxo `11GINMqRgcHeT2t9`, não um fluxo novo. **Publicado em 28/12 (87075183, volta 76488ccb), só no pedido e no número de teste dele, e parado: o robô ainda está em ensaio e o Pagamento 1 está travado.**

1. O robô terminou de mandar o orçamento: a Mônica avisa que manteve o valor do último pedido (se for verdade) e pede que o cliente confira fórmula, doses, quantidade e valor.
2. Cliente confirma: lê o cadastro e pergunta se o CPF termina em XX.
3. Cliente confirma: Pagamento 1. O Pipão gera e manda o link (W9 a cada 5 min, W13 a cada minuto).
4. Link pago, com valor igual ao do orçamento: calcula a retirada e põe na fila do robô a linha `aprovar`.
5. O robô deu entrada: hoje a Mônica não escreve nada (o cliente recebe só a confirmação automática do pagamento). A finalização abaixo é prévia.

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

## Equipe assumiu e passagem ao vendedor (29/12, PRÉVIA: código e testes prontos, ainda não montado no n8n)

**Não publicar junto com o teste do ciclo.** Montar depois dele, sobre a versão que estiver no ar.

- Subfluxo novo `equipe.ts` (`equipe_preparar.js`, `equipe.js`, `equipe_fim.js`), travado: `PEDIDOS = []`, `PODE_PASSAR = false`. Passo `conferir` só lê; `passar` transfere e deixa Em Atendimento.
- A Mônica para, sem mensagem, quando outra pessoa é a dona do atendimento, quando ele foi finalizado ou quando o status mudou para um que ela não usa. Confere uma vez antes de cada ação, nunca parada. Fórmula Certa fora do ar: não age e tenta de novo.
- Vendedor: o último que atendeu e está na lista de quem recebe; férias no substituto; ninguém, rodízio. Mesmas listas do a8cS (a9d442fd). O código usado pelo robô (5040 ou 3092) aparece no histórico como último vendedor e é pulado, porque não está na lista.
- Primeiro sai a mensagem com o nome; só depois transfere, e antes confere de novo para não tirar de quem assumiu.

Montagem no `11GIN…`:

1. Repetição: `Espera o pedido chegar` → `pergunta_quem.js` → subfluxo → `segue_livre.js` ("Segue se ninguem assumiu") → IF `parou` → `Guarda a etapa` ou `Baixa a foto`. `Envia pelo Formula Certa` → `avisou_repeticao.js` → subfluxo.
2. Negociação: saída nova `equipe` em "Precisa ler antes?" → subfluxo ("Quem esta com o atendimento") → "Decide a negociacao". Saída nova `passar` em "Qual acao?" → subfluxo ("Passa ao vendedor"). `Envia a negociacao` → `avisou.js` → "Passa ao vendedor".
3. "Passa ao vendedor" → ler a última linha ("Le ultima linha") → `anota_passagem.js` → tabela.
4. Trocar `junta.js`, `prepara.js`, `solta.js`, `resposta.js`, `decide_fim.js`, `executa_negociacao.js`.

Teste: `testar_equipe.js`, mais os casos novos em `testar.js` e `testar_negociacao.js`.

Conferir no primeiro teste real: se o dono muda sozinho quando o link é gerado ou pago (o Pipão mexe no atendimento) e os nomes dos status.

## Falta antes de clientes

Montar e testar a parte acima, trocar `robos` pelo usuário próprio do robô, avisar alguém quando a passagem falhar (hoje só anota `PASSAGEM_FALHOU`), validação da farmacêutica.

## Ciclo real de 30/12/2026

Atendimento 10719110, com o ok do Ricardo: orçamento 246992, CPF, link, pagamento e requisição única no banco, retirada 04/01/2027 16:00. A janela da data foi terminada à mão (correção em `robo-repeticao/LEIA.md`). O funcionário 3092 resolveu o link que não saía em 28/12. Depois do teste tudo foi travado de novo (`PODE_ENVIAR` vazio, `PODE_MUDAR = false`, pedido `'0'`).

## Finalização (Ricardo, 30/12, 10h27, 10h44 e 10h46): montada em 30/12, só no 10719110

`FINALIZA = false` em `contexto.js`. Com `true`:

1. Entrada feita → `neg_final`: espera a requisição aparecer no banco (nó novo `Requisicao no banco`, só SELECT, devolve `achadas`) e o horário de atendimento. Não apareceu em 90 min: vendedor.
2. Mensagem que agradece, encerra e fica à disposição, sem repetir valor, entrega ou data e sem dizer que está pronta → `neg_despedida`.
3. Agradecimento, emoji ou figurinha → status Encerrado e um 😊 sozinho. O Ricardo pediu para curtir a mensagem, mas a tela do CRM só recebe curtidas (`tratarReacao`), não tem como enviar. Se o cliente só curtiu, ela não escreve nada.
4. Dúvida que ela sabe (dia e hora da retirada em loja, horário da loja): responde, até 2 vezes. Outra dúvida: Giliarde. Pedido novo, receita ou outra repetição: vendedor, pela MONA 1, sem apresentação. A repetição não volta ao monarepete porque o link soma o atendimento inteiro, que já tem fórmula paga.
5. 22 h sem o cliente falar (o Ricardo pediu entre 10 e 23), tenha respondido ou não → Finalizado, sem mensagem. Depois disso, mensagem nova abre atendimento Novo.
6. Mais de 23 h desde a última mensagem do cliente: não envia. Vendedor assumiu: para.

"Encerrado" é status personalizado (tipo 8): mensagem nova cai no mesmo atendimento.

Montada em 30/12 11h18 com o ok do Ricardo (11h08), só no 10719110. No n8n `FINALIZA = true`; no repositório fica `false`.

- Subfluxo novo `Gb62dtq4n17E3fCP` "ALMA - MONAREPETE: fim do atendimento" (`finaliza_preparar.js`, `finaliza_fc.js`; `finaliza_gera.js` gera `finaliza.ts`). Não envia, não guarda execução, trava `PODE_MUDAR`. Passos `conferir`, `reabrir`, `status_encerrado`, `status_finalizado`, `transferir_giliarde`. Anota cada chamada na tabela "ALMA teste template".
- No `11GIN…`: "Requisicao no banco" (só SELECT, devolve `N`), "Quem esta com o atendimento", "Saiu?" (`finaliza_saiu.js`), "Status ou Giliarde", "Reabre antes de falar" e "Reabriu?" (`finaliza_reabriu.js`).
- O envio (`HmnD…`) recusa atendimento Encerrado. Por isso, se o cliente voltar a falar no Encerrado, o atendimento volta antes para Em Atendimento.
- "Quem esta com o atendimento" vê troca de dono e Finalizado. Não vê vendedor que só escreveu sem assumir: resolver antes de clientes.
- Falta: `pedido_mona1` (o subfluxo recusa `passo_desconhecido`; o cliente fica sem resposta). Ao montar a prévia da equipe, juntar os dois passos `conferir`.

Resultado do teste (31/12): despedida entregue em 30/12 11h19. Antes das 22 h outra pessoa assumiu e finalizou o atendimento na tela; a Mônica conferiu às 9h20 e parou sem mudar nada. Finalizar dispara a pesquisa de satisfação do CRM (pela linha 4719). Travado de novo (`PODE_MUDAR = false`). Falta provar: 😊 com Encerrado, Finalizado automático, passagem ao Giliarde.
