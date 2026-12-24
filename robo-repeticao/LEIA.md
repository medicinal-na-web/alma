# Robô que repete fórmulas no MobyPharma

Faz a parte repetitiva: com o pedido já aberto pelo CRM, clica em Nova Fórmula, informa a requisição, passa pelos avisos e para quando o orçamento está gravado. **Não encaminha ao CRM e não envia nada ao cliente.** Não usa IA nem o mouse: aciona os botões pelo nome.

**Situação em 24/12/2026:** o ensaio completo passou no MobyPharma de verdade (servidor 208, pedido de teste do próprio Ricardo): de Nova Fórmula a "Dados corretos?" em 13 segundos, sem gravar. As telas depois da gravação só foram testadas em telas de mentira. Não está em uso.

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

- As telas depois de "Dados corretos?" = Sim (Embalagem até Retirada).
- Título do aviso "inclusão manual", que não apareceu no ensaio (o pedido não tinha receita anexada).
- A resposta automática a "Dados não gravados. Confirma cancelamento?", incluída depois do ensaio e testada só em tela de mentira.
- Regra de item controlado: validar com o farmacêutico.
- Se o contrato com a Fagron permite um robô nas telas.

Testes: `testes/testar.sh` (Linux, com wine e mono). Dados reais de cliente não entram neste repositório.
