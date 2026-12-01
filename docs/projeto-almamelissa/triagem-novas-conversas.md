# Triagem das novas conversas e avaliação das respostas da Monica

Registro de 24/11/2026. Objetivo: para cada conversa nova, ver a qual atendente ela seria destinada e como a Monica responderia, para o Ricardo avaliar e escrever correções que viram ajuste do prompt. Nada é enviado a clientes.

## O que roda

- Fluxo n8n `ALMA - Triagem das novas conversas (nao envia nada)` (`3Kue2ovvmjfFZKdQ`), publicado.
- A cada 3 minutos seleciona conversas novas a partir de **24/11/2026 17:07**.
  - Conversa nova: mensagem de cliente sem outra mensagem do mesmo cliente para o mesmo número nas 24 horas anteriores.
  - Espera 5 minutos e junta as mensagens do cliente nesse intervalo, com o primeiro anexo (imagem, áudio ou PDF).
  - Envia o lote ao `BATERIA - Sandbox Monica` com `Sombra: true` e `AvaliaTudo: true`: o Sandbox lê o anexo, aplica a regra de destino e a Monica responde **mesmo fora do piloto**, sem envio (decisão do Ricardo em 24/11: "quero que responda a tudo").
  - Grava destino e resposta em `triagem_conversas` (Postgres `whatsapp_chats`): colunas `monica_resposta`, `monica_acao`, `monica_nota`, `monica_em`.
  - Até 8 conversas novas e 4 reenvios por rodada; reenvia erro até 3 tentativas.
- Custo: cerca de US$ 0,03 por conversa (prompt 1.9, GPT 5.5); estimativa de US$ 3 por dia com cerca de 110 conversas novas.
- Regra de destino: ver `claude/monica-classificacao-de-destino.md`.

## Mudanças no Sandbox (`uMTn0Fw9ZqLY2O4Z`)

- `Atendimento do piloto?` passa ao agente quando `piloto` **ou** `AvaliaTudo` (e não `SoClassifica`). `SoClassifica` continua existindo para quem quiser só a classificação.
- `Resposta Sombra` devolve também os campos da classificação (`atendente_*`, `prescritor_lido`, `piloto`, `classe`).
- `Historico do cliente` troca o caractere inválido do nome do atendente (o ERP traz "JOÃO VALERIO" com o Ã quebrado). Esse caractere fazia a resposta HTTP inteira chegar com a acentuação trocada; a triagem agora marca esse caso como erro e tenta de novo.

## Avaliação e correção

- Colunas `avaliada`, `avaliada_em`, `correcao`, `correcao_em` em `triagem_conversas`.
- Gatilho `Avaliacao` (webhook `triagem-avaliacao`, com autenticação por cabeçalho) → `Grava avaliacao`. O painel chama esse gatilho pelo conector, com `{conversa_id, avaliada, correcao}`.
- Para ler as correções: `SELECT conversa_id, texto_inicial, monica_resposta, correcao FROM triagem_conversas WHERE correcao IS NOT NULL ORDER BY correcao_em`.
- As correções **não entram sozinhas no prompt**. Elas são o material para a próxima revisão da seção 0 (`Instrucoes de conducao`), feita em conjunto e depois testada de novo.

## Painel

- Artefato privado "Triagem das novas conversas": https://claude.ai/artifact/VT5iudKuumMN87insszzcE (slug `e6642180-9c63-4c77-b6da-15241e92e607`).
- Por conversa: o que o cliente mandou; o que a triagem decidiu (com o porquê); como a Monica responderia (e se ela para e espera a consultora, em qual ponto) ao lado do que a farmácia respondeu de verdade; botão "Marcar como avaliada"; caixa "Correção para a Monica".
- Filtros por destino, regra, conferência e avaliação (a avaliar, já avaliadas, com correção).
- A página lê o estado atual ao abrir e no botão "Atualizar agora", pelo conector `N8N WHATSMED` (`execute_workflow` nos gatilhos `Painel` e `Avaliacao`, e `get_workflow_execution`). Traz as 200 conversas mais recentes.

## Limites conhecidos

- A Monica responde só ao primeiro lote da conversa (os 5 primeiros minutos), não aos turnos seguintes.
- Fora do piloto ela ainda se apresenta de formas variadas ("da equipe da consultora Nicole", "da consultora responsável"); a seção 0 só tem exemplo com a Nicole.
- Vídeo e figurinha não são lidos (situação `sem_conteudo`).
- A conferência de destino usa orçamento feito a partir do dia da conversa; o histórico do ERP atualiza de hora em hora.
- Etapa seguinte prevista: a Monica, no atendimento geral, perguntar ao cliente para classificar o que cair na fila geral. Ainda não construída.
