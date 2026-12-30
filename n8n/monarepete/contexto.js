// Junta etapa, fila do robo, mensagens e link em um evento so. Sem evento novo, para aqui.
const linhas = $('Etapa da negociacao').all().map(i => i.json).filter(l => l.id).sort((a, b) => b.id - a.id), ult = linhas[0], etapa = ult.etapa_depois;
const PEDIDO = String(ult.pedido), TELEFONE = '554484014544', VENDEDOR = 'a nossa equipe'; // teste: so o numero do Ricardo. O pedido vem da ultima etapa guardada
const est = JSON.parse(ult.candidatos_depois || '{}'), fila = $('Fila do pedido').all().map(i => i.json).filter(l => l.id && String(l.pedido) === PEDIDO);
const msgs = $('Mensagens da negociacao').all().map(i => i.json).filter(m => m.em).sort((a, b) => new Date(a.em) - new Date(b.em));
const minutos = (Date.now() - new Date(ult.createdAt).getTime()) / 60000, fim = msgs.length ? msgs[msgs.length - 1].em : est.ultimo;
const sai = (evento, o = {}) => [{ json: { ctx: { ...est, pedido: PEDIDO, telefone: TELEFONE, de: msgs.length ? String(msgs[msgs.length - 1].de).replace(/\D/g, '') : '', vendedor: VENDEDOR, etapa, evento, ultimo: fim, ...o } } }];
const FINALIZA = false; // so liga com o ok do Ricardo (30/12)
// Horario de atendimento em Brasilia: seg a sex 8 as 19h, sabado 8 as 12h, fechado domingo e feriado.
const FERIADO = ['2027-01-01'];
const aberta = d => { const l = new Date(d.getTime() - 3 * 36e5), s = l.getUTCDay(), h = l.getUTCHours(); return s > 0 && !FERIADO.includes(l.toISOString().slice(0, 10)) && h >= 8 && h < (s === 6 ? 12 : 19); };
const maior = Math.max(est.fila_ate || 0, ...fila.map(l => l.id));

if (!/^neg_/.test(etapa)) { // esperava o robo
  const novas = fila.filter(l => l.id > $('Esta negociando?').first().json.ja && l.modo === 'enviar');
  const o = { etapa: '', fila_ate: maior, perguntou: 0, pediu_desconto: 0, avisou_espera: false };
  const ruim = novas.find(l => l.status !== 'FEITO' || !/Mensagem: ENTREGUE\./.test(l.motivo || '') || !l.orcamento || !(Number(l.preco) > 0));
  if (ruim) return sai('orcamento_nao_saiu', { ...o, motivo_fila: 'robo: ' + String(ruim.motivo || ruim.status).slice(0, 120) });
  // O que da para dizer sobre o valor, por formula. Sem certeza em uma delas, a Monica nao afirma nada.
  const tipos = novas.map(l => { const pago = Number(l.precopago), v = Number(l.preco); if (!(pago > 0) || v > pago + 0.005) return ''; if (l.capsulas || l.potes) return 'proporcional'; return v < Math.floor(pago) ? 'menor' : 'igual'; });
  const valor_mantido = tipos.includes('') ? '' : tipos.includes('proporcional') ? 'proporcional' : tipos.includes('menor') ? 'menor' : 'igual';
  const chaves = novas.map(l => l.requisicao + '-' + l.serie);
  return sai('orcamento_entregue', { ...o, valor_mantido, varias_opcoes: new Set(chaves).size !== chaves.length, orcamentos: novas.map(l => l.orcamento), total: (novas.reduce((s, l) => s + Math.round(Number(l.preco) * 100), 0) / 100).toFixed(2) });
}
if (etapa === 'neg_confere' || etapa === 'neg_cpf') {
  const novas = msgs.filter(m => new Date(m.em) > new Date(est.ultimo || ult.createdAt));
  if (!novas.length || !novas.every(m => m.assentou === true)) return []; // nada novo, ou ainda escrevendo
  const texto = novas.map(m => String(m.texto || '').trim()).filter(Boolean).join('\n').slice(0, 500);
  return sai('mensagem', { texto_cliente: texto, anexo: novas.some(m => m.anexo === true) || !texto });
}
if (etapa === 'neg_link') {
  const l = $('Link do pedido').first().json || {};
  if (l.situacao === 'paga') return sai('pago', { valor_produtos: l.valor_produtos });
  return !l.situacao && minutos > 30 ? sai('link_nao_saiu') : [];
}
if (etapa === 'neg_entrada') {
  const e = fila.filter(l => l.modo === 'aprovar' && l.id > (est.fila_ate || 0));
  if (e.some(l => ['PAROU', 'VENDEDOR'].includes(l.status)) || (!e.length && minutos > 5)) return sai('entrada_feita', { ok: false, fila_ate: maior });
  return e.length && e.every(l => l.status === 'FEITO' && /^ENTRADA: /.test(l.motivo || '')) ? sai('entrada_feita', { ok: true, finaliza: FINALIZA, fila_ate: maior }) : [];
}
if (etapa === 'neg_final') { // so avisa o cliente com a requisicao no banco e no horario de atendimento
  const b = $('Requisicao no banco').first().json || {}, achou = Number(b.achadas) >= (est.orcamentos || []).length && (est.orcamentos || []).length > 0;
  if (!achou) return minutos > 90 ? sai('requisicao_nao_apareceu') : [];
  return aberta(new Date()) ? sai('requisicao_no_banco', { janela_fechada: Date.now() - new Date(fim || 0).getTime() > 23 * 36e5 }) : [];
}
if (etapa === 'neg_despedida' || etapa === 'neg_encerrado') {
  const novas = msgs.filter(m => new Date(m.em) > new Date(est.ultimo || ult.createdAt));
  if (novas.length) {
    if (!novas.every(m => m.assentou === true) || !aberta(new Date())) return []; // fora do horario responde as 8h
    const texto = novas.map(m => String(m.texto || '').trim()).filter(Boolean).join('\n').slice(0, 500), figura = m => m.figurinha === true || m.curtida === true; // figurinha = arquivo webp; curtida = campo Reacao
    return sai('mensagem', { texto_cliente: texto, anexo: novas.some(m => m.anexo === true && !figura(m)), retirada_dia: est.retirada_dia || '', so_figura: !texto && novas.every(figura), so_curtida: !texto && novas.every(m => m.curtida === true) });
  }
  // Ricardo: Finalizado de 10 a 23 h depois da ultima interacao. Fica em 22 h, para quem voltar a falar ainda cair neste atendimento e ir ao Giliarde.
  const ultima = Math.max(new Date(ult.createdAt).getTime(), new Date(est.ultimo || 0).getTime());
  return Date.now() - ultima >= 22 * 36e5 ? sai('sem_resposta') : [];
}
return [];
