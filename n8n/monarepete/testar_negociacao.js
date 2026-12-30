// Simula o ramo inteiro da negociacao (nos do 11GINMqRgcHeT2t9), com tabela, fila, CPF, link e robo de mentira. Nao envia nada.
const RD = Date; let desl = RD.parse('2026-12-30T13:00:00Z') - RD.now(); // relogio de mentira: quarta, 30/12, 10h
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(Date.now()); } static now() { return RD.now() + desl; } };
const relogio = iso => { desl = RD.parse(iso) - RD.now(); };
const fs = require('fs'), assert = require('assert'), ler = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const cod = { nego: ler('esta_negociando.js'), ctx: ler('contexto.js').replace('FINALIZA = false', 'FINALIZA = globalThis.fim'), dec: ler('negocia.js') + '\n' + ler('decide_fim.js'), exe: ler('executa_negociacao.js'), av: ler('avisou.js') };
const no = (c, inp, refs) => new Function('$input', '$', 'module', c)({ first: () => ({ json: inp[0] }), all: () => inp.map(json => ({ json })) }, n => { const v = refs[n] || []; if (n === 'Quem esta com o atendimento' && !v.length) throw Error('nao executado'); return { all: (b, k) => (k ? [] : v).map(json => ({ json })), first: () => ({ json: v[0] }) }; }, undefined).map(i => i.json);
function mundo(o = {}) {
  const m = { tab: [], fila: [], msgs: [{ de: '5544900002303', em: new Date(Date.now() - 60000).toISOString(), assentou: true, texto: 'quero repetir', anexo: false }], link: {}, env: [], pag: 0, id: 0, cpf: { ok: true, finais: '07' }, pagOk: true, agenda: { ok: true, data: '2026-12-30', hora: '16:00', tipo: 'retirada' }, eq: { passo: 'conferir', ok: true, humano: false, dono: 'r', vendedor_id: 'u2', vendedor_nome: 'Camila Camurci', vendedor_mostra: 'Camila' }, conf: 0, passou: [], ...o };
  m.grava = r => { const l = { id: ++m.id, pedido: '10718046', createdAt: new Date().toISOString(), ...r }; m.tab.push(l); return l; };
  m.robo = (l, x = {}) => m.fila.push({ id: ++m.id, pedido: '10718046', requisicao: '101', serie: '0', capsulas: '', potes: '', modo: 'enviar', status: 'FEITO', motivo: 'Terminou no modo enviar. Mensagem: ENTREGUE.', cliente: '53', orcamento: '246', preco: '135.00', precopago: '135.00', ...l, ...x });
  m.diz = (texto, x = {}) => { m.t = (m.t || Date.now() + 1000) + 60000; m.msgs.push({ de: '5544900002303', em: new Date(m.t).toISOString(), assentou: true, texto, anexo: false, ...x }); };
  m.passo = () => {
    const R = { 'Etapa da negociacao': m.tab.length ? m.tab : [{}], 'Fila do pedido': m.fila.length ? m.fila : [{}], 'Mensagens da negociacao': m.msgs.length ? m.msgs : [{}], 'Link do pedido': [m.link], 'Requisicao no banco': [m.banco || { achadas: 0 }] };
    R['Esta negociando?'] = no(cod.nego, [{}], R); if (!R['Esta negociando?'].length) return null;
    R['Monta contexto'] = no(cod.ctx, [{}], R); if (!R['Monta contexto'].length) return null;
    let ent = R['Monta contexto'], v = 0;
    while (v++ < 6) {
      const d = no(cod.dec, ent, R)[0]; if (!d) return null;
      const sub = p => { const s = p.passo === 'ler_cpf' ? { passo: 'ler_cpf', pedido: p.pedido, motivo: 'x', ...m.cpf } : (m.pag++, { passo: 'pagamento_1', pedido: p.pedido, ok: m.pagOk }); if (m.quebra) return [{ error: 'caiu' }]; (R['CPF e Pagamento 1'] = R['CPF e Pagamento 1'] || []).push(s); return [s]; };
      if (d.ler === 'equipe') { m.conf++; m.pede = d; ent = R['Quem esta com o atendimento'] = [m.eq]; continue; }
      if (d.ler === 'cpf') { ent = sub(d); continue; }
      if (d.ler === 'agenda') { ent = [{ pedido: d.pedido, ...m.agenda }]; continue; }
      const l = m.grava({ acao: d.acao, motivo: d.motivo, resposta: d.resposta, etapa: d.etapa, etapa_depois: d.etapa_depois, candidatos_depois: d.estado, texto_cliente: d.texto_cliente, fila: d.comando });
      const ex = no(cod.exe, [l], R); if (!ex.length) return l;
      if (ex[0].fazer === 'pagamento_1') { ent = sub(ex[0]); continue; }
      if (ex[0].fazer === 'aprovar') { ex.forEach(x => m.fila.push({ id: ++m.id, ...x, modo: 'aprovar', status: 'PRONTO' })); return l; }
      if (ex[0].fazer === 'depois') { (m.dep = m.dep || []).push(ex[0].passo); return l; }
      if (ex[0].fazer === 'passar') { m.passou.push(ex[0]); return l; }
      m.env.push(ex[0].mobi_corpo.texto); if (ex[0].depois) (m.dep = m.dep || []).push(ex[0].depois.passo); R['O que fazer'] = ex; m.passou.push(...no(cod.av, [{ statusCode: m.http || 200 }], R)); return l;
    }
    throw new Error('laco');
  };
  m.grava({ ...(o.opcoes ? { etapa_depois: 'repete_opcoes' } : { acao: 'pronto_para_fila', etapa_depois: 'fim' }), candidatos_depois: JSON.stringify({ ultimo: new Date().toISOString(), candidatos: [] }) });
  return m;
}
let n = 0; const ok = (nome, f) => { f(); n++; };
const ate = (m, et) => { m.robo({}); m.passo(); if (et === 'confere') return; m.diz('Sim, tudo certo'); m.passo(); if (et === 'cpf') return; m.diz('sim'); m.passo(); if (et === 'link') return; m.link = { situacao: 'paga', valor_produtos: '135.00' }; m.passo(); };
ok('ciclo completo', () => { const m = mundo(); assert.equal(m.passo(), null); m.robo({ status: 'PEGO', motivo: '' }); assert.equal(m.passo(), null); m.fila = []; m.diz('ok'); ate(m, 'confere'); assert(/último pedido/.test(m.env[0])); assert.equal(m.passo(), null);
  m.diz('Sim, tudo certo'); m.passo(); assert(/\*07\*/.test(m.env[1])); assert.equal(m.passo(), null); m.diz('sim'); assert.equal(m.passo().etapa_depois, 'neg_link'); assert.equal(m.pag, 1); assert(/link/.test(m.env[2])); assert.equal(m.passo(), null);
  m.link = { situacao: 'aberta' }; assert.equal(m.passo(), null); m.diz('paguei'); assert.equal(m.passo(), null); m.link = { situacao: 'paga', valor_produtos: '135.00' }; m.passo(); const a = m.fila.filter(l => l.modo === 'aprovar'); assert.equal(a.length, 1); assert.equal(a[0].retirada, '30/12/2026 16:00'); assert.equal(a[0].telefone, '4484014544');
  assert.equal(m.passo(), null); a[0].status = 'FEITO'; a[0].motivo = 'ENTRADA: 1 de 1 aprovado(s).'; assert.equal(m.passo().acao, 'terminou'); assert.equal(m.passo(), null); assert.equal(m.env.length, 3); assert(!JSON.stringify(m.tab).includes('*07*')); });
