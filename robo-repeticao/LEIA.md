# Robô que repete fórmulas no MobyPharma

Faz a parte repetitiva: com o pedido já aberto pelo CRM, clica em Nova Fórmula, informa a requisição, passa pelos avisos e para quando o orçamento está gravado. **Não encaminha ao CRM e não envia nada ao cliente.** Não usa IA nem o mouse: aciona os botões pelo nome.

**Situação em 24/12/2026:** testado só em telas de mentira com os mesmos títulos e botões. Nunca rodou no MobyPharma de verdade. Não está em uso.

## Onde roda

Dentro do servidor onde o MobyPharma está aberto (área de trabalho remota com a barra do Windows, como no vídeo de 23/12), na mesma sessão. Pelo lado de fora ele só veria uma imagem. Não precisa instalar nada; usa o PowerShell do Windows.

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
3. No MobyPharma, data final do filtro = hoje. No CRM, assumir o atendimento e clicar em Abrir Moby.
4. No PowerShell, na pasta do robô:
   - `.\robo.ps1 inspecionar` só lê as janelas e salva `inspecao.txt` (letras viram "a", números viram "9");
   - `.\robo.ps1` faz o ensaio: vai até "Dados corretos?", responde Não e cancela;
   - `.\robo.ps1 gravar` grava, depois de digitar GRAVAR.
5. Depois de gravar, rodar a consulta 2: componentes iguais e orçamento dentro do pedido.

Se o Windows recusar o script, é o TI quem libera; não contornar.

## Falta confirmar no sistema de verdade

- Se os botões e campos são legíveis pelo Windows (a inspeção responde).
- Título do aviso "inclusão manual" e se a janela Requisição abre sozinha após Nova Fórmula.
- O que aparece ao responder Não em "Dados corretos?" e cancelar.
- Regra de item controlado: validar com o farmacêutico.
- Se o contrato com a Fagron permite um robô nas telas.

Testes: `testes/testar.sh` (Linux, com wine e mono). Dados reais de cliente não entram neste repositório.
