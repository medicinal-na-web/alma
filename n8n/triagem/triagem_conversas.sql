-- Estrutura de public.triagem_conversas (banco whatsapp_chats, credencial n8n "Postgres N8N Producao").
-- Até 20/12/2026 este CREATE/ALTER rodava a cada 3 minutos dentro do nó "Seleciona novas conversas"
-- do fluxo "ALMA - Triagem das novas conversas (nao envia nada)" (3Kue2ovvmjfFZKdQ). O ALTER pedia
-- trava exclusiva na tabela mesmo sem mudar nada e enfileirava triagem, painel e PCP atrás de
-- qualquer consulta longa (ver ALMA.md, seção 8.3). Foi retirado do nó; fica aqui só como registro.
-- Conferido em 20/12/2026 (information_schema): as 33 colunas abaixo existem.
-- Rodar à mão só se a tabela precisar ser recriada.

CREATE TABLE IF NOT EXISTS public.triagem_conversas (
  conversa_id bigint PRIMARY KEY,
  chave_cliente text,
  fone_cliente text,
  numero_empresa text,
  nome_cliente text,
  inicio_em timestamptz,
  aberta_por text,
  texto_inicial text,
  n_mensagens integer,
  anexo_tipo text,
  evento jsonb,
  situacao text NOT NULL DEFAULT 'pendente',
  destino text,
  regra text,
  detalhe text,
  prescritor_lido text,
  por_receita text,
  por_historico text,
  por_canal text,
  piloto boolean,
  classe_anexo text,
  erro text,
  tentativas integer NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now(),
  classificado_em timestamptz
);

ALTER TABLE public.triagem_conversas
  ADD COLUMN IF NOT EXISTS monica_resposta text,
  ADD COLUMN IF NOT EXISTS monica_acao text,
  ADD COLUMN IF NOT EXISTS monica_nota text,
  ADD COLUMN IF NOT EXISTS monica_em timestamptz,
  ADD COLUMN IF NOT EXISTS avaliada boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS avaliada_em timestamptz,
  ADD COLUMN IF NOT EXISTS correcao text,
  ADD COLUMN IF NOT EXISTS correcao_em timestamptz;