ok('ok antes do orcamento nao confirma', () => { const m = mundo(); m.diz('ok'); ate(m, 'confere'); assert.equal(m.passo(), null); });
ok('desconto duas vezes', () => { const m = mundo(); ate(m, 'confere'); m.diz('faz um desconto?'); assert.equal(m.passo().acao, 'manter_valor'); m.diz('só mais um desconto'); assert.equal(m.passo().motivo, 'insistiu_no_desconto'); assert.equal(m.tab.at(-1).etapa_depois, 'fim'); m.diz('oi'); assert.equal(m.passo(), null); });
ok('desconto uma vez e segue', () => { const m = mundo(); ate(m, 'confere'); m.diz('achei caro'); m.passo(); m.diz('tudo bem, pode seguir'); assert.equal(m.passo().acao, 'perguntar_cpf'); m.diz('mais barato?'); assert.equal(m.passo().motivo, 'insistiu_no_desconto'); });
ok('cpf errado', () => { const m = mundo(); ate(m, 'cpf'); m.diz('nao, é 15'); assert.equal(m.passo().motivo, 'cpf_nao_confere'); assert.equal(m.pag, 0); assert(!/15/.test(m.tab.at(-1).texto_cliente)); });
ok('sem cpf', () => { const m = mundo({ cpf: { ok: true, finais: null } }); ate(m, 'cpf'); assert.equal(m.tab.at(-1).motivo, 'cpf_nao_cadastrado'); });
ok('cpf nao lido', () => { const m = mundo({ cpf: { ok: false } }); ate(m, 'cpf'); assert.equal(m.tab.at(-1).motivo, 'cadastro_nao_lido'); });
ok('cadastro cai no meio', () => { const m = mundo(); ate(m, 'cpf'); m.cpf = { ok: false }; m.diz('sim'); assert.equal(m.passo().motivo, 'cadastro_nao_lido'); assert.equal(m.pag, 0); });
ok('subfluxo quebrado', () => { const m = mundo({ quebra: true }); ate(m, 'cpf'); assert.equal(m.tab.at(-1).motivo, 'cadastro_nao_lido'); assert.equal(m.passo(), null); });
ok('pagamento 1 travado', () => { const m = mundo({ pagOk: false }); ate(m, 'link'); assert.equal(m.tab.at(-1).motivo, 'pagamento_1_falhou'); assert(!/já estou preparando|chega aqui/i.test(m.env.at(-1))); });
ok('valor pago diferente', () => { const m = mundo(); ate(m, 'link'); m.link = { situacao: 'paga', valor_produtos: '100.00' }; assert.equal(m.passo().motivo, 'valor_pago_diferente_do_orcamento'); assert(!m.fila.some(l => l.modo === 'aprovar')); });
ok('sem agenda', () => { const m = mundo({ agenda: { ok: false, motivo: 'checkout_sem_data' } }); ate(m); assert.equal(m.tab.at(-1).motivo, 'agenda_checkout_sem_data'); });
ok('link nao sai', () => { const m = mundo(); ate(m, 'link'); m.tab.at(-1).createdAt = new Date(Date.now() - 31 * 60000).toISOString(); assert.equal(m.passo().motivo, 'link_nao_saiu_em_30_min'); });
ok('robo parou na entrada', () => { const m = mundo(); ate(m); m.fila.at(-1).status = 'PAROU'; assert.equal(m.passo().motivo, 'robo_nao_deu_entrada'); });
ok('robo nao entregou', () => { for (const x of [{ status: 'VENDEDOR', motivo: 'Tem item controlado.' }, { status: 'PAROU' }, { motivo: 'Terminou no modo enviar. Mensagem: SEM_CONFIRMACAO.' }, { preco: '' }]) { const m = mundo(); m.robo({}, x); assert.equal(m.passo().acao, 'avisar_vendedor'); assert.equal(m.env.length, 0); assert.equal(m.passo(), null); } });
ok('ensaio nao abre negociacao', () => { const m = mundo(); m.robo({ modo: 'ensaio' }); assert.equal(m.passo(), null); });
ok('o que diz do valor', () => { for (const [x, re] of [[{}, /mesmo/], [{ preco: '125.00', precopago: '125.90' }, /mesmo/], [{ preco: '110.00' }, /menor/], [{ potes: '2', preco: '270.00', precopago: '270.00' }, /mesmas condições/], [{ preco: '140.00' }, null], [{ precopago: '' }, null]]) { const m = mundo(); m.robo({}, x); m.passo(); if (re) assert(re.test(m.env[0]), m.env[0]); else assert(!/último pedido/.test(m.env[0])); } });
ok('duas formulas', () => { const m = mundo(); m.robo({}); m.robo({ requisicao: '202', orcamento: '247', preco: '60.00', precopago: '60.00' }); m.passo(); assert.equal(JSON.parse(m.tab.at(-1).candidatos_depois).total, '195.00'); m.diz('sim'); m.passo(); m.diz('07'); m.passo(); m.link = { situacao: 'paga', valor_produtos: 195 }; m.passo(); assert.equal(m.fila.filter(l => l.modo === 'aprovar').length, 2); });
ok('opcoes de quantidade', () => { const m = mundo({ opcoes: true }); m.robo({ capsulas: '60' }); m.robo({ capsulas: '90', orcamento: '247' }); assert.equal(m.passo().motivo, 'varias_opcoes'); });
ok('audio ou foto', () => { const m = mundo(); ate(m, 'confere'); m.diz('', { anexo: true }); assert.equal(m.passo().motivo, 'mandou_arquivo'); });
ok('ainda escrevendo', () => { const m = mundo(); ate(m, 'confere'); m.diz('sim', { assentou: false }); assert.equal(m.passo(), null); });
ok('segunda repeticao no mesmo pedido', () => { const m = mundo(); ate(m); m.fila.at(-1).status = 'FEITO'; m.fila.at(-1).motivo = 'ENTRADA: 1 de 1 aprovado(s).'; m.passo(); m.grava({ etapa_depois: 'repete_opcoes', candidatos_depois: JSON.stringify({ ultimo: m.msgs.at(-1).em, candidatos: [] }) }); assert.equal(m.passo(), null); m.robo({ orcamento: '300' }); assert.equal(m.passo().acao, 'pedir_conferencia'); });
ok('equipe assumiu antes de cada etapa', () => { for (const et of ['confere', 'cpf']) { const m = mundo(); ate(m, et); const n = m.env.length; m.eq = { ...m.eq, humano: true, motivo: 'outra_pessoa_assumiu' }; m.diz('sim'); const l = m.passo(); assert.equal(l.acao, 'parar'); assert.equal(l.motivo, 'outra_pessoa_assumiu'); assert.equal(l.etapa_depois, 'fim'); assert.equal(m.env.length, n); assert.equal(m.pag, 0); assert.equal(m.passou.length, 0); m.diz('oi?'); assert.equal(m.passo(), null); } });
ok('equipe assumiu depois de pago', () => { const m = mundo(); ate(m, 'link'); m.eq = { ...m.eq, humano: true, motivo: 'outra_pessoa_assumiu' }; m.link = { situacao: 'paga', valor_produtos: '135.00' }; assert.equal(m.passo().acao, 'parar'); assert(m.pede.pago); assert(!m.fila.some(l => l.modo === 'aprovar')); });
ok('formula certa fora: espera sem perder a mensagem', () => { const m = mundo(); ate(m, 'confere'); m.eq = { passo: 'conferir', ok: false, motivo: 'fc_em_pausa' }; m.diz('sim'); assert.equal(m.passo(), null); m.eq = { passo: 'conferir', ok: true, humano: false, dono: 'r' }; assert.equal(m.passo().acao, 'perguntar_cpf'); });
ok('nao consulta sem ter o que fazer', () => { const m = mundo(); ate(m, 'link'); const n = m.conf; m.passo(); m.diz('paguei'); m.passo(); assert.equal(m.conf, n); });
ok('passa ao vendedor com o nome, depois de avisar', () => { const m = mundo(); ate(m, 'confere'); m.diz('quero mudar a dose'); m.passo(); assert(/Camila/.test(m.env.at(-1))); assert.equal(m.passou.length, 1); assert.equal(m.passou[0].vendedor_id, 'u2'); assert.equal(m.passou[0].dono, 'r'); });
ok('mensagem nao saiu: nao transfere', () => { const m = mundo(); ate(m, 'confere'); m.http = 500; m.diz('quero mudar a dose'); m.passo(); assert.equal(m.passou.length, 0); });
ok('avisar vendedor transfere sem mensagem', () => { const m = mundo(); ate(m, 'link'); const n = m.env.length; m.link = { situacao: 'paga', valor_produtos: '100.00' }; m.passo(); assert.equal(m.env.length, n); assert.equal(m.passou.length, 1); assert(m.passou[0].pago); });
// Finalizacao (Ricardo, 30/12). Desligada, nada muda; ligada, espera o banco e o horario.
const entrou = (inicio = '2026-12-30T13:00:00Z') => { relogio(inicio); const m = mundo(); ate(m, 'pago'); m.link = { situacao: 'paga', valor_produtos: '135.00', tipo_entrega: 'retirada' }; m.passo(); const a = m.fila.find(l => l.modo === 'aprovar'); a.status = 'FEITO'; a.motivo = 'ENTRADA: 1 de 1 aprovado(s).'; m.passo(); return m; };
const fechou = m => { m.banco = { achadas: 1 }; return m.passo(); };
globalThis.fim = true;
ok('finaliza so com a requisicao no banco', () => { const m = entrou(), n0 = m.env.length; assert.equal(m.tab.at(-1).etapa_depois, 'neg_final'); assert.equal(m.passo(), null); assert.equal(fechou(m).acao, 'despedir'); assert.equal(m.env.length, n0 + 1); assert(/obrigada/i.test(m.env.at(-1)) && !/pronta\b|retir|pagamento/i.test(m.env.at(-1))); assert.equal(m.passo(), null); });
ok('banco nao mostra em 90 min: vendedor', () => { const m = entrou(), n0 = m.env.length; relogio('2026-12-30T14:45:00Z'); assert.equal(m.passo().motivo, 'requisicao_nao_apareceu_no_banco'); assert.equal(m.env.length, n0); });
ok('fora do horario espera as 8h', () => { const m = entrou('2026-12-30T21:50:00Z'); relogio('2026-12-30T22:10:00Z'); assert.equal(fechou(m), null); relogio('2026-12-31T11:01:00Z'); assert.equal(fechou(m).acao, 'despedir'); });
ok('janela de 24 h fechada: nao envia', () => { const m = entrou('2026-12-31T21:50:00Z'), n0 = m.env.length; relogio('2027-01-01T14:00:00Z'); assert.equal(fechou(m), null); relogio('2027-01-02T11:05:00Z'); assert.equal(fechou(m).motivo, 'janela_de_24h_fechada'); assert.equal(m.env.length, n0); });
for (const t of ['obrigado', 'Muito obrigada, Mônica!', 'Feliz ano novo!', '👍', '❤️'])
  ok('agradeceu: ' + t, () => { const m = entrou(); fechou(m); m.diz(t); const l = m.passo(); assert.equal(l && l.acao, 'curtir', t); assert.equal(m.env.at(-1), '😊'); assert.deepEqual(m.dep, ['status_encerrado']); const n1 = m.env.length; m.diz('valeu'); assert.equal(m.passo().acao, 'continua_encerrado'); assert.equal(m.env.length, n1); m.diz('quando fica pronta?'); assert.equal(m.passo().acao, 'giliarde'); assert.deepEqual(m.dep, ['status_encerrado', 'transferir_giliarde']); assert(/Giliarde/.test(m.env.at(-1))); assert.equal(m.passo(), null); });
