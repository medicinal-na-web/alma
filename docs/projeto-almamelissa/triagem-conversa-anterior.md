# Triagem: conversa anterior entregue à Monica e ao painel

Registro de 26/11/2026. Complementa `claude/triagem-novas-conversas.md`.

## Problema apontado pelo Ricardo

"Muitas conversas aparecem no artefato mas dá pra perceber que são fragmentos de uma conversa já iniciada em momento anterior... é preciso pegar o histórico dessa conversa para ver como a IA Monica responderia."

Causa: "conversa nova" é o cliente que não escrevia havia 24 horas para aquele número, e a Monica recebia só o lote dos 5 primeiros minutos. Retomada depois de 24 horas, ou resposta a contato da farmácia, chegava a ela sem contexto.

Medida no painel de 26/11 (200 conversas mais recentes): 61 (30%) tinham mensagens nos 7 dias anteriores; 36 abertas pela farmácia e 25 retomadas pelo cliente.

## O que mudou (aprovado pelo Ricardo em 26/11)

### Triagem `3Kue2ovvmjfFZKdQ` (versão publicada `a3a07429-216b-46d1-a4c4-65f292e21082`)

- `Seleciona novas conversas`: o evento enviado ao Sandbox ganha o campo `HistoricoConversa`, lista de `{quem, quando, texto}`:
  - mesmo cliente e mesmo número da farmácia, dos dois lados (`quem`: `cliente` ou `farmacia`);
  - mensagens anteriores ao início da conversa, últimos 7 dias, as 30 mais recentes, em ordem cronológica;
  - fora a pesquisa de satisfação (mensagem da farmácia com `produto = phusion` ou texto "Chegou a hora de pedir sua contribuição");
  - texto cortado em 400 caracteres; anexo antigo entra só como `[Imagem]`, `[Arquivo]` ou `[Audio]` antes da legenda.
  - Sem mensagens anteriores, o campo não é enviado.
- `Dados do painel`: cada conversa traz `hist` (a mesma lista, calculada na hora) e `monica_viu_hist` (verdadeiro quando o evento gravado tem `HistoricoConversa`).
- `Grava avaliacao`: "Pedir nova resposta" regrava o evento com a conversa anterior. É o caminho para refazer as conversas triadas antes desta mudança.
- A regra de "conversa nova" (24 horas) e a regra de destino não mudaram.

### Sandbox `uMTn0Fw9ZqLY2O4Z` (versão publicada `12fb0770-6fb2-459e-bd09-71768b0c7a24`)

- Novo nó `Conversa anterior`, entre `Define atendente` e `Atendimento do piloto?`. Se o evento traz `HistoricoConversa`, acrescenta à mensagem do agente o bloco `[CONVERSA ANTERIOR] ... [FIM DA CONVERSA ANTERIOR]` (até 7.000 caracteres, descartando as mais antigas), com a orientação de usar o trecho só para dar continuidade: não tratar como primeiro contato, não pedir de novo o que o cliente já enviou, não repetir o que a farmácia já informou.
- Sem o campo, nada muda (baterias e outros chamadores seguem iguais).
- `Define atendente` não foi tocado: a classificação de destino não lê o histórico.

### Painel (artefato "Triagem das novas conversas")

- Cartão: quadro "Conversa anterior" acima da "Mensagem atual", com hora e lado de cada mensagem; etiqueta "continuação".
- Aviso "A Monica respondeu sem ver estas mensagens" nas conversas triadas antes da mudança.
- Filtro "Tipo de conversa" e contagem "continuação de conversa anterior" no placar.
- Conversa classificada sem texto da Monica passa a aparecer como "decidiu aguardar" (antes ficava como "resposta ainda está sendo gerada").

## Teste

- Painel: execução manual 952166, 61 conversas com `hist`.
- Seleção: execução manual 952184 (conversa sem histórico, sem o campo) e 952271 (uma conversa nova com 2 mensagens anteriores e uma refeita com 9).
- Conversa 946901 refeita com histórico (orçamento enviado, desconto, lembrete de aprovação): a Monica passou a `aguardar`, sem texto ao cliente. Para o Ricardo avaliar.

## Limites e pontos em aberto

- O histórico só existe desde o início do coletor (21/11/2026).
- A memória do Sandbox (`n8n_bateria_chat_histories`) continua guardando as respostas não enviadas da própria Monica para o mesmo cliente; elas podem conviver com o histórico real. Limpar essa memória a cada conversa nova da triagem ainda não foi decidido.
- A regra de destino segue sem ler o histórico (por exemplo, o vendedor que já se apresentou na conversa anterior).
- A Monica segue respondendo só ao primeiro lote da conversa.
- O painel ficou maior (cerca de 300 mil caracteres para 200 conversas).
