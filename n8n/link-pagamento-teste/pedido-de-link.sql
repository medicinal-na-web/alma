WITH cfg AS (SELECT CASE WHEN EXISTS (SELECT 1 FROM public.monica_config WHERE chave = 'fc_pausa_ate' AND valor::timestamptz > now()) THEN 'pausa_formula_certa' ELSE coalesce((SELECT valor FROM public.monica_config WHERE chave = 'modo'), 'desligado') END AS modo),
ped AS (SELECT m.execucao_id, m.chave_cliente, m.fone_cliente, m.numero_empresa, m.nome_cliente, m.enviado_em, m.texto, m.bruto
  FROM public.moby_mensagens m, cfg
  WHERE cfg.modo = 'teste' AND m.sentido = 'cliente'
    AND regexp_replace(coalesce(m.fone_cliente, ''), '[^0-9]', '', 'g') ~ '^(55)?449?84014544$'
    AND m.enviado_em > now() - interval '10 minutes' AND m.enviado_em <= now() - interval '20 seconds'
    AND ((m.texto ~* 'link' AND m.texto ~* 'pag') OR m.texto ~* '\mpix\M')
    AND NOT EXISTS (SELECT 1 FROM public.monica_producao y WHERE y.conversa_id = m.execucao_id)
    AND NOT EXISTS (SELECT 1 FROM public.monica_producao x WHERE x.chave_cliente = m.chave_cliente AND x.regra = 'link_pagamento' AND x.situacao <> 'duvida' AND x.inicio_em >= m.enviado_em - interval '10 minutes')
  ORDER BY m.enviado_em DESC LIMIT 1),
ins AS (INSERT INTO public.monica_producao (conversa_id, chave_cliente, fone_cliente, numero_empresa, nome_cliente, inicio_em, texto_inicial, modo, situacao, regra, evento)
  SELECT execucao_id, chave_cliente, fone_cliente, numero_empresa, nome_cliente, enviado_em, left(texto, 1000), 'teste', 'em_andamento', 'link_pagamento', bruto FROM ped
  ON CONFLICT (conversa_id) DO NOTHING RETURNING conversa_id, fone_cliente, numero_empresa)
SELECT * FROM ins
