# ALMA - Link de pagamento TESTE (ENVIA só ao número do Ricardo)

Fluxo n8n `1yoFF61flml3diqQ`, criado e publicado em 14/12/2026 a pedido do Ricardo, **apenas para o teste** no número dele ("sim, confirmo... APENAS PARA ESSE TESTE"). Desligar (despublicar) depois do teste.

## O que faz (a cada minuto)

1. `pedido-de-link.sql`: só age com `monica_config.modo = 'teste'` e sem pausa do Fórmula Certa. Procura, nos últimos 10 minutos, mensagem do **número do Ricardo** com "link" + "pag" (ou "pix"). Reserva em `monica_producao` com `regra = 'link_pagamento'` (aparece no painel).
2. Login do robô (credencial `Fórmula Certa - Robô Mônica`).
3. `consulta-cpf-envia-digitos-pagamento-1.js`:
   - acha o atendimento aberto (não Novo) do cliente pelo telefone (`listar`, 1 dia, até 2 páginas);
   - consulta o perfil do cliente: `GET /clientes/api/cliente/obterDadosParaPerfil/{clienteId},{tenant}`, campo `resultado.documento` (ou `clienteDocumento[].numero`);
   - envia duas mensagens: aviso de que vai consultar o CPF e os **2 últimos dígitos** para validação;
   - devolve o atendimento ao atendente original, se o envio o tiver mudado, e muda o status para **Pagamento 1** (status 8, `6ae1dfef0239f911f12f5e8e`, `manterAtendente: true`).
4. Grava o resultado em `monica_producao` e as chamadas em `fc_chamadas` (fluxo `link_pagamento_teste`). Em falha do Fórmula Certa, aciona a pausa de 15 min.

## Cuidados

- O CPF não é gravado: só os 2 últimos dígitos passam pela mensagem; no banco a resposta fica com `*XX*`.
- Regras de carga: 1 s entre chamadas, teto de 12 chamadas por execução, disjuntor.
- Mais de um atendimento aberto no mesmo telefone: usa o atualizado por último, desde que nos últimos 15 min e com os outros parados há mais de 5 min antes dele; senão é dúvida. A lista dos candidatos (número, status, hora) vai para o aviso do painel.
- Na dúvida (atendimento não encontrado, mais de um aberto sem um claramente mais recente, CPF ausente) não envia nada e relata no painel. Um novo pedido do cliente depois de uma dúvida é tentado de novo.
- 1º teste (19:23 de 14/12): parou em `mais_de_um_atendimento_aberto`, sem enviar nada. Ajustado acima.
- 2º teste (19:27 de 14/12): **concluído**. Consultou o CPF, enviou as 2 mensagens (com os 2 últimos dígitos) e mudou para Pagamento 1, mantendo o atendente. Usou o atendimento mais recente do número (003110713289), não o 10706542. 8 chamadas ao Fórmula Certa na hora, média 0,48 s, nenhuma falha.
- 3º teste (20:40 de 14/12): **concluído**. Pedido às 20:40:02, respostas às 20:41:30 e 20:41:36 (6 s entre elas), Pagamento 1 no mesmo atendimento 003110713289. As mensagens voltaram pelo coletor como `sentido = atendente`. Um pedido às 20:36, com o fluxo desligado, ficou sem resposta, como esperado.
- Fluxo **despublicado** logo após cada teste (regra do Ricardo: "apenas para esse teste").
