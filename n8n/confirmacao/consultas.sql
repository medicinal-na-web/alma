-- So SELECT. Fluxo do n8n (Pipao) "ALMA - Confirmacao: agenda do pedido pago (so leitura, nao envia)".
-- 1) Postgres Local: o que o cliente escolheu no checkout e os dias fechados. $1 = numero do pedido (10718046).
SELECT p.nrpedido, l.tipo_entrega AS tipo, l.pago_em IS NOT NULL AS pago, e.data_entrega::text AS entrega, e.periodo,
  o.resposta->'retirada'->>'pronta_em' AS retirada, o.resposta->'sedex'->>'postagem_em' AS postagem,
  (now() AT TIME ZONE 'America/Sao_Paulo')::date::text AS hoje,
  COALESCE((SELECT json_agg(d.dia::text) FROM (SELECT dia FROM orc_agenda_dia WHERE dia >= current_date - 10 GROUP BY dia HAVING bool_and(fechado)) d), '[]') AS fechados
FROM (SELECT 1) u LEFT JOIN orc_pedido p ON p.nrpedido = $1
LEFT JOIN LATERAL (SELECT tipo_entrega, pago_em FROM orc_link_app a WHERE a.id_pedido = p.id_pedido AND a.situacao = 'paga' ORDER BY pago_em DESC LIMIT 1) l ON true
LEFT JOIN LATERAL (SELECT data_entrega, periodo FROM orc_entrega_agendada a WHERE a.id_pedido = p.id_pedido AND a.estado = 'ativa' ORDER BY id DESC LIMIT 1) e ON true
LEFT JOIN LATERAL (SELECT resposta FROM orc_agenda_oferta a WHERE a.nrpedido = p.nrpedido AND a.ofertado_em <= l.pago_em ORDER BY id DESC LIMIT 1) o ON true;
-- 2) Firebird: DDD e se e unidade Mais Cabello (so a marca, sem nome).
SELECT FIRST 1 CAST(RIGHT(TRIM(m.NRDDDFAXWEB), 2) AS VARCHAR(2)) AS DDD,
  CASE WHEN m.NOMEWEB CONTAINING 'MAIS CABEL' OR m.NOMEWEB CONTAINING 'MAISCABEL' OR c.NOMECLI CONTAINING 'MAIS CABEL' OR c.NOMECLI CONTAINING 'MAISCABEL' THEN 1 ELSE 0 END AS MC
FROM FC0M000 m LEFT JOIN FC07000 c ON c.CDCLI = m.CDCLIWEB WHERE m.NRPEDIDO = :pedido AND m.CDFILPEDIDO = 31;
