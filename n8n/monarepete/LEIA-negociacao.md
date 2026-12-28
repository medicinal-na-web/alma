# MONAREPETE 2: do orçamento enviado até a entrada da fórmula

Pedido do Ricardo em 28/12/2026, 16:24 e 16:25. **Prévia. Nada disso envia, muda status ou aprova.**

1. Orçamento entregue: a Mônica pede que o cliente confira fórmula, doses, quantidade e valor.
2. Cliente confirma: lê o cadastro e pergunta se o CPF termina em XX.
3. Cliente confirma: atendimento vai para Pagamento 1. O Pipão gera e manda o link (W9 a cada 5 min, W13 a cada minuto).
4. Link pago, com valor igual ao do orçamento: calcula a retirada (`n8n/confirmacao/`) e o robô aprova (`robo.ps1 aprovar`).

Vai ao vendedor: CPF que não confere ou não cadastrado (sem dizer que o CPF está errado), desconto, preço ou forma de pagamento, mudança, dúvida, arquivo, desistência, valor pago diferente, sem data de retirada, link que não sai em 15 min. "Paguei" repetido nunca aprova duas vezes. O robô atualizar o CPF no cadastro é ideia dele para depois.

- `negocia.js`: decisão e textos. `testar_negocia.js`: 77 casos simulados.
- `cpf_pagamento1.js` / `.ts`: fluxo `4d198g21RIllQdQV` (Pipão, inativo). Leitura do CPF ensaiada em 28/12 16h28 no cadastro do Ricardo. `PODE_MUDAR=false` trava o Pagamento 1. Não guarda execução nem dígitos.
- Falta: ligar ao `11GINMqRgcHeT2t9`, ler o pagamento (`orc_link_app`), tarefa "aprovar" na fila e no `fila.ps1`, versão nova do robô no 208 e aprovação real provada pelo robô.
