-- MONA 0, regra geral (Ricardo 31/12 9h15 "sim, ja coloque como regra"): na reabertura depois de periodo fechado,
-- quem escreveu com a loja fechada e ficou com as 24 h vencidas (sem resposta da equipe) recebe tp_retomada_atendimento_2.
-- Fechado = domingo, feriado, sabado fora de 8h-12h, dia util fora de 8h ate o fim do horario da Monica (20h; dias especiais abaixo).
-- So olha os ultimos 5 dias. Datas de agora/feriados/especiais: atualizar FER e ESP quando o Ricardo mandar o calendario de 2027.
WITH agora AS (SELECT now() AS t),
fer AS (SELECT unnest(ARRAY['2026-12-25','2026-12-26','2027-01-01','2027-01-02']::date[]) AS d),
esp AS (SELECT * FROM (VALUES ('2026-12-24'::date, 18), ('2026-12-31'::date, 17)) v(d, fecha)),
m AS (SELECT m.chave_cliente, m.numero_empresa, m.fone_cliente, m.enviado_em, m.texto, m.bruto, (m.enviado_em AT TIME ZONE 'America/Sao_Paulo') AS loc
  FROM public.moby_mensagens m, agora WHERE m.sentido = 'cliente' AND m.enviado_em >= agora.t - interval '5 days' AND m.enviado_em < agora.t
  AND right(m.numero_empresa, 4) IN ('8871', '4547', '2303', '4552', '4719')),
mf AS (SELECT m.*, CASE WHEN extract(dow FROM loc) = 0 OR loc::date IN (SELECT d FROM fer) THEN true
  WHEN extract(dow FROM loc) = 6 THEN NOT (loc::time >= time '08:00' AND loc::time < time '12:00')
  ELSE NOT (loc::time >= time '08:00' AND loc::time < make_time(coalesce((SELECT fecha FROM esp WHERE esp.d = loc::date), 20), 0, 0)) END AS fechado FROM m),
ultima AS (SELECT DISTINCT ON (chave_cliente) chave_cliente, numero_empresa, fone_cliente, enviado_em AS ult, fechado FROM mf ORDER BY chave_cliente, enviado_em DESC),
c AS (SELECT u.chave_cliente, u.numero_empresa, u.fone_cliente AS fone, u.ult,
  (SELECT string_agg(nullif(btrim(x.texto), ''), ' ' ORDER BY x.enviado_em) FROM mf x WHERE x.chave_cliente = u.chave_cliente AND x.fechado AND x.enviado_em > u.ult - interval '3 days') AS txt,
  (SELECT bool_or(jsonb_typeof(x.bruto->'Anexos') = 'array' AND jsonb_array_length(x.bruto->'Anexos') > 0) FROM mf x WHERE x.chave_cliente = u.chave_cliente AND x.fechado AND x.enviado_em > u.ult - interval '3 days') AS tem_anexo
  FROM ultima u, agora WHERE u.fechado AND u.ult < agora.t - interval '23 hours 30 minutes'
  AND NOT EXISTS (SELECT 1 FROM public.moby_mensagens a WHERE a.chave_cliente = u.chave_cliente AND a.sentido = 'atendente' AND a.enviado_em > u.ult AND a.enviado_em < agora.t
    AND coalesce(btrim(a.texto), '') <> '' AND a.texto NOT ILIKE '%feriado%de fim de ano%' AND a.texto NOT ILIKE 'Oi! Recebemos sua mensagem%')),
-- fila da retomada normal (janela aberta) tem de estar vazia antes de mandar modelos
fila AS (SELECT count(*) AS n FROM public.monica_producao p, agora WHERE p.situacao = 'aguardando_cliente' AND p.etapa = 'fora_do_horario'
  AND EXISTS (SELECT 1 FROM public.moby_mensagens j WHERE j.chave_cliente = p.chave_cliente AND j.numero_empresa = p.numero_empresa AND j.sentido = 'cliente' AND j.enviado_em > agora.t - interval '23 hours 30 minutes')),
l AS (SELECT c.*, lower(regexp_replace(coalesce(c.txt,''), '[^[:alpha:][:space:]?]', '', 'g')) AS t FROM c),
k AS (SELECT l.*, btrim(regexp_replace(t, '\m(oi+|ola|olá|bom|boa|dia|tarde|noite|tudo|bem|td|bm|obrigad[oa]|obg|ok|tchau|blz|beleza|e|a|o|vocês?|vcs?|pessoal|gente|por favor|pf|sim|não|nao)\M', '', 'g')) AS resto FROM l),
g AS (SELECT k.*, CASE WHEN coalesce(btrim(txt),'') = '' AND tem_anexo THEN 'so_arquivo' WHEN coalesce(btrim(txt),'') = '' THEN 'sem_texto' WHEN length(regexp_replace(resto, '[^[:alpha:]]', '', 'g')) < 4 THEN 'so_saudacao' WHEN t ~ 'mais informa' AND length(t) < 60 THEN 'sem_intencao_anuncio' ELSE 'pedido_claro' END AS grupo FROM k)
SELECT g.numero_empresa AS de, g.fone, g.chave_cliente AS chave, g.ult, (SELECT n FROM fila) AS fila_recesso, g.grupo,
  (SELECT p.numero_atendimento FROM public.monica_producao p WHERE p.chave_cliente = g.chave_cliente AND p.numero_empresa = g.numero_empresa AND p.numero_atendimento IS NOT NULL ORDER BY p.inicio_em DESC LIMIT 1) AS atendimento
FROM g
UNION ALL
SELECT NULL, NULL, NULL, NULL, (SELECT n FROM fila), NULL, NULL
ORDER BY 4 NULLS LAST
LIMIT 400