ok('figurinha', () => { const m = entrou(); fechou(m); m.diz('', { anexo: true, figurinha: true }); assert.equal(m.passo().acao, 'curtir'); assert.equal(m.env.at(-1), '😊'); });
ok('curtida: encerra sem escrever', () => { const m = entrou(); fechou(m); const n1 = m.env.length; m.diz('', { curtida: true }); assert.equal(m.passo().acao, 'curtir'); assert.equal(m.env.length, n1); assert.deepEqual(m.dep, ['status_encerrado']); });
for (const [t, acao, dep, x] of [['já está pronta?', 'giliarde', 'transferir_giliarde'], ['obrigado, mas errei o endereço', 'giliarde', 'transferir_giliarde'], ['não recebi', 'giliarde', 'transferir_giliarde'], ['minha esposa pode retirar?', 'giliarde', 'transferir_giliarde'], ['posso tomar com café?', 'giliarde', 'transferir_giliarde'], ['quero repetir outra fórmula', 'pedido_novo', 'pedido_mona1'], ['quanto custa essa receita?', 'pedido_novo', 'pedido_mona1'], ['', 'pedido_novo', 'pedido_mona1', { anexo: true }]])
  ok('voltou a falar: ' + t, () => { const m = entrou(); fechou(m); const n1 = m.env.length; m.diz(t, x); assert.equal(m.passo().acao, acao, t); assert.deepEqual(m.dep, [dep]); assert.equal(m.env.length, n1 + (acao === 'giliarde' ? 1 : 0)); });
