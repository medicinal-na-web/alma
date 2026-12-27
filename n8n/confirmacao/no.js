
// ----- no do n8n: junta o checkout e o ERP -----
const texto = d => { const [a, m, x] = d.split('-'); return `${x}/${m}/${a}`; };
const erp = Object.fromEntries($('DDD no ERP (so leitura)').all().map(x => [String(x.json.NRPEDIDO), x.json]));
const pagos = Object.fromEntries($('Escolha do checkout').all().map(x => [String(x.json.nrpedido), x.json]));
return $('Confere o numero').first().json.pedidos.map(pedido => {
  const c = pagos[pedido], e = erp[pedido] || {};
  if (!c) return { json: { pedido, ok: false, motivo: 'pedido_nao_encontrado' } };
  const r = agenda({ ...c, ddd: e.DDD, mais_cabello: Number(e.MC) === 1 }, c.fechados || []);
  return { json: { pedido, ...r, ...(r.ok ? { para_o_vendedor: `Retirada: ${texto(r.data)} às ${r.hora}` } : {}) } };
});
