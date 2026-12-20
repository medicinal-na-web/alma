# ALMA - Execucao em producao da triagem (ENVIA ao cliente)

Fluxo n8n `qF7GGfdljqKUj1jp`, criado em 02/12/2026 a pedido do Ricardo. **Envia mensagens a clientes.** Só roda quando o Ricardo clica em "Executar em produção" no painel da triagem e confirma (dois cliques). O painel chama o gatilho webhook `Executar em producao` (`POST /webhook/triagem-producao`, credencial `Autenticacao Integracao Moby`) com `{conversa_id, modo}`.

Passos:

1. `Confere e reserva` (Postgres): a conversa precisa estar classificada, ter resposta da Mônica, ter destino Nicole (ou, em `modo: teste`, ser do telefone final 4544 do Ricardo) e não ter resposta humana da farmácia depois da primeira mensagem. Reserva a conversa em `triagem_execucao`: uma vez só, mas se a tentativa anterior parou **sem enviar nada** (`falhou` com 0 enviadas), pode tentar de novo.
2. `Login (fase 1)`: login do robô no SSO de produção (credencial `Fórmula Certa - Robô Mônica`, ver `docs/api-formula-certa-producao.md`).
3. `Fase 1` ([`fase1-triagem-e-transferencia.js`](fase1-triagem-e-transferencia.js)): acha o atendimento do cliente (situação "Novo" ou o mais recente), confere o número da farmácia, aceita atendimento sem responsável ou com um usuário "Orçamentista NN" (a triagem humana que a rotina substitui; decisão do Ricardo, 02/12), recusa se estiver com um vendedor nominal, envia os blocos da triagem (6 s entre eles) e transfere o atendimento para Nicole Betiati. Em seguida muda o status para **Em Atendimento** (`status 2`, `…f06a`, `manterAtendente: true`); se a mudança falhar, segue e grava o aviso em `detalhe`. Por decisão do Ricardo (02/12), usa por enquanto a credencial com o usuário dele: mensagens e transferências aparecem no Fórmula Certa como feitas por Ricardo Alberton até a troca pelo usuário do robô.
4. Duas pausas (45 s + 50 s, cada uma abaixo de 65 s para o n8n não gravar a execução em disco com o token).
5. `Login (fase 2)` e `Fase 2` ([`fase2-mensagem-como-vendedora.js`](fase2-mensagem-como-vendedora.js)): confere que o atendimento continua com a Nicole (se alguém assumiu, para), envia os blocos `[VENDEDOR]` e, se o atendimento mudou de dono com o envio, devolve para a Nicole.
6. `Grava resultado`: atualiza `triagem_execucao` (situação, etapa, mensagens enviadas, erro). O painel mostra isso em cada conversa.

O fluxo não guarda histórico de execução (o token do robô passa pelos nós). Tabela `public.triagem_execucao`: `conversa_id` (PK), `pedido_em`, `modo`, `situacao` (`em_andamento`, `concluido`, `falhou`), `etapa`, `atendimento_id`, `numero_atendimento`, `enviadas`, `detalhe` (JSON sem dados de cliente), `concluido_em`.
