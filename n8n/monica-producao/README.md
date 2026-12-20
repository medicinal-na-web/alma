# ALMA - Monica em producao (ENVIA ao cliente)

Fluxo n8n `a8cSaRYDngfmo9W9`, criado em 03/12/2026 com a regra definida pelo Ricardo. Roda a cada minuto e só age quando o interruptor `public.monica_config` (`chave = 'modo'`) está em `teste` (só o telefone final 4544) ou `producao` (todos os clientes, todos os números). Começa `desligado`. O interruptor fica no painel da triagem (bloco "Mônica em produção"), pelo fluxo `ALMA - Painel da Monica em producao` (`9hywilEDbycyMWLN`, gatilho `Dados` e webhook `Controle`).

Regra (Ricardo, 03/12):

1. Conversa **nova**: mensagem de cliente sem nenhuma mensagem (cliente ou farmácia) daquele cliente para aquele número nas 24 h anteriores. A Mônica age entre 2 e 10 minutos depois da primeira mensagem ([`conversas-novas.sql`](conversas-novas.sql); cliente com qualquer mensagem nos 30 dias anteriores é ignorado (`conversa_nos_ultimos_30_dias`, ajuste de 03/12 após a primeira leva pegar pós-venda); até 4 por minuto; cada conversa é reservada em `public.monica_producao` e nunca é processada duas vezes).
2. [`1-acha-atendimento-e-marca-triagem.js`](1-acha-atendimento-e-marca-triagem.js): acha o atendimento do cliente com status **Novo** no Fórmula Certa (sem responsável ou com um "Orçamentista") e muda o status para **Triagem** (`8`, `6b11641e…7258`).
3. A Mônica (Sandbox, em sombra) lê o texto e o anexo e define o vendedor: prescritor ou canal das planilhas; o último vendedor só quando o cliente quer repetir fórmula.
4. [`2-envia-triagem-e-encaminha.js`](2-envia-triagem-e-encaminha.js): envia os blocos da triagem (Mônica se apresentando). Com vendedor identificado: transfere para ele e mantém **Triagem**. Sem vendedor: muda para **Canal Aberto** (`8`, `6b116b27…7a56`) e espera um vendedor assumir.
5. Duas pausas (45 s + 50 s). [`3-mensagem-como-vendedor.js`](3-mensagem-como-vendedor.js): se o atendimento continua com o vendedor, envia o bloco `[VENDEDOR]` e muda para **Em Atendimento** (`2`, `…f06a`).
6. `Grava resultado`: `public.monica_producao` (`situacao`: `concluido`, `duvida` = parou antes de enviar, `parou` = parou depois de enviar algo, `ignorada`; `motivo`, `etapa`, `regra`, `destino`, `vendedor`, `numero_atendimento`, `enviadas`, `monica_resposta`, `detalhe` = avisos).

Na dúvida o fluxo não envia e relata no painel: atendimento não está Novo, já está com um vendedor, mais de um atendimento novo, Mônica sem resposta ou sem classificação, vendedor da planilha não achado no Fórmula Certa.

Outras mudanças de 03/12 para caber nos 2 minutos: o coletor de mensagens passou a rodar a cada 1 minuto; a triagem em sombra pula as conversas já atendidas por esta rotina (não chama a Mônica duas vezes).

Sem histórico de execução (o token passa pelos nós). Mensagens e transferências aparecem no Fórmula Certa como feitas pelo usuário da credencial `Fórmula Certa - Robô Mônica` (hoje, o Ricardo).
