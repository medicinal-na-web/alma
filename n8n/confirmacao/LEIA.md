# Confirmação da fórmula (orçamento vira requisição)

Pedido do Ricardo em 27/12/2026, 13:51. **Nada disso grava ou envia.** O robô ainda não clica em "Aprovar Orc.".

- `agenda.js`: regra da data e da hora de retirada. `testar.js`: casos de teste. `consultas.sql`: leituras. `no.js`: ligação dos dois no nó do n8n.
- Fluxo `6YAwr20wEbJPYwVT` (Pipão, inativo): recebe o número do pedido e devolve data e hora, ou o motivo para o vendedor.
- Fonte: Postgres Local (`orc_link_app` tipo de entrega e pagamento, `orc_entrega_agendada` dia e período, `orc_agenda_oferta` retirada e postagem, `orc_agenda_dia` dias fechados) e DDD no Fórmula Certa. No banco do Fórmula Certa o campo da tela fica em `FC12100.DTRET` e `HRRET`.
- "Um dia antes" foi lido como dia útil anterior. Confirmado pelo Ricardo em 27/12.

## Regra comparada com o que a equipe gravou (requisições de 14 a 24/12, só pedidos com data no checkout)

- A data calculada foi igual em cerca de 80%: retirada 256 de 318, entrega 348 de 432, Correios 99 de 131.
- Hora: retirada às 16h quase sempre; DDD 67 às 20h em 30 de 35. Na entrega, muitos foram gravados com 16h em vez de 18h ou 19h.
- Correios fora do DDD 67: a regra diz 22h, mas a equipe gravou quase sempre 21h ou 20h (22h em só 2 de 96). O Ricardo confirmou 22h em 27/12.

## Tela (27/12, 13:57, olhada no pedido de teste, sem aprovar)

"Aprovar Orc." com o orçamento selecionado abre a mesma tela de Receitas da repetição, em modo Requisição ("Inclusão Via Orçamento"), com o número do orçamento e tudo preenchido. O campo Retirada vem com a data do orçamento, que pode já ter passado. Cancelar e responder Sim a "Dados não gravados. Confirma cancelamento?" volta sem aprovar. As telas seguintes estão em `robo-repeticao/LEIA.md`, "Aprovar o orçamento pago".
