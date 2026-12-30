# Robô que repete fórmulas no MobyPharma

Faz a parte repetitiva: com o pedido já aberto pelo CRM, clica em Nova Fórmula, informa a requisição, passa pelos avisos e para quando o orçamento está gravado. **Não encaminha ao CRM e não envia nada ao cliente.** Não usa IA nem o mouse: aciona os botões pelo nome.

**Situação em 24/12/2026:** gravou de verdade uma repetição igual no servidor 208, no pedido de teste do próprio Ricardo (orçamento 246253, 17 segundos). A mudança de quantidade e de potes passou no ensaio real em 26/12 (três fórmulas, sem gravar); gravar com quantidade nova ainda não foi feito. Não está em uso.

## Onde roda

Dentro do servidor onde o MobyPharma está aberto (área de trabalho remota com a barra do Windows, como no vídeo de 23/12), na mesma sessão. No dia 24/12 funcionou no SERVIDOR_208; a conexão do 204 abre só o Fórmula Certa e não serve. Pelo lado de fora ele só veria uma imagem. Não precisa instalar nada; usa o PowerShell do Windows.

## Travas

O robô se recusa a começar, ou para e deixa a tela como está, quando:

- a requisição tem item controlado, tem item sem cadastro ou a conferência não foi feita;
- o cliente da requisição não é o do pedido, ou não está em `clientes_liberados`;
- o pedido aberto é outro, ou a data final do filtro não é hoje;
- a fórmula não aparece como "Fórm. Repetida: SIM";
- aparece uma tela desconhecida, fora de ordem ou com botões diferentes;
- a tela não anda no tempo de espera (ele nunca clica duas vezes);
- a mesma fórmula já foi gravada naquele pedido, ou parou no meio da gravação.

Tudo fica em `registro.csv`. Para parar: Ctrl+C, ou um arquivo `PARAR.txt` na pasta.

## Mudar a quantidade ou o número de potes

Regra do Ricardo (26/12, 18:23): quantidade e potes o robô muda sozinho. Dose, componente, forma e controlado vão ao vendedor.

Três colunas da `fila.csv`: `capsulas` e `potes` (vazias = igual à requisição) e `original`, o retrato da requisição no banco: `UNIDADE/VOLUME/CONTEM/POTES`, por exemplo `CAP/120/3/1`.

- Cápsula, comprimido e sachê: a quantidade é o **Volume** (doses). O "Contém" é quantas cápsulas há em cada dose e nunca é trocado, porque mudaria a dose.
- `UN` com volume 1: a quantidade é o "Contém", trocado na janela Volume-Base.
- Gramas e ml: só o número de potes muda. Quantidade diferente vai ao vendedor.

O robô só escreve se a tela mostrar exatamente o `original`. Antes de "Dados corretos?" confere de novo os três campos. Aviso de dosagem com quantidade ou potes mudados: para. `capsulas_permitidas` no `config.txt`: vazio = não muda nada, `qualquer` = 1 a 999, ou uma lista. Faltam os limites do farmacêutico.

Visto no sistema real em 26/12, 19:18 a 19:35 (224449-4 com 60 doses e 2 potes; 224449-0 com 60 unidades e 2 potes; 909040-0 com 2 potes; tudo sem gravar):

- "Cadastro de Clientes" e "Funcionário Recepção" abrem quando o cursor sai do campo do cliente. Na repetição igual isso só acontece no OK; na alterada, logo ao entrar no Volume. O robô entra no campo por clique na fila de mensagens, porque com `SetFocus` ficava preso.
- Com a fórmula alterada, o primeiro OK só leva aos componentes. O robô aperta um segundo OK, uma única vez, antes de qualquer gravação.
- No Cancelar do ensaio, o Q.S.P. é perguntado de novo.
- **O Fórmula Certa recalcula as cápsulas por dose** (o "Contém" foi de 3 para 2, sem mudar os mg). Acontece também na repetição igual: 246259 foi gravado com 2, e a original tinha 3. Nas repetições de 14 a 18/12, mudou em 16 de 507 fórmulas em cápsula com a mesma quantidade. O robô aceita só em `CAP`, de 1 a 9 inteiras, e anota no `registro.csv`. A Mônica avisa o cliente que esse número pode variar.

## Desconto e trava de preço

