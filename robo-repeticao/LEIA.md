# Robô que repete fórmulas no MobyPharma

Faz a parte repetitiva: com o pedido já aberto pelo CRM, clica em Nova Fórmula, informa a requisição, passa pelos avisos e para quando o orçamento está gravado. **Não encaminha ao CRM e não envia nada ao cliente.** Não usa IA nem o mouse: aciona os botões pelo nome.

**Situação em 24/12/2026:** gravou de verdade uma repetição igual no servidor 208, no pedido de teste do próprio Ricardo (orçamento 246253, 17 segundos). A mudança da quantidade de cápsulas passou no ensaio real (de 90 para 60, sem gravar); gravar com quantidade nova ainda não foi feito. Não está em uso.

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

## Mudar a quantidade de cápsulas

Preencher a coluna `capsulas` da `fila.csv` (vazia = igual à requisição). O robô só aceita as quantidades de `capsulas_permitidas` no `config.txt`, troca o número na janela Volume-Base e, antes de "Dados corretos?", confere se a fórmula mostra a quantidade nova. Se não mostrar, para. Dose, componente e forma não são alterados pelo robô.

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

- Mudança de cápsulas: se o campo Contém e o preço acompanham a quantidade digitada na janela Volume-Base.
- O fechamento automático da janela Orçamentos no fim, incluído depois da gravação real.
- Título do aviso "inclusão manual", que não apareceu no ensaio (o pedido não tinha receita anexada).
- Gravar com a quantidade de cápsulas alterada (o ensaio parou, como previsto, em "Dados corretos?").
- Regra de item controlado: validar com o farmacêutico.
- Se o contrato com a Fagron permite um robô nas telas.

Testes: `testes/testar.sh` (Linux, com wine e mono). Dados reais de cliente não entram neste repositório.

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

**Ainda não provado:** os quatro passos seguidos por um só comando. No teste, Encaminhar CRM e a abertura da tela de envio foram acionados pelos mesmos comandos, mas à parte, e o `crm.ps1` foi reorganizado depois do último teste dele.

**Falta:** o comando único, a fila, atendimento Novo ou de outro vendedor, queda de login, usuário próprio.
