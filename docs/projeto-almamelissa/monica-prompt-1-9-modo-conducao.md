# Monica — prompt 1.9, modo condução (23/11/2026)

## Decisões do Ricardo

1. A Monica precisa aprender a conduzir a conversa até os pontos que ainda exigem a Nicole (envio de orçamento, envio do link de pagamento). Até esses pontos a conversa é dela.
2. Não pedir comprovante de pagamento: a plataforma informa que o pagamento foi realizado.
3. Não perguntar entrega ou retirada: o cliente informa isso ao preencher o checkout que gera o link.

## Onde estão as instruções

- Fluxo `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`), versão publicada `4af61cbf-70ff-4b2d-a59f-21f450670a08`.
- **Nó `Instrucoes de conducao`** (Set, entre `Retorno Mensagem` e o agente): campo `secao0` com a seção 0 inteira, 11.511 caracteres. É aqui que se edita a condução.
- Nó `Monica V3.0 - GPT 5.5`: o system prompt (versão 1.9) insere a seção por expressão, `$('Instrucoes de conducao').first().json.secao0`, antes da seção 1. A seção 0 prevalece sobre as seções 1, 4, 5, 7 e 9; as fronteiras da seção 6 (preço, prazo, dose) e o formato da seção 8 não mudaram.
- Nó `Monta Mensagem da Imagem`: imagem sem classe útil passou a ser interpretada pela etapa da conversa e pela legenda, em vez de "pergunte o que ele precisa".
- Para voltar ao prompt 1.8: publicar a versão `9d2d64d1-134e-480f-8ae7-80ed261eb14b` pelo histórico do n8n.

## Pontos de entrega (só a consultora age)

`orcamento`, `orcamento_atualizado`, `negociacao`, `link_pagamento`, `confirmacao_pagamento`, `prazo`, `duvida_tecnica`.

Em cada ponto a Monica emite `[[ACAO: encaminhar]]`, a rota e `[[NOTA: ENTREGA: <ponto> | resumo]]`. Em `monica_sombra.nota_atendente` o texto começa com `ENTREGA:`.

## Regras de condução

- Nunca dizer ao cliente "vou encaminhar para a equipe / financeiro / colega". Dizer o que acontece em seguida, na primeira pessoa.
- Resposta curta ("sim", "pode", "pix") se interpreta pela última mensagem da farmácia.
- Etapas A a N: abertura com o que orçar, saudação, falta de receita, receita cortada, mudança de itens, negociação, aprovação, aviso de pagamento, link com problema, frete e prazo, dúvida técnica, adiamento, despedida, cliente cobrando.
- Adiamento ("agora não", "vou adiar") não é escalada: encerra como a Nicole. Escalada fica para quem vai comprar em outro lugar.
- Apresentação: "Aqui é a Monica, da equipe da consultora Nicole". Ela não se apresenta como a própria Nicole.

## Pendente de confirmação do Ricardo

- "O frete é calculado no próprio link de pagamento, pelo seu CEP" (frase de uma resposta da Nicole): vale sempre?
- Motoboy em Maringá R$ 5,00, frete cortesia acima de R$ 250 para a Mais Cabello e parcelamento em 3x: hoje são ponto de entrega; a Monica não informa.
- Apresentar-se como Monica ou de outra forma.

## Bateria comparativa (retrato das 20h30 de 23/11)

Base: 61 ciclos da Nicole, todos os números, 21 a 23/11; 209 lotes de cliente elegíveis.

- Respondidos: 199. Pulados por anexo que ela não lê: 4. Na fila: 6. Erros: 0.
- Conduziu sozinha (sem ponto de entrega): 52 lotes, 26%. Com o prompt 1.8, na amostra de 48, mais da metade era "encaminhar" ou "escalar" com frase de repasse.
- Pontos de entrega: link de pagamento 45, orçamento 45, confirmação do pagamento 23, orçamento atualizado 13, negociação 13, prazo 5, dúvida técnica 3.
- Frases de repasse ("vou encaminhar para a equipe", "colega", "financeiro"): 0. Escalada: 1. Calada: 3.
- Nenhuma resposta pede comprovante nem pergunta entrega ou retirada. Em 4 ela diz "recebi o comprovante" quando o cliente enviou por conta própria.
- Só anexo depois do link: 7 de 14 casos tratados como confirmação de pagamento.

Falhas que restam: "Sim" como primeira mensagem do ciclo sem nada antes no histórico; 1 caso de imagem com legenda de orçamento em que ela ainda pediu nova foto; em 1 caso disse que o anexo não chegou quando o cliente afirmou ter enviado.

## Tabelas e tela

- `monica_sombra` (coluna `prompt_versao` = 1.9): bateria atual. `monica_sombra_prompt18`: 48 respostas com o prompt 1.8.
- Tela "Cliente, Nicole e Monica": https://claude.ai/artifact/UNMdVXhPwraKECMqDasbPT (privada; arquivos em `/home/claude/work/tela`).
- Ponte `neDxHFDpVBiW49bm`: ligada até fechar os lotes restantes; desligar depois.