Decisão do Ricardo (26/12, 19:39): repetir o desconto da última compra, com limite de 40% (confirmado por ele em 27/12).

- O nó `Decidir` da fila calcula `desconto` (% inteiro: VRDSC sobre PRCOBR da requisição original) e `precoantes` (preço cheio de antes, na proporção da nova quantidade e dos potes). O acréscimo antigo (VRTXA) não é repetido.
- Desconto acima de `desconto_maximo`: nem começa, vai ao vendedor.
- Na janela "Acréscimo e Desconto" o robô compara o preço cheio de agora com o de antes. Subiu mais que `preco_sobe` (15%), caiu mais que `preco_cai` (20%) ou não há preço de antes: grava sem desconto, anota `PRECO: ...` no `registro.csv` e **não envia**. O `ciclo.ps1` libera o CRM e termina com o código 4; a fila anota `PAROU` com o motivo e continua no próximo pedido.
- Dentro da faixa: arredonda o preço final para o real inteiro mais próximo (regra do Ricardo, 27/12: sem valores quebrados), escreve o desconto em R$, confere o preço final exato e segue.
- Essa janela só aparece depois de "Dados corretos? Sim", com o orçamento já gravado. Por isso o ensaio não chega nela.
- Gravação real em 27/12, 10:32, autorizada pelo Ricardo só para esse caso, sem enviar: 224449-4 com 60 doses, 2 potes e 10% de teste, orçamento 246260, de R$ 523,00 por R$ 470,70 (antes do arredondamento). O campo em % só preenche o campo em R$; o preço final só muda ao sair do campo em R$. O robô ficou esperando e uma tecla Tab à mão o destravou. Corrigido: agora escreve direto em R$. O caminho novo ainda não foi provado no sistema real.
- Na mesma gravação, ao fechar a janela Orçamentos veio "Dynamic SQL Error -502, invalid cursor" (orçamento já gravado). Havia backup rodando, segundo o Ricardo; causa não confirmada. O robô parou, como deve, e agora espera 2 s com a tela parada antes de fechar.
- Medido em 6.070 repetições (18/11 a 18/12): 94% tinham desconto e cerca de 92% ficam em até 40%. O preço cheio cresce na proporção do número de potes (de 1 para 2 potes, 1,98 vez em 104 casos).

### Manter o valor do último pedido (regra do Ricardo, 28/12, 16h58)

- Quando a fila traz `precopago`, vale esta regra no lugar do desconto em %. Valor pago = PRCOBR menos VRDSC da requisição original; o acréscimo (VRTXA) não entra (conferido em 28/12 contra o valor vendido no Moby, só totais: 309 de 330 iguais nas vendas de uma série só).
- O preço final nunca passa do valor pago, arredondado para baixo no real inteiro. Se a tabela de hoje já estiver igual ou menor, fica o preço de hoje, sem desconto.
- Se manter o valor pedir mais de `desconto_maximo`, ou se o preço cheio sair da faixa de `preco_sobe`/`preco_cai`: grava, não envia, vai ao vendedor.
- Quem avisa o cliente de que o valor foi mantido é a Mônica (`n8n/monarepete/negocia.js`).

## Q.S.P. igual ao original

A coluna `qsp` da `fila.csv` vem da consulta 1 e repete o que está na requisição original (S ou N), sem regra por espécie. Conferido no banco (requisições de 20/10 a 17/12/2026): espécies 2, 3 e 4 têm Sim em cerca de 98%, a 5 em 25% e a 1 em 7%. O Sim fica em um único componente, quase sempre o último, e no teste real a tela perguntou uma vez por fórmula. O robô para, sem gravar, se a coluna estiver vazia ou com `?`, se perguntar duas vezes ou se a caixa Q. S. P. da fórmula terminar diferente do original.

## Mais de uma requisição no mesmo pedido

Uma linha da `fila.csv` para cada requisição e série, todas com o mesmo pedido. O robô confere todas antes de começar (uma recusada = não começa nenhuma), repete uma por vez e, no fim, mostra a lista de orçamentos para o `enviar.ps1`. Se parar no meio, avisa PEDIDO INCOMPLETO: não enviar; completar o que falta com `-Linha <n>`. `-Pedido <número>` escolhe outro pedido da fila.

