# Monica, prompt 1.9.6: blocos de mensagem, saudação e variação das palavras

Registro de 25/11/2026. Complementa `claude/monica-prompt-1-9-2-fases-triagem-vendedor.md`, `claude/monica-passagem-duas-mensagens-90s.md` e `claude/monica-classificacao-de-destino-ordem-nova.md`.

## Regras dadas pelo Ricardo (conversa da cliente Roberta, 25/11 07:30)

- "a monica ja sugere que cliente quer um orcamento sem que ele tenha solicitado... precisa cumprimenta-lo, dizer que ja identificou o anexo enviado e que se trata de uma receita ou uma formula... e questionar se deseja receber um orcamento daquela formulacao... deva interagir mais antes de ja dizer que ira encaminhar."
- "nao pode parecer um robo ou agente... precisa humanizar... dizer bom dia primeiro... depois em outro bloco de mensagem enviar os questionamentos ou direcionamentos."
- "precisa mudar a saudacao... bom dia... excelente dia... comeco desejando um excelente dia para voce..."
- "a mensagem de encaminhamento tbem deve ser dezenas de variacoes com o mesmo contexto."

## Como ficou

**No prompt** (nó `Instrucoes de conducao` do `BATERIA - Sandbox Monica`, seção 0 com 22.969 caracteres; cópia local `secao0_v196.txt`):
- Etapa A0 nova: chegou receita ou fórmula e o cliente não disse o que quer → saudação num bloco; no bloco seguinte, a Monica se apresenta, diz que recebeu e que é uma receita (ou fórmula) e pergunta se ele deseja o orçamento. Sem encaminhar e sem citar vendedor.
- A passagem para o vendedor só acontece depois que o cliente pediu ou confirmou o orçamento.
- Seção 0.8 nova: resposta em blocos separados por linha em branco (cada bloco é uma mensagem); saudação sozinha no primeiro bloco da primeira resposta; variar sempre as palavras; o bloco do vendedor começa com o marcador `[[VENDEDOR]]`; conversar antes de encaminhar; no máximo três blocos (quatro na passagem).
- O que o sistema informou em mensagens anteriores (fase e vendedor) continua valendo nos turnos seguintes.

**No fluxo** (nó `Define atendente`, cópia `define_atendente_v197.js`):
- Sorteia a cada conversa uma entre 12 saudações, conforme o período do dia (pela hora da mensagem), com o primeiro nome do cliente quando o nome do WhatsApp é utilizável (ignora emoji, apelidos, siglas e nomes em minúsculas sem sobrenome). Passa ao agente na linha `[SAUDACAO]`.
- Sorteia uma entre 12 formas de dizer o encaminhamento e passa na linha `[JEITO DE ENCAMINHAR]`.
- O vendedor é chamado pelo nome exato da planilha ("Maria Carolina", não "Maria").
- Motivo do sorteio: pedido só no prompt, o modelo repetiu "Bom dia! Tudo bem?" em 13 de 14 respostas.

**Na resposta do Sandbox** (nó `Resposta Sombra`): campo `mensagens`, uma por bloco, com `ordem`, `quem` (triagem ou vendedor), `texto` e `atraso_segundos` (0 na primeira, 6 entre blocos comuns, 90 antes do bloco do vendedor). Substitui `mensagem_triagem`, `mensagem_vendedor` e `atraso_vendedor_segundos`.

**Na triagem** (`3Kue2ovvmjfFZKdQ`): `Monta resultado` grava os blocos em `monica_resposta`, separados por linha em branco, com o bloco do vendedor iniciado por `[VENDEDOR]`. O painel mostra cada bloco como uma mensagem.

## Teste (25/11, 07:57, 14 conversas reais, antes do sorteio)

- Roberta ("Bom dia" + receita): "Bom dia! Tudo bem?" / "Aqui é a Monica, responsável pela triagem do seu atendimento na Medicinal. Recebi sua receita. Você deseja receber o orçamento dessa formulação?"
- Receita com pedido explícito e prescritor da planilha: saudação / bloco da Monica com o motivo / bloco do vendedor com atraso de 90 s.
- Problemas vistos e corrigidos em seguida: saudação sempre igual e sem o nome do cliente; "Maria" no lugar de "Maria Carolina".

## A decidir ou afinar

- Intervalo entre blocos comuns: usei 6 segundos por conta própria; o Ricardo só definiu os 90 segundos antes do vendedor.
- O envio real em blocos, com os intervalos, ainda não existe (nada é enviado a clientes).
- Nomes de WhatsApp em minúsculas e sem sobrenome ("rita") ficam sem nome na saudação, por cautela.
