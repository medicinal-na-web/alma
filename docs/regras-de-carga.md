# Regras de carga: não sobrecarregar os servidores

Proposta de 06/12/2026, depois da lentidão da tela de atendimento do Fórmula Certa em 03/12 (ver `ALMA.md`, seção 8.3). Vale para todo fluxo `ALMA -` e `RECOMPRA -`. **Aprovada pelo Ricardo em 06/12.** Itens 3, 5 e 6 implementados no mesmo dia na `ALMA - Monica em producao` (`a8cSaRYDngfmo9W9`). O que ainda está marcado "a implementar" não existe nos fluxos.

## Servidores que os fluxos tocam

| Servidor | Quem usa | Quem mais depende dele |
|---|---|---|
| API do Fórmula Certa (`api-prod-01.pharmaphusion.com.br`) | Mônica em produção, botão de execução, número do atendimento | **Tela de atendimento de todos os vendedores** |
| Firebird (ERP local) | Dados de destino (hora em hora) | Balcão, orçamentos, PCP |
| Postgres do n8n (`whatsapp_chats`) | coletor, triagem, painel, Mônica | o próprio n8n (filas, execuções) |
| Sandbox Mônica (LLM) | triagem em sombra, Mônica em produção | custo por chamada |

## Regras para a API do Fórmula Certa

1. **Nunca listar "tudo".** `atendimentoSearch/listar` só com status **Novo**, período de **1 dia**, no máximo **2 páginas** de 50. Sempre que possível, filtrar por `numeroAtendimento` (busca de 1 registro).
2. **Só chamar quando houver trabalho.** Nenhum agendamento consulta o Fórmula Certa "para ver se mudou". A Mônica só chama a API quando há conversa nova no Postgres.
3. **Teto de volume.** No máximo **2 conversas novas por minuto** (cerca de 20 chamadas por minuto contando as execuções sobrepostas), **1 s entre chamadas** e no máximo 30 chamadas por nó em cada execução (`teto_de_chamadas`). Conversa nova que passar de 10 minutos sem vaga fica para os vendedores.
4. **Espera de 40 s e nenhuma repetição automática.** Se a API não responder, o fluxo para aquele caso e relata no painel. Não tenta de novo na hora.
5. **Disjuntor**: um timeout ou erro 5xx grava `fc_pausa_ate = agora + 15 min` em `monica_config`. Todos os fluxos que chamam o Fórmula Certa respeitam essa pausa, e o painel mostra "Fórmula Certa em pausa até HH:MM".
6. **Registro de cada chamada**: tabela `fc_chamadas` (hora, fluxo, etapa, endpoint, duração em ms, código HTTP, erro), sem token e sem dado de cliente. O painel mostra o resumo da última hora. Serve para provar se a lentidão é nossa ou não.
7. **Leituras de conveniência são raras.** O número do atendimento, usado para agrupar o painel, roda no máximo a cada 15 min, em horário comercial, e só com as buscas da regra 1.
8. **Login só quando for usar**, uma vez por execução. Nunca a cada minuto sem trabalho.

## Regras para Firebird e Postgres

9. **Firebird:** só SELECT, sempre com índice, só em fluxo agendado. Nunca cancelar execução que toca o Firebird (envenena o pool).
10. **Postgres:** nenhuma consulta longa em `triagem_conversas` ou `moby_mensagens` sem índice. Tirar o `CREATE/ALTER TABLE` do nó da triagem *(a implementar)*. Diagnóstico de travas: `My2BQT0WIjyVzwy8`.

## Antes de publicar ou religar

11. Fluxo novo ou alterado que chame o Fórmula Certa é conferido contra estas regras antes de publicar.
12. Religar em horário combinado, começando pelo modo teste e com alguém olhando a tela de atendimento.
