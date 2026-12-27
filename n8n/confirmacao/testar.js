const { agenda } = require('./agenda.js'), assert = require('assert');
const f = ['2026-12-25', '2027-01-01'], r = p => { const x = agenda({ pago: true, ddd: '44', ...p }, f); return x.ok ? x.data + ' ' + x.hora : x.motivo; };
const t = (p, e) => assert.strictEqual(r(p), e);
t({ tipo: 'retirada', retirada: '2026-12-29T16:00:00-03:00' }, '2026-12-29 16:00');
t({ tipo: 'propria', entrega: '2026-12-30', periodo: 'manha' }, '2026-12-29 18:00');
t({ tipo: 'propria', entrega: '2026-12-30', periodo: 'tarde' }, '2026-12-29 19:00');
t({ tipo: 'propria', entrega: '2027-01-04', periodo: 'manha' }, '2026-12-31 18:00'); // segunda, com feriado na sexta
t({ tipo: 'propria', entrega: '2027-01-11', periodo: 'tarde' }, '2027-01-08 19:00'); // segunda vira sexta
t({ tipo: 'propria', entrega: '2027-01-09', periodo: 'manha' }, '2027-01-08 18:00'); // sabado
t({ tipo: 'correios', postagem: '2026-12-30', ddd: '67' }, '2026-12-29 20:00');
t({ tipo: 'correios', postagem: '2026-12-30', ddd: '067' }, '2026-12-29 20:00');
t({ tipo: 'correios', postagem: '2026-12-30', mais_cabello: true, ddd: '67' }, '2026-12-29 21:00');
t({ tipo: 'correios', postagem: '2026-12-30' }, '2026-12-29 22:00');
t({ tipo: 'correios', postagem: '2026-12-30', ddd: '' }, 'sem_ddd');
t({ tipo: 'propria', entrega: '2026-12-30' }, 'entrega_sem_periodo');
t({ tipo: 'propria', periodo: 'manha' }, 'checkout_sem_data');
t({ tipo: null }, 'checkout_sem_tipo_de_entrega');
t({ pago: false, tipo: 'retirada', retirada: '2026-12-29' }, 'pagamento_nao_confirmado');
t({ tipo: 'retirada', retirada: '2026-12-29', hoje: '2026-12-30' }, 'data_ja_passou');
t({ tipo: 'retirada', retirada: '2027-01-01' }, 'data_em_dia_fechado');
console.log('ok');
