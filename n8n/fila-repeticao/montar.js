// Monta uma consulta so, com uma parte por linha NOVA da fila. So entram numeros conferidos aqui, nunca texto livre.
// O celular do atendimento fica nos campos de fax do pedido (visto em 25/12). O enviar.ps1 ainda compara com o da tela.
const linhas = $input.all().map(i => i.json);
const limpo = v => String(v ?? '').trim();
const boas = linhas.filter(l => /^\d{6,10}$/.test(limpo(l.pedido)) && /^\d{1,9}$/.test(limpo(l.requisicao)) && /^\d$/.test(limpo(l.serie)));
const controlado = "(TRIM(COALESCE(p.PORTA, '')) <> '' OR p.INDSNGPC = 'S' OR TRIM(COALESCE(q.PORTA, '')) <> '' OR q.INDSNGPC = 'S' OR TRIM(COALESCE(i.PORTA, '')) <> '' OR COALESCE(i.QTREALPSICO, 0) > 0)";
const itens = "FC12110 i LEFT JOIN FC03000 p ON p.CDPRO = i.CDPRO LEFT JOIN FC03000 q ON q.CDPRO = i.CDPRIN WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER";
const comp = "FROM FC12110 i WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER AND i.TPCMP = 'C'";
const parte = l => {
  const ped = `FROM FC0M000 m WHERE m.NRPEDIDO = ${limpo(l.pedido)} AND m.CDFILPEDIDO = 31`;
  return `SELECT ${Number(l.id)} AS ID, r.CDCLI AS CLIENTE, (SELECT FIRST 1 m.CDCLIWEB ${ped}) AS CLIENTE_PEDIDO, (SELECT FIRST 1 CAST(TRIM(COALESCE(m.NRDDDFAXWEB, '')) || TRIM(COALESCE(m.NRFAXWEB, '')) AS VARCHAR(20)) ${ped}) AS TELEFONE, (SELECT COUNT(*) FROM ${itens} AND ${controlado}) AS CONTROLADOS, (SELECT COUNT(*) FROM ${itens} AND p.CDPRO IS NULL AND q.CDPRO IS NULL) AS SEM_CADASTRO, CASE WHEN r.INDQSP = 'N' AND NOT EXISTS (SELECT 1 ${comp} AND i.INDQSP = 'S') THEN 'N' WHEN r.INDQSP = 'S' AND (SELECT COUNT(*) ${comp} AND i.INDQSP = 'S') = 1 AND (SELECT FIRST 1 i.INDQSP ${comp} ORDER BY i.ITEMID DESC) = 'S' THEN 'S' ELSE '?' END AS QSP, r.UNIVOL, r.VOLUME, r.QTCONT, r.QTFOR, r.PRCOBR, r.VRDSC FROM FC12100 r WHERE r.CDFIL = 1 AND r.NRRQU = ${limpo(l.requisicao)} AND r.SERIER = '${limpo(l.serie)}'`;
};
const vazia = 'SELECT 0 AS ID FROM RDB$DATABASE WHERE 1 = 0';
return [{ json: { sql: boas.length ? boas.map(parte).join(' UNION ALL ') : vazia } }];