**Ensaio real em 25/12/2026, sem gravar, no pedido do próprio Ricardo:** 909040 (espécie 2, Q.S.P. Sim) e 224449 (Q.S.P. Não) em sequência, com um só comando, em 37 segundos. Nova Fórmula fica liberada entre uma e outra. Antes de "Dados corretos?", o robô lê a caixa Q. S. P. da fórmula e confere com o original. **Gravação real às 12:23, com autorização do Ricardo para esse caso:** as duas em um comando, orçamentos 246255 (26 s) e 246256 (22 s). O pedido, com quatro orçamentos (R$ 552,00), foi enviado ao número dele e entregue às 12:28.

Visto no mesmo dia:

- Com anexo no pedido aparece "Inteligência Artificial lendo a receita. Deseja efetuar a inclusão manual?" (o texto não é legível): o robô responde Sim, só logo depois de Nova Fórmula.
- "DOSAGEM ULTRAPASSADA!" (OK e Cancelar), na 959439. Regra do Ricardo (25/12): aceitar quando a repetição é igual à original. O robô aciona OK, segue e deixa o aviso no `registro.csv`. Se a quantidade de cápsulas mudou, para. A consulta 2 confere, depois, se as doses gravadas são as mesmas. No ensaio real de 25/12 a 959439 passou pelo aviso e chegou a "Dados corretos?", sem gravar; o farmacêutico ainda precisa validar.
- "Capacidade de entrega em <data> esgotada! Continua?" (visto em 26/12, só ao gravar, logo depois da retirada). Regra do Ricardo (26/12): desconsiderar sempre. O robô responde Sim uma vez e deixa o aviso no `registro.csv`. Como o texto é desenhado e o Windows não lê, só vale para a pergunta Sim/Não que vem logo depois da retirada; em outro ponto, ou uma segunda vez, para.
- O primeiro acionamento do menu do CRM depois de Encaminhar CRM se perdeu duas vezes: `comum.ps1` agora repete a abertura do menu. A repetição ainda não foi exercida.

## O cliente pede várias quantidades e escolhe uma

Rotina pedida pelo Ricardo em 27/12: gravar um orçamento por quantidade, mandar todos, o cliente escolhe, e o robô marca os outros como `Cancelado` e reenvia. O cliente vê só o escolhido para pagar.

**Variações.** A mesma requisição e série pode vir mais de uma vez no pedido, desde que a quantidade ou os potes sejam diferentes. A comparação é com o que vai ser feito: pedir 120 numa fórmula que já é de 120 conta como repetida e é recusada. No `registro.csv` a coluna `serie` vira `4/60/2` (série/quantidade/potes) quando algo muda, e continua `4` na repetição igual.

**Ensaio real em 27/12 às 11h10, pela fila e sem gravar:** 224449-4 com 60 e com 90 doses (a original tem 120) no mesmo pedido, 70 segundos ao todo.

**Escolha (`escolher.ps1`).**

- `.\escolher.ps1 <pedido> -Cancelar a,b -Ficam c`: ensaio. Abre, confere a lista, chega em "Cancelado" no menu e fecha com Esc. Não cancela.
- `... -Telefone <número> -Valendo`: cancela, volta ao CRM, confere a mensagem e para antes de enviar.
- `... -Telefone <número> -Valendo -Enviar`: faz tudo e libera o CRM. Pede para digitar CANCELAR E ENVIAR.

Como ele acerta a linha: o Windows não lê a lista "Itens do Pedido", mas Ctrl+C copia a linha marcada com os títulos das colunas. O robô lê a lista inteira, confere que `-Cancelar` e `-Ficam` juntos são todos os disponíveis (se houver outro, para), marca a linha, confere o número antes e depois de abrir o menu, lê o menu e só então escolhe "Cancelado". Depois lê a linha de novo para ver se a situação mudou. O `enviar.ps1` só envia se a mensagem tiver exatamente os escolhidos e o total deles.

**Ensaio real em 27/12 às 11h06, no pedido de teste do Ricardo, sem cancelar:** entre 8 orçamentos achou o 246259 e chegou em "Cancelado"; 21 segundos com abrir e liberar o CRM.

