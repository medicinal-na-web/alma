WITH cfg AS (SELECT CASE WHEN EXISTS (SELECT 1 FROM public.monica_config WHERE chave = 'fc_pausa_ate' AND valor::timestamptz > now()) THEN 'pausa_formula_certa' ELSE coalesce((SELECT valor FROM public.monica_config WHERE chave = 'modo'), 'desligado') END AS modo),
prim AS (SELECT DISTINCT ON (m.chave_cliente, m.numero_empresa) m.execucao_id, m.chave_cliente, m.fone_cliente, m.numero_empresa, m.nome_cliente, m.enviado_em, m.bruto
  FROM public.moby_mensagens m, cfg
  WHERE cfg.modo IN ('teste', 'producao') AND m.sentido = 'cliente'
    AND m.enviado_em > now() - interval '10 minutes' AND m.enviado_em <= now() - interval '2 minutes'
    AND (cfg.modo = 'producao' OR regexp_replace(coalesce(m.fone_cliente, ''), '[^0-9]', '', 'g') ~ '^(55)?449?84014544$')
    AND NOT EXISTS (SELECT 1 FROM public.moby_mensagens p WHERE p.chave_cliente = m.chave_cliente AND p.numero_empresa = m.numero_empresa AND p.enviado_em < m.enviado_em AND p.enviado_em >= m.enviado_em - CASE WHEN cfg.modo = 'teste' THEN interval '60 minutes' ELSE interval '24 hours' END)
    AND NOT EXISTS (SELECT 1 FROM public.monica_producao x WHERE x.chave_cliente = m.chave_cliente AND x.numero_empresa = m.numero_empresa AND x.inicio_em >= m.enviado_em - CASE WHEN cfg.modo = 'teste' THEN interval '60 minutes' ELSE interval '24 hours' END)
  ORDER BY m.chave_cliente, m.numero_empresa, m.enviado_em, m.execucao_id),
novas AS (SELECT * FROM prim ORDER BY enviado_em LIMIT 2),
det AS (SELECT n.*,
  (SELECT string_agg(nullif(btrim(x.texto), ''), chr(10) ORDER BY x.enviado_em, x.execucao_id) FROM public.moby_mensagens x WHERE x.chave_cliente = n.chave_cliente AND x.numero_empresa = n.numero_empresa AND x.sentido = 'cliente' AND x.enviado_em >= n.enviado_em) AS texto_lote,
  (SELECT jsonb_path_query_first(jsonb_agg(x.bruto->'Anexos' ORDER BY x.enviado_em, x.execucao_id), '$[*][*] ? (@.Tipo == "Imagem" || @.Tipo == "Audio" || @.Tipo == "Arquivo")') FROM public.moby_mensagens x WHERE x.chave_cliente = n.chave_cliente AND x.numero_empresa = n.numero_empresa AND x.sentido = 'cliente' AND x.enviado_em >= n.enviado_em AND jsonb_typeof(x.bruto->'Anexos') = 'array') AS anexo,
  EXISTS (SELECT 1 FROM public.moby_mensagens a WHERE a.chave_cliente = n.chave_cliente AND a.numero_empresa = n.numero_empresa AND a.sentido = 'atendente' AND a.enviado_em >= n.enviado_em AND coalesce(btrim(a.texto), '') <> '') AS farm,
  EXISTS (SELECT 1 FROM public.moby_mensagens h WHERE h.chave_cliente = n.chave_cliente AND h.numero_empresa = n.numero_empresa AND h.enviado_em < n.enviado_em AND h.enviado_em >= n.enviado_em - interval '30 days') AS hist
  FROM novas n),
ins AS (INSERT INTO public.monica_producao (conversa_id, chave_cliente, fone_cliente, numero_empresa, nome_cliente, inicio_em, texto_inicial, anexo_tipo, modo, situacao, motivo, evento)
  SELECT d.execucao_id, d.chave_cliente, d.fone_cliente, d.numero_empresa, d.nome_cliente, d.enviado_em, left(d.texto_lote, 1000), d.anexo->>'Tipo', (SELECT modo FROM cfg),
    CASE WHEN d.farm THEN 'ignorada' WHEN d.hist AND (SELECT modo FROM cfg) = 'producao' THEN 'ignorada' WHEN coalesce(d.texto_lote, '') = '' AND d.anexo IS NULL THEN 'ignorada' ELSE 'em_andamento' END,
    CASE WHEN d.farm THEN 'farmacia_ja_respondeu' WHEN d.hist AND (SELECT modo FROM cfg) = 'producao' THEN 'conversa_nos_ultimos_30_dias' WHEN coalesce(d.texto_lote, '') = '' AND d.anexo IS NULL THEN 'sem_texto_nem_anexo' END,
    (d.bruto - 'Anexos') || jsonb_build_object('Texto', coalesce(d.texto_lote, ''), 'Sombra', true, 'AvaliaTudo', true) || CASE WHEN d.anexo IS NOT NULL THEN jsonb_build_object('Anexos', jsonb_build_array(d.anexo)) ELSE jsonb_build_object('Anexos', '[]'::jsonb) END
  FROM det d ON CONFLICT (conversa_id) DO NOTHING RETURNING conversa_id, fone_cliente, numero_empresa, situacao, evento)
SELECT conversa_id, fone_cliente, numero_empresa, evento FROM ins WHERE situacao = 'em_andamento'