for (const [t, re] of [['que horas posso retirar?', /30\/12, a partir das 16h/], ['quando posso buscar?', /quarta-feira/], ['até que horas a loja atende?', /8h às 19h/]])
  ok('duvida que ela sabe: ' + t, () => { const m = entrou(); fechou(m); m.diz(t); assert.equal(m.passo().acao, 'responder_duvida', t); assert(re.test(m.env.at(-1)), m.env.at(-1)); assert(!m.dep); m.diz('obrigada'); assert.equal(m.passo().acao, 'curtir'); });
ok('22 h sem falar: finalizado, sem mensagem', () => { const m = entrou(); fechou(m); const n1 = m.env.length; relogio('2026-12-31T10:30:00Z'); assert.equal(m.passo(), null); relogio('2026-12-31T11:10:00Z'); assert.equal(m.passo().acao, 'finalizado'); assert.deepEqual(m.dep, ['status_finalizado']); assert.equal(m.env.length, n1); assert.equal(m.passo(), null); });
ok('encerrado e depois finalizado', () => { const m = entrou(); fechou(m); m.diz('obrigada'); m.passo(); relogio('2026-12-31T11:20:00Z'); assert.equal(m.passo().acao, 'finalizado'); });
ok('respondeu de noite: espera as 8h', () => { const m = entrou('2026-12-30T21:30:00Z'); fechou(m); relogio('2026-12-30T23:00:00Z'); m.t = Date.now(); m.diz('obrigado'); assert.equal(m.passo(), null); relogio('2026-12-31T11:05:00Z'); assert.equal(m.passo().acao, 'curtir'); });
ok('vendedor assumiu: nao finaliza', () => { const m = entrou(), n0 = m.env.length; m.eq = { ...m.eq, humano: true }; fechou(m); assert.equal(m.env.length, n0); assert.equal(m.tab.at(-1).etapa_depois, 'fim'); });
globalThis.fim = false;
console.log(n + ' conversas inteiras certas');