**Valendo em 27/12 às 11h57, com autorização do Ricardo para esse caso:** o 246259 foi cancelado e saiu da mensagem do CRM, sem Salvar e sem nenhuma pergunta. Os 7 que ficaram (R$ 1.115,70) foram reenviados e entregues no número dele; cerca de 65 segundos somando as duas partes. Ainda não se sabe se dá para voltar a "Disponível". A Mônica ainda não mostra as opções nem entende a escolha, e a fila ainda não tem a tarefa "escolher".

## Uso

1. Copiar a pasta para o servidor. Copiar `config.exemplo.txt` para `config.txt` e `fila.exemplo.csv` para `fila.csv` e preencher.
2. Rodar a consulta 1 de `consultas.sql` (fluxo manual do n8n) e pôr o resultado na `fila.csv`.
3. No MobyPharma, data final do filtro = hoje. No CRM, assumir o atendimento e clicar em Abrir Moby. Atendimento Finalizado não mostra Abrir Moby. Depois de cada execução, abrir de novo pelo CRM: o MobyPharma apaga o botão Nova Fórmula. O robô não lê o número do pedido na tela e pergunta; confira antes de responder S.
4. No PowerShell, na pasta do robô:
   - `.\robo.ps1 inspecionar` só lê as janelas e salva `inspecao.txt` (letras viram "a", números viram "9");
   - `.\robo.ps1` faz o ensaio: vai até "Dados corretos?", responde Não e cancela;
   - `.\robo.ps1 gravar` grava, depois de digitar GRAVAR.
5. Depois de gravar, rodar a consulta 2: componentes iguais e orçamento dentro do pedido.

Se o Windows recusar o script, é o TI quem libera; não contornar.

## Falta confirmar no sistema de verdade

- O preço com quantidade ou potes alterados: só aparece depois de gravar.
- O fechamento automático da janela Orçamentos no fim, incluído depois da gravação real.
- Título do aviso "inclusão manual", que não apareceu no ensaio (o pedido não tinha receita anexada).
- Gravar com a quantidade de cápsulas alterada ou os potes alterados (os ensaios param, como previsto, em "Dados corretos?").
- Regra de item controlado: validar com o farmacêutico.
- Se o contrato com a Fagron permite um robô nas telas.

Testes: `testes/testar.sh` (Linux, com wine e mono), `testar-ciclo.sh`, `testar-fila.sh` e `testar-escolher.sh` (com pwsh). Dados reais de cliente não entram neste repositório.

## Abrir o pedido pelo CRM (`crm.ps1`)

`powershell -nop -ep Bypass -file .\crm.ps1 <pedido> [-Abrir]`. Usa a leitura de tela do Windows (UI Automation) no Chrome já aberto e com login feito, sem mouse. Pesquisa o pedido, confere que é o único da lista, que está Em Atendimento e no nome do usuário do CRM, retoma pelo telefone do cartão (clicar no cartão só consulta) e aciona Abrir Moby. Sem `-Abrir`, para antes. Nunca aciona Enviar orçamento, Finalizar, Pausar nem Transferir.

- Testado em 24/12/2026 no pedido de teste: 8 segundos até o MobyPharma com Nova Fórmula liberada.
- Precisa começar na lista de atendimentos, em `https://www.formulacerta.app.br/v3#/atendimento` (com `www`), sem atendimento aberto.
- O mesmo login em outro lugar derruba a sessão.

## Ciclo completo

1. `crm.ps1 <pedido> -Abrir`: do CRM ao MobyPharma (8 s).
2. `robo.ps1 gravar`: repete e grava (24 s).
3. `enviar.ps1 <pedido> -Orcamentos a,b -Total 360,00 -Telefone <número> -Enviar`: Encaminhar CRM, Enviar orçamento, confere na prévia em texto os orçamentos, o total e o telefone, desmarca o link de pagamento e envia. Sem `-Enviar`, para antes. `enviados.csv` impede enviar duas vezes.
4. `liberar.ps1 <pedido>`: Pausar com o status sugerido, Aguardando Confirmação. O CRM volta para a lista (3 s).

Testado em 24/12/2026 no pedido do próprio Ricardo: orçamento 246254 gravado, mensagem com 246253 e 246254 (R$ 360,00) entregue às 21h28 no número dele, CRM livre às 21h29. `comum.ps1` tem as funções comuns.

### Um comando só (`ciclo.ps1`)

