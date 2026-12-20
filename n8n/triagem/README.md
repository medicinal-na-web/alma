# ALMA - Triagem das novas conversas (nao envia nada)

Fluxo n8n `3Kue2ovvmjfFZKdQ`. Não envia nada a clientes.

- [`seleciona-novas-conversas.sql`](seleciona-novas-conversas.sql): consulta do nó `Seleciona novas conversas`, como publicada em 20/12/2026 (versão `e67b619a`).
- [`triagem_conversas.sql`](triagem_conversas.sql): estrutura da tabela `public.triagem_conversas`. Só para recriar a tabela à mão.

## 20/12/2026: CREATE/ALTER retirados do nó

Até 20/12 o nó rodava `CREATE TABLE IF NOT EXISTS` + `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` a cada 3 minutos. O `ALTER` pede trava exclusiva mesmo sem mudar nada, e enfileirava triagem, painel e PCP atrás de qualquer consulta longa (incidente de 28/11; regra de carga 10 em `docs/regras-de-carga.md`).

- Antes: as 33 colunas foram conferidas pelo fluxo `ALMA - Confere estrutura da triagem (so leitura, nao envia nada)` (`uASzRVSpnqoHcTHn`, gatilho manual).
- Mudança: o DDL foi apagado do nó, e o resto da consulta ficou idêntico. Publicado às 19:20 (horário de Brasília).
- Conferência: a execução manual do gatilho `A cada 3 minutos` (1662696) terminou com sucesso em 0,4 s.
- Para voltar: restaurar a versão `01eaea56-201b-4a5b-99b2-d48b994c56cc` no histórico do fluxo.

Decisão do Ricardo (20/12): o robô continua usando o login dele no Fórmula Certa (credencial `Fórmula Certa - Robô Mônica`). Não será criado um usuário próprio para o robô.
