# Monica — prazo do orçamento para mensagens depois das 17h

Regra pedida pelo Ricardo em 26/11/2026. No ar no `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`), versão publicada `1864417d-e8f0-4868-a49b-52a40da7b954`. Nada é enviado a clientes; vale para as respostas em sombra do painel de triagem.

## A regra

Conta a hora em que a mensagem do cliente chegou (horário de Brasília, campo `Time` do evento).

| Hora da mensagem | O que a Monica diz sobre o prazo |
|---|---|
| antes das 17h | nada muda: "o mais rápido possível", sem prometer horário |
| 17h00 a 17h29 | o orçamento já está sendo solicitado; pode sair ainda hoje, mas é provável que chegue amanhã nas primeiras horas do dia |
| 17h30 a 17h59 | o orçamento já está sendo solicitado e é quase certo que será enviado amanhã nas primeiras horas do dia |
| 18h00 em diante | o orçamento será encaminhado amanhã nas primeiras horas do dia (não diz que pode sair hoje) |

- Só entra quando a resposta fala de orçamento (ou orçamento atualizado). Saudação, pergunta de triagem e acompanhamento não recebem o aviso.
- É a única exceção à proibição de prometer horário (seção 0.2 do prompt).
- De segunda a quinta diz "amanhã"; sexta, sábado e domingo diz "no próximo dia de atendimento" (decisão provisória: falta o Ricardo dizer se há atendimento no sábado).
- Madrugada (da meia-noite até abrir) não foi tratada: hoje segue como horário normal.

## Como foi feito

Nó Code `Prazo fora do horario`, entre `Conversa anterior` e `Atendimento do piloto?`. Calcula a faixa e acrescenta à mensagem do agente a linha `[PRAZO FORA DO HORARIO]` com o conteúdo a dizer. Devolve também `prazo_faixa` (`17h_17h30`, `17h30_18h`, `18h_em_diante` ou vazio). A seção 0 do prompt (1.9.6) não foi alterada; a exceção está declarada no próprio aviso.

## Testes (26/11)

- Código testado nos limites: 16:59 (nada), 17:00, 17:29, 17:30, 18:00, sexta 19:10, 08:00 e 00:20 (nada).
- Conversas reais refeitas:
  - 893329 (17:25, Nicole): "O orçamento já está sendo solicitado. Pode ser que seja enviado ainda hoje, mas é provável que chegue amanhã, nas primeiras horas do dia."
  - 892431 (17:11, João): mesma frase.
  - 895561 (18:13, Nicole): "…o orçamento será encaminhado amanhã, nas primeiras horas do dia."
- A faixa 17h30–18h foi testada só no código, não em conversa real.

## Pontos em aberto

- O agente repete a frase quase igual em todas as respostas da mesma faixa; se for preciso variar, sortear entre várias redações no fluxo (como saudação e encaminhamento).
- Sábado/domingo e madrugada: aguardando definição do horário de atendimento.
- Levar a regra para a seção 0 do prompt quando ela for revisada.