- `powershell -nop -ep Bypass -file .\ciclo.ps1 <pedido>`: ensaio. Abre pelo CRM e vai até "Dados corretos?". Não grava nem envia.
- `... <pedido> -Telefone <número> -Gravar`: grava, volta ao CRM, confere a tela de envio e para antes de enviar.
- `... <pedido> -Telefone <número> -Gravar -Enviar`: faz tudo e libera o CRM. Pede uma única confirmação, no começo: digitar GRAVAR E ENVIAR.

A próxima etapa só começa se a anterior terminou bem. Os orçamentos e o total esperados são a soma do que o `registro.csv` mostra gravado no pedido; se o pedido tiver item que o robô não gravou, o `enviar.ps1` vê a diferença e para. O robô não pergunta mais o número do pedido, porque o `crm.ps1` acabou de abri-lo por esse número. A consulta 2 continua à parte, porque os dados levam de 5 a 10 minutos para chegar à réplica.

**Ensaio real em 25/12/2026, 12:36, no servidor 208 e no pedido do Ricardo:** abriu pelo CRM e repetiu 909040 e 224449 até "Dados corretos?" em 40 segundos, sem gravar e sem perguntas. **Ciclo completo de verdade às 12:39, com autorização do Ricardo para esse caso:** 959439 (com o aviso de dosagem) gravada no orçamento 246257, R$ 81,00; mensagem com os cinco orçamentos do pedido (R$ 633,00) entregue no número dele às 12:41; CRM livre; 65 segundos ao todo. As paradas foram testadas com etapas de mentira (`testes/testar-ciclo.sh`, 17 casos). Desde então o ensaio termina devolvendo o pedido ao CRM e liberando a tela (feito à mão uma vez; pelo `ciclo.ps1`, ainda não rodou no servidor).

**Chrome atrás de outra janela (25/12):** ele para de se atualizar e o robô não vê o total novo. O `comum.ps1` agora minimiza e maximiza o Chrome para trazê-lo à frente. Funcionou no `enviar.ps1` e no `liberar.ps1` e no `crm.ps1`.

## Fila (`fila.ps1`)

1. Alguém (depois, a Mônica) põe linhas na tabela do n8n `ALMA fila repeticao`: pedido, requisicao, serie, capsulas e potes (vazios = iguais), modo (`ensaio`, `gravar` ou `enviar`) e status `NOVO`. Uma linha por fórmula.
2. O fluxo `UX2uJETeNQnBBQPW` confere no banco, só com SELECT: cliente, item controlado, cadastro, Q.S.P. e telefone. Marca `PRONTO` ou `VENDEDOR`, com o motivo. Se uma fórmula não serve, o pedido inteiro vai ao vendedor.
3. No servidor 208, o `fila.ps1` pede o próximo pedido ao fluxo `MQH0VTpnDY1kOyKc`, roda o `ciclo.ps1 -PelaFila` e devolve o resultado: `FEITO` ou `PAROU`.

- `.\fila.ps1` só ensaia; `-Gravar` pode gravar; `-Gravar -Enviar` pode enviar, com uma confirmação no começo que vale para a sessão. Vale sempre o menor entre a linha da fila e a sessão. `-Uma` atende um pedido e termina. `PARAR.txt` ou Ctrl+C param.
- Se um pedido para, a fila inteira para (menos na trava de preço, que só separa aquele pedido). Linha `PEGO` sem resultado bloqueia as próximas até uma pessoa conferir e corrigir o status na tabela.
- Entrada pela Mônica (MONAREPETE, no mesmo n8n): subfluxo `t1IxpTD663kHCK9f`, publicado em 26/12 para o teste no número do Ricardo. Recebe o payload `{ pedido, modo, formulas: [{ requisicao, serie, editaveis: { quantidade, potes } }] }`. Só `editaveis` muda a fórmula; cliente, doses, forma e Q.S.P. são lidos no banco e qualquer outro campo recusa o pedido inteiro. Só aceita `ensaio`, põe todas as linhas ou nenhuma e recusa pedido que já está na fila.
- Clientes liberados: lista no nó `Decidir` e no `config.txt`. Em teste, só o cadastro do Ricardo.
- Chave: credencial Header Auth do n8n chamada `ALMA - Robo da fila`, cabeçalho `X-Alma-Fila`. No servidor, `.\fila.ps1 -GuardarChave` guarda cifrada para o usuário do Windows. O `fila_url` do `config.txt` é o endereço de produção do webhook.
- O telefone fica na tabela só enquanto o pedido está na fila; sai quando ele termina.

