// CONFIRMACAO DA FORMULA - calcula a data e a hora de retirada que o robo escreve ao aprovar o orcamento. Nao envia nada.
// Regra do Ricardo (27/12/2026 13h51):
//   retirada na loja: no dia da retirada, 16h | entrega: dia anterior, 18h (manha) ou 19h (tarde)
//   Sedex/PAC: dia anterior a postagem, 20h (DDD 67), 21h (unidades Mais Cabello), 22h (os outros)
// Dia anterior = dia util anterior: a equipe nunca usa domingo (entrega de segunda foi quase sempre com data de sexta ou antes).
// Na duvida devolve { ok: false, motivo } e o vendedor confirma.
function agenda(p, fechados = []) {
  const nao = motivo => ({ ok: false, motivo });
  const iso = s => { const m = String(s || '').match(/^(\d{4}-\d{2}-\d{2})/); return m && !isNaN(new Date(m[1])) ? m[1] : null; };
  const soma = (d, n) => new Date(new Date(d + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
  const util = d => { const s = new Date(d + 'T12:00:00Z').getUTCDay(); return s > 0 && s < 6 && !fechados.includes(d); };
  const antes = d => { do d = soma(d, -1); while (!util(d)); return d; };
  if (!p || !p.pago) return nao('pagamento_nao_confirmado');
  let data, hora, base;
  if (p.tipo === 'retirada') { base = iso(p.retirada); data = base; hora = '16:00'; }
  else if (p.tipo === 'propria') {
    base = iso(p.entrega); hora = { manha: '18:00', tarde: '19:00' }[p.periodo];
    if (!hora) return nao('entrega_sem_periodo');
    data = base && antes(base);
  } else if (p.tipo === 'correios') {
    base = iso(p.postagem); data = base && antes(base);
    hora = p.mais_cabello ? '21:00' : String(p.ddd || '').replace(/^0/, '') === '67' ? '20:00' : '22:00';
    if (!p.mais_cabello && !/^0?[1-9]\d$/.test(String(p.ddd || ''))) return nao('sem_ddd');
  } else return nao('checkout_sem_tipo_de_entrega');
  if (!data) return nao('checkout_sem_data');
  if (!util(data)) return nao('data_em_dia_fechado');
  if (p.hoje && data < iso(p.hoje)) return nao('data_ja_passou');
  return { ok: true, data, hora, base, tipo: p.tipo, periodo: p.periodo || null };
}
if (typeof module !== 'undefined') module.exports = { agenda };
