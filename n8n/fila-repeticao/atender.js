// Atende o robo do servidor 208. pegar = entrega o pedido mais antigo que esta PRONTO; resultado = anota como terminou.
const b = $('Robo chama').first().json.body || {};
const linhas = $input.all().map(i => i.json).filter(l => l.id);
const t = v => String(v ?? '').trim();
const nada = motivo => [{ json: { atualizar: false, resposta: { tem: false, motivo } } }];
if (b.acao === 'pegar') {
  // PEGO sem resultado = o robo parou no meio. Ninguem pega mais nada ate uma pessoa conferir.
  const preso = linhas.find(l => l.status === 'PEGO');
  if (preso) return nada('O pedido ' + t(preso.pedido) + ' foi pego e nao terminou. Confira antes de continuar.');
  const conferindo = new Set(linhas.filter(l => l.status === 'NOVO').map(l => t(l.pedido)));
  const prontas = linhas.filter(l => l.status === 'PRONTO' && !conferindo.has(t(l.pedido))).sort((x, y) => x.id - y.id);
  if (!prontas.length) return nada('Fila vazia.');
  const doPedido = prontas.filter(l => t(l.pedido) === t(prontas[0].pedido));
  const resposta = { tem: true, pedido: t(doPedido[0].pedido), modo: t(doPedido[0].modo), telefone: t(doPedido[0].telefone),
    formulas: doPedido.map(l => t(l.modo) === 'aprovar' ? { orcamento: t(l.orcamento), cliente: t(l.cliente), preco: t(l.preco), retirada: t(l.retirada) } : ({ requisicao: t(l.requisicao), serie: t(l.serie), cliente: t(l.cliente), capsulas: t(l.capsulas), potes: t(l.potes), original: t(l.original), desconto: t(l.desconto), precoantes: t(l.precoantes), precopago: t(l.precopago), qsp: t(l.qsp) })) };
  if (doPedido.some(l => t(l.modo) !== resposta.modo)) return nada('O pedido ' + resposta.pedido + ' tem modos diferentes. Confira.');
  return doPedido.map(l => ({ json: { atualizar: true, id: l.id, status: 'PEGO', motivo: '', orcamento: t(l.orcamento), preco: t(l.preco), telefone: t(l.telefone), resposta } }));
}
if (b.acao === 'resultado' && ['FEITO', 'PAROU'].includes(b.resultado)) {
  const minhas = linhas.filter(l => l.status === 'PEGO' && t(l.pedido) === t(b.pedido));
  if (!minhas.length) return [{ json: { atualizar: false, resposta: { ok: false, motivo: 'Esse pedido nao esta com o robo.' } } }];
  const k = o => [t(o.requisicao), t(o.serie), t(o.capsulas), t(o.potes)].join('-'); // a mesma formula pode vir em quantidades diferentes
  const orc = {}; for (const o of (Array.isArray(b.orcamentos) ? b.orcamentos : [])) orc[k(o)] = t(o.orcamento).replace(/\D/g, '');
  const pre = {}; for (const o of (Array.isArray(b.orcamentos) ? b.orcamentos : [])) if (/^\d{1,6}\.\d\d$/.test(t(o.preco))) pre[k(o)] = t(o.preco); // preco final lido na tela
  // O telefone sai da tabela quando o pedido termina.
  return minhas.map(l => ({ json: { atualizar: true, id: l.id, status: b.resultado, motivo: t(b.detalhe).slice(0, 300), orcamento: orc[k(l)] || t(l.orcamento), preco: pre[k(l)] || t(l.preco), telefone: '', resposta: { ok: true } } }));
}
return [{ json: { atualizar: false, resposta: { ok: false, motivo: 'Pedido do robo que eu nao conheco.' } } }];