**Situação em 25/12/2026:** primeiro ensaio real pela fila às 18h19, no pedido de teste, sem gravar nem enviar: o `fila.ps1 -Uma` pegou duas fórmulas (Q.S.P. Sim e Não), abriu o pedido, ensaiou as duas, liberou o CRM e anotou `FEITO` em cerca de 50 s. `MQH0VTpnDY1kOyKc` está publicado (sem a chave responde 403) e não guarda execuções, porque elas teriam a chave e o telefone. `UX2uJETeNQnBBQPW` foi publicado em 26/12 e roda a cada minuto (sem linha `NOVO`, não toca no ERP). Atendimento novo demora a chegar à réplica: a linha fica `NOVO` por até 30 minutos antes de ir ao vendedor. O `fila.ps1` não fica ligado no servidor: só roda quando alguém o inicia.

**Primeira vez valendo pela fila, 18h24, com autorização do Ricardo para esse caso:** 909040 gravada no orçamento 246258 (R$ 12,00) em 20 s; ciclo completo em cerca de 55 s. A mensagem saiu do CRM, mas o WhatsApp **recusou** (erro 131047: mais de 24 h desde a última mensagem do cliente) e o robô, sem conferir, anotou `FEITO`. Corrigido no mesmo dia: depois de enviar, o `enviar.ps1` lê a conversa por até 60 s (`error-message-icon` = recusada; `done_all` = entregue) e grava `ENTREGUE`, `NAO_ENTREGUE` ou `SEM_CONFIRMACAO` no `enviados.csv`. Recusada: o CRM é liberado, a fila anota `PAROU` com o motivo e uma pessoa fala com o cliente; o mesmo envio pode ser repetido depois. As duas leituras foram provadas de verdade: a recusa das 18h25 e, depois de uma mensagem do Ricardo, o reenvio das 18h42, `ENTREGUE` 9 s após o envio. Banco conferido às 18h42: 246258 igual à 909040 (FALTANDO 0, SOBRANDO 0, NO_PEDIDO 1, QSP_IGUAL 1). Fora das 24 h só um modelo aprovado chega ao cliente, e o robô não envia modelo.

**Ciclo completo a partir do WhatsApp, 26/12/2026, com autorização do Ricardo para esse caso:** ele pediu e confirmou a fórmula com a Mônica (MONAREPETE), ela pôs na fila e o robô começou sozinho. Orçamento 246259 (224449-4, R$ 524,00), pedido de R$ 1.169,00 `ENTREGUE` às 11:01. O robô parou no aviso de capacidade de entrega, ainda desconhecido, e o fim (Sim, envio e liberação) foi acionado à mão. O aviso foi ensinado depois e provado só nas telas de mentira (o ensaio não chega nele). No banco, 246259 tem os 3 componentes iguais aos da 224449-4 (FALTANDO 0, SOBRANDO 0, QSP_IGUAL 1). Depois do teste, a entrada da fila voltou a aceitar só `ensaio`.

O robô recusa gravar duas vezes a mesma requisição no mesmo pedido. Nesse teste a repetição foi autorizada e a linha antiga do `registro.csv` foi marcada à mão (cópia em `registro-antes-da-fila.csv`); a trava não mudou.

Para guardar a chave, colar com o botão direito ou Ctrl+V; chave com menos de 8 caracteres é recusada (em 25/12 o Ctrl+V tinha guardado um caractere só).

**Falta:** atendimento Novo ou de outro vendedor, queda de login, usuário próprio.

## Aprovar o orçamento pago (vira requisição)

Rotina pedida pelo Ricardo em 27/12. `.\robo.ps1 aprovar -Pedido <n> -Orcamento <n> -Cliente <n> -Valor 12.00 -Retirada "29/12/2026 16:00"` ensaia: vai até "Dados corretos?", responde Não e cancela. Com `-Valendo` aprova, depois de digitar APROVAR. A data e a hora vêm do cálculo em `n8n/confirmacao/`.

