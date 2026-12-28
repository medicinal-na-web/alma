const assert = require('assert'), { negocia, T } = require('./negocia.js');
const base = { pedido: '10718046', vendedor: 'Fulana', total: 524, finais: '07', orcamentos: ['246259'] };
let n = 0; const q = (o, acao, motivo) => { const r = negocia({ ...base, ...o }); n++; assert.equal(r.acao, acao, JSON.stringify(o) + ' -> ' + JSON.stringify(r)); if (motivo) assert.equal(r.motivo, motivo, JSON.stringify(o) + ' -> ' + r.motivo); return r; };
const conf = (t, a, m, x) => q({ etapa: 'neg_confere', texto_cliente: t, ...x }, a, m), cpf = (t, a, m, x) => q({ etapa: 'neg_cpf', texto_cliente: t, ...x }, a, m);
for (const t of ['Sim', 'sim, tudo certo', 'Está certo sim, pode mandar o link', 'ok', 'Pode enviar o link por favor', 'Confirmado', '👍', '👍🏻', 'Tudo certo, obrigada!', 'Conferi, está correto', 'Perfeito', 'pode seguir', 'Isso mesmo', 'o valor está certo'] ) assert.equal(conf(t, 'ler_cpf').resposta, null);
for (const t of ['dá pra parcelar?', 'Aceita pix?']) conf(t, 'vendedor', 'preco_ou_forma_de_pagamento');
for (const t of ['Tem desconto?', 'sim, mas faz um desconto?', 'achei caro', 'está certo, consegue melhorar o valor?']) conf(t, 'vendedor', 'desconto_sem_valor_anterior');
for (const t of ['quero 60 capsulas', 'sim, mas muda pra 2 potes', 'faltou a vitamina D', 'a dose está errada', 'só um pote', 'sim só que tira a cafeina']) conf(t, 'vendedor', 'quer_mudar_o_orcamento');
for (const [t, m] of [['quando fica pronto?', 'duvida_sobre_o_orcamento'], ['sim?', 'duvida_sobre_o_orcamento'], ['não', 'disse_que_nao_esta_certo'], ['não está certo', 'disse_que_nao_esta_certo'], ['não quero mais', 'desistiu'], ['desisti', 'desistiu']]) conf(t, 'vendedor', m);
for (const t of ['vou conferir', 'depois te falo', 'um momento']) conf(t, 'esperar');
assert.equal(conf('vou ver ainda', 'esperar', null, { avisou_espera: true }).resposta, null);
conf('obrigada', 'perguntar_de_novo'); conf('bom dia', 'perguntar_de_novo'); conf('hmm legal', 'vendedor', 'resposta_nao_entendida', { perguntou: 1 }); conf('', 'vendedor', 'mandou_arquivo', { anexo: true });
conf('sim', 'parar', 'vendedor_assumiu', { humano: true });
for (const t of ['sim', 'Isso mesmo', 'termina em 07 sim', '07', 'Sim, 07', '👍', '123.456.789-07']) { const r = cpf(t, 'mudar_para_pagamento_1'); assert.equal(r.etapa_depois, 'neg_link'); assert(!JSON.stringify(r).includes('123')); }
for (const t of ['não', 'não, é 15', '15', 'não termina em 07', '123.456.789-15', 'está errado', 'é outro cpf', 'sim 15']) { const r = cpf(t, 'vendedor', 'cpf_nao_confere'); assert(!/CPF|errad|inv[aá]lid/i.test(r.resposta)); }
cpf('por que precisa do cpf?', 'explicar_cpf'); cpf('pra que isso?', 'vendedor', 'resposta_nao_entendida', { perguntou: 1 }); cpf('hmm', 'perguntar_de_novo'); cpf('tem desconto?', 'vendedor', 'desconto_sem_valor_anterior');
const ev = (evento, etapa, x, a, m) => q({ evento, etapa, ...x }, a, m), ag = { ok: true, data: '2026-12-30', hora: '16:00' };
ev('orcamento_entregue', '', {}, 'pedir_conferencia'); ev('orcamento_entregue', '', { total: 0 }, 'avisar_vendedor');
ev('cpf_lido', 'neg_cpf_lendo', {}, 'perguntar_cpf'); ev('cpf_lido', 'neg_cpf_lendo', { finais: null }, 'vendedor', 'cpf_nao_cadastrado'); ev('cpf_lido', 'neg_cpf_lendo', { erro: 'x' }, 'vendedor', 'cadastro_nao_lido');
ev('status_mudou', 'neg_link', { ok: false }, 'vendedor', 'pagamento_1_falhou'); assert(ev('status_mudou', 'neg_link', { ok: true }, 'avisar_link').resposta); ev('link_nao_saiu', 'neg_link', {}, 'avisar_vendedor');
const e = ev('pago', 'neg_link', { valor_produtos: '524.00', agenda: ag }, 'dar_entrada'); assert.deepEqual(e.comando, { tipo: 'aprovar_orcamento', pedido: '10718046', orcamentos: ['246259'], valor: 524, retirada: '2026-12-30 16:00' });
ev('pago', 'neg_link', { valor_produtos: 500, agenda: ag }, 'avisar_vendedor', 'valor_pago_diferente_do_orcamento'); ev('pago', 'neg_link', { valor_produtos: 524, agenda: { ok: false, motivo: 'checkout_sem_data' } }, 'avisar_vendedor', 'agenda_checkout_sem_data');
for (const et of ['neg_confere', 'neg_cpf', 'neg_entrada', 'fim']) ev('pago', et, { valor_produtos: 524, agenda: ag }, 'nada'); // pago duas vezes ou fora de hora: nunca aprova
ev('entrada_feita', 'neg_entrada', { ok: true }, 'terminou'); ev('entrada_feita', 'neg_entrada', { ok: false }, 'avisar_vendedor');
q({ etapa: 'neg_link', texto_cliente: 'paguei' }, 'nada');
// Valor mantido (28/12 16h58)
for (const [v, re] of [['igual', /mesmo.*último pedido/], ['proporcional', /mesmas condições/], ['menor', /menor/]]) { assert(re.test(ev('orcamento_entregue', '', { valor_mantido: v }, 'pedir_conferencia').resposta)); assert(!/desconto/i.test(conf('tem desconto?', 'manter_valor', null, { valor_mantido: v }).resposta)); }
assert(!/último pedido/.test(ev('orcamento_entregue', '', {}, 'pedir_conferencia').resposta)); // sem certeza, nao afirma
const vm = { valor_mantido: 'igual' }, dois = { ...vm, pediu_desconto: 1 };
for (const t of ['faz um desconto?', 'achei caro', 'sim, mas faz um desconto?', 'dá pra fazer por menos?', 'consegue melhorar o valor?', 'tem como abaixar o preço?', 'não tem um preço melhor?', 'mais barato?']) { const r = conf(t, 'manter_valor', null, vm); assert(r.pediu_desconto === 1 && r.etapa_depois === 'neg_confere'); conf(t, 'vendedor', 'insistiu_no_desconto', dois); }
for (const t of ['sim', 'ok, pode mandar', 'tudo bem, pode seguir']) conf(t, 'ler_cpf', null, dois);
for (const t of ['parcela em 3 vezes?', 'desconto no pix?', 'aceita cartão?']) conf(t, 'vendedor', 'preco_ou_forma_de_pagamento', vm);
conf('o valor está errado', 'vendedor', null, vm); conf('aumenta pra 60 capsulas e me faz um desconto', 'vendedor', null, vm); conf('muito caro, não quero mais', 'vendedor', 'desistiu', vm); conf('poxa, nem um pouquinho?', 'vendedor', null, dois);
assert(/\*07\*/.test(cpf('sim, mas tem desconto?', 'manter_valor', null, vm).resposta)); cpf('e o desconto?', 'vendedor', 'insistiu_no_desconto', dois);
ev('orcamento_entregue', '', { varias_opcoes: true }, 'vendedor', 'varias_opcoes');
const todos = [...T.confere, ...T.deNovo, ...T.espera, ...T.cpf.map(f => f('07')), ...T.cpfDeNovo.map(f => f('07')), ...T.link, ...T.segue, ...Object.values(T.valor).flat(), ...Object.values(T.mantem).flat(), ...Object.values(T.vend).flat().map(f => f('Fulana'))].join('\n');
assert(!/com calma|sem pressa|algo mais|te respondo|te retorno|qualquer coisa/i.test(todos));
console.log(n + ' casos certos');
