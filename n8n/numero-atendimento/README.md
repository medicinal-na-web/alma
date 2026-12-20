# ALMA - Numero do atendimento de cada conversa (so leitura, nao envia nada)

Fluxo n8n `1UG2pRP2ytoqiY9X`, publicado em 02/12/2026, a cada 5 minutos (e gatilho manual). Só lê a API do Fórmula Certa.

1. `Conversas sem numero`: conversas da triagem dos últimos 3 dias ainda sem número (até 200 por rodada; as não achadas são tentadas de novo depois de 20 minutos).
2. `Login (somente leitura)`: credencial `Fórmula Certa - Robô Mônica`.
3. [`acha-atendimento.js`](acha-atendimento.js): lê até 800 atendimentos atualizados nos últimos 4 dias (`atendimentoSearch/listar`) e, para cada conversa, escolhe o atendimento do mesmo telefone (DDD + 8 últimos dígitos) criado mais perto de antes do início da conversa (tolerância de 15 min).
4. `Grava numero do atendimento`: tabela `public.triagem_atendimento` (`conversa_id`, `achado`, `atendimento_id`, `numero_atendimento`, `atendente_atual`, `status`, `candidatos`, `consultado_em`).

O painel lê `numero_atendimento` e `atendente_atual` pelo nó `Dados do painel` e agrupa as conversas do mesmo atendimento. Primeira rodada: 129 de 200 conversas com número. Sem histórico de execução (o token passa pelos nós).