Ordem das telas, vista em 27/12 às 14h05 na aprovação real do 246255 (autorizada pelo Ricardo só para esse caso), feita à mão pelo teclado: Aprovar Orc. → fórmula na janela "Receitas" (não na "Orçamentos") → OK → Funcionário Recepção → Dados Corretos? → Q.S.P.? → Volume-Base → Embalagem → Condições de Pagamento → Acréscimo e Desconto → Retirada → orçamentos pendentes → Imprime Ficha de Pesagem? → Imprime Requisição?

- Só a retirada muda. O sistema recusa data anterior à de hoje, e a que vem preenchida é a do orçamento.
- **O valor só vale ao sair do campo** (causa provável, falta provar). Na aprovação à mão a hora 16:00 foi escrita e o OK apertado sem sair do campo: o banco ficou com a data certa e a hora antiga, 12:22. O robô sai do campo com Tab e confere de novo antes do OK. Conferir sempre `DTRET` e `HRRET` no banco depois; em 27/12 a cópia demorou entre 17 e 43 minutos para mostrar a requisição.
- "O(s) orçamento(s) abaixo estão pendentes": `Incluir Próximo` abriria a aprovação de outro orçamento. O robô responde Cancelar e aprova um por vez.
- Impressão da ficha de pesagem e da requisição: sempre Não (Ricardo, 27/12).
- Se o preço final for diferente do valor pago, se o orçamento não estiver disponível no pedido, se a data for passada ou domingo, ou se aparecer tela desconhecida, para.
- Depois de um cancelamento o "Aprovar Orc." fica apagado: é preciso reabrir o pedido pelo CRM (`crm.ps1`). Não se sabe ainda se acontece também depois de aprovar.
- Pela fila (28/12): linha com `modo = aprovar`, `orcamento`, `preco` e `retirada`. `aprova.ps1` abre o atendimento já em "Pagamento" (`crm.ps1 -Abrir -Pago`), aprova e libera o CRM. Só anda com `.\fila.ps1 -Gravar -Enviar -Aprovar` e a frase digitada; sem `-Aprovar`, só ensaia. Código 5 = aprovou, mas o CRM não foi liberado: não repetir.
- Testado só em telas de mentira. Falta: instalar no 208, ensaiar lá e uma aprovação real pelo robô (cada uma precisa de ok).

**CRM sem os três pontinhos (30/12/2026, SRV-MED-ROBO, Chrome 1220 x 729 em 100%):** "Abrir Moby", "Enviar orçamento", "Finalizar" e "Pausar" aparecem direto no atendimento. O primeiro ensaio nessa máquina parou por isso, sem gravar. O `comum.ps1` agora aceita os dois formatos: com os três pontinhos usa o menu; sem eles exige um só "Abrir Moby" e um só "Pausar". "Finalizar" nunca é acionado. Testado só em telas de mentira (`pwsh testes/testar-barra.ps1`); falta provar na máquina. `medir-crm.ps1` só lê e mostra as medidas dos botões.

**Ensaio em pedido vazio (30/12/2026):** sem fórmula no pedido, "Encaminhar CRM" fica apagado no MobyPharma. A equipe sai pelo Cancelar (Ricardo, 30/12, 9h20). `liberar.ps1 <pedido> -Ensaio`, chamado pelo `ciclo.ps1` só no ensaio, faz isso quando o robô não gravou nada no pedido, e aceita o CRM que já voltou sozinho para a lista. Pergunta na tela: para. Testado só em telas de mentira (`testes/testar-volta.ps1`).

**30/12/2026, 1º ciclo de verdade no SRV-MED-ROBO** (atendimento 10719110, 909040-0, com o ok do Ricardo): orçamento 246992 gravado e entregue em 86 s; conferência, CPF, Pagamento 1, link e pagamento certos. Na entrada, o robô passou de "Dados corretos? Sim" e parou na janela Retirada; uma pessoa terminou. Causa: lá a data e a hora são `TwwDBDateTimePicker` (há mais dois, invisíveis e vazios), e o robô só aceitava classe com "edit". `CamposRetirada` agora aceita essa classe, só nessa janela, e `EscreveMascara` lê o campo **antes** de sair dele. Casos `aprovapicker` e `aprovapickersolto`; a versão antiga falha neles. Falta provar na tela real.

Se `testar.sh` terminar com `free(): invalid pointer`, o wine está sem pasta de execução: `mkdir -p /run/user/0 && chmod 700 /run/user/0` e criar um WINEPREFIX novo com o wine-mono.
