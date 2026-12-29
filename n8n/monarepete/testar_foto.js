// Testes locais (dados ficticios) da foto: baixa_foto.js, junta_foto.js, junta.js, entende.js, resposta.js. Rodar: node testar_foto.js
const fs = require('fs'), assert = require('assert');
const roda = (f, inp, nos) => new Function('$input', '$', fs.readFileSync(__dirname + '/' + f, 'utf8'))({ all: () => inp.map(json => ({ json })), first: () => ({ json: inp[0] }) }, n => ({ all: () => nos[n].map(json => ({ json })), first: () => ({ json: nos[n][0] }) }));
const F = (req, serie, itens, k = {}) => itens.map(([COMP, QUANT, UNIDA], n) => ({ CEN: 'x', NRRQU: req, SERIER: serie, CDCLI: 1, CLIPED: 1, VOLUME: 60, UNIVOL: 'CAP', QTCONT: 1, QTFOR: 1, ESPECIE: '1', DTRET: '2026-10-01', DTENTR: '2026-10-01', COMP, QUANT, UNIDA, ITEMID: n, CTRL: 0, SEMCAD: 0, ...k }));
const RHO = F(300001, '0', [['RHODIOLA ROSEA', 200, 'MG'], ['MAGNESIO QUELATO', 100, 'MG']]), CAF = F(300001, '1', [['CAFEINA ANIDRA', 100, 'MG']]), VIT = F(300002, '0', [['VITAMINA D3', 2000, 'UI'], ['VIT K2 MK7', 100, 'MCG'], ['ZINCO QUELATO', 0.015, 'G']]);
const ft = (...l) => ({ formulas: l.map(([requisicao, ativos = [], completos = true]) => ({ requisicao, completos, ativos: ativos.map(([nome, dose]) => ({ nome, dose })) })) });
const P = (foto, linhas, texto = '', etapa = 'repete_pergunta', candidatos) => { const e = roda('entende.js', [{ cenario: 'x', pedido: '123456', telefone: '4544', etapa, texto_cliente: texto, foto, candidatos }], {})[0].json; return { e, r: roda('resposta.js', [], { 'Busca no ERP (so leitura)': linhas, 'Entende a mensagem': [e] })[0].json }; };
const ids = x => x.r.candidatos.map(c => `${c.requisicao}-${c.serie}`).join(' ');
let x;
// com numero
x = P(ft(['300001-0', [['Rhodiola Rosea', '200mg']]]), RHO); assert.equal(x.e.acao, 'busca_foto'); assert.equal(x.r.etapa_depois, 'repete_confirma'); assert.equal(ids(x), '300001-0'); assert.match(x.r.resposta, /foto.*Rhodiola/s);
assert.equal(x.r.fila.length, 0); // so vai ao robo depois do sim
let s = P(undefined, RHO, 'sim', 'repete_confirma', x.r.candidatos); assert.equal(s.r.fila.length, 1); assert.equal(s.r.fila[0].modo, 'ensaio');
x = P(ft(['300001', [['Cafeína', '100 mg']]]), [...RHO, ...CAF]); assert.equal(ids(x), '300001-1'); // rotulo sem a serie: acha pelos ativos
x = P(ft(['300001-0'], ['300001-1']), [...RHO, ...CAF], 'quero repetir', 'inicio'); assert.equal(x.r.etapa_depois, 'repete_escolhe'); assert.equal(ids(x), '300001-0 300001-1');
s = P(undefined, [...RHO, ...CAF], 'a 1 e a 2', 'repete_escolhe', x.r.candidatos); assert.equal(s.r.fila.length, 2);
x = P(ft(['300001-0'], ['300001-1']), [...RHO, ...CAF], 'quero repetir só a de rhodiola', 'inicio'); assert.equal(ids(x), '300001-0'); assert.equal(x.r.etapa_depois, 'repete_confirma');
x = P(ft(['300001-0', [['Rhodiola', '200mg']]]), RHO, 'repetir com 90 cápsulas', 'inicio'); assert.match(x.r.resposta, /90 cápsulas em vez de 60/);
x = P(ft(['300001-0', [['Rhodiola', '200mg']]]), RHO, 'repetir com 60 e 90 cápsulas', 'inicio'); assert.equal(x.r.candidatos[0].opcoes.length, 2);
x = P(ft(['300001-0'], ['999999-0']), RHO); assert.equal(ids(x), '300001-0'); assert.match(x.r.resposta, /foto.*(iguais|igual) n/s);
x = P(ft(['300001-0'], ['300001-1'], ['999999-0']), [...RHO, ...CAF]); assert.match(x.r.resposta, /2\. .*\n(As outras|O restante).*Qual|2\. .*\n(As outras|O restante).*Me diz/s);
x = P(ft(['300001-0', [['Finasterida', '1mg'], ['Biotina', '1mg'], ['Minoxidil', '1mg']]]), RHO); assert.equal(x.r.acao, 'perguntar_foto'); // numero lido errado
x = P(ft(['999999-0']), []); assert.equal(x.r.etapa_depois, 'repete_ativo'); assert.equal(x.r.acao, 'perguntar_foto');
x = P(ft(['999999-0']), [], '', 'repete_ativo'); assert.equal(x.r.motivo, 'foto_nao_achou_formula');
x = P(ft(['300001-0']), RHO.map(l => ({ ...l, CDCLI: 2 }))); assert.equal(x.r.motivo, 'requisicao_de_outro_cliente'); assert.doesNotMatch(x.r.resposta, /Rhodiola/i);
x = P(ft(['300001-0']), RHO.map(l => ({ ...l, CTRL: 1 }))); s = P(undefined, RHO.map(l => ({ ...l, CTRL: 1 })), 'sim', 'repete_confirma', x.r.candidatos); assert.equal(s.r.motivo, 'tem_controlado'); assert.equal(s.r.fila.length, 0);
x = P(ft(['300009-0']), CAF.map(l => ({ ...l, NRRQU: 300001 })), 'é a 300001-1'); assert.equal(x.e.acao, 'busca_numero'); // o que ele escreveu vale mais que a foto
// sem numero (receita)
const R = [['Vitamina D3', '2.000 UI'], ['Vitamina K2', '0,1 mg'], ['Zinco', '15mg']];
x = P(ft(['', R]), [...RHO, ...VIT]); assert.match(x.e.sql, /FIRST 1500/); assert.equal(ids(x), '300002-0'); assert.equal(x.r.etapa_depois, 'repete_confirma');
x = P(ft(['', [['Vitamina D3', '5.000 UI'], ...R.slice(1)]]), VIT); assert.equal(x.r.motivo, 'foto_dose_diferente'); // dose nova nao e repeticao
x = P(ft(['', R.slice(0, 1)]), VIT); assert.equal(x.r.motivo, 'foto_nao_achou_formula'); // a formula tem mais 2 ativos
x = P(ft(['', R.slice(0, 1), false]), VIT); assert.equal(ids(x), '300002-0'); // lista cortada na foto: mostra para ele conferir
x = P(ft(['', [['Creatina', '3g']]]), VIT); assert.equal(x.r.motivo, 'foto_nao_achou_formula');
x = P(ft(['', R], ['', [['Creatina', '3g']]]), VIT); assert.equal(ids(x), '300002-0'); assert.equal(x.r.foto.historico, 1);
x = P(ft(['300001-0'], ['', R]), [...RHO, ...VIT]); assert.equal(ids(x), '300001-0 300002-0'); assert.match(x.e.sql, /UNION ALL/); assert.match(x.e.sql, /NOT \(\(r\.NRRQU = 300001 AND r\.SERIER = '0'\)\)/); // outra serie da mesma requisicao continua na busca
x = P(ft(['', R]), VIT.map(l => ({ ...l, CDCLI: 2 }))); assert.equal(x.r.motivo, 'foto_nao_achou_formula');
x = P(ft(['', [["Zinco'; DROP", '1mg']]]), []); assert.ok(!/;|DROP'/.test(x.e.sql));
// foto que nao deu para ler
x = P({ erro: 'nao_lida', formulas: [] }, []); assert.equal(x.r.acao, 'perguntar_foto'); assert.equal(x.r.etapa_depois, 'repete_ativo');
x = P({ formulas: [] }, [], '', 'repete_ativo'); assert.equal(x.r.motivo, 'foto_nao_lida');
x = P({ formulas: [] }, RHO, 'era a de rhodiola'); assert.equal(x.e.acao, 'busca_ativo');
x = P(ft(['300001-0']), RHO, 'repetir sem a rhodiola', 'inicio'); assert.equal(x.r.motivo, 'quer_mudar_formula');
x = P(ft(['300001-0']), [], '', 'repete_opcoes', [{ requisicao: 1, serie: '0', opcoes: [{ q: 1 }] }]); assert.equal(x.r.motivo, 'foto_na_escolha');
// varias fotos: todas entram na conta (Ricardo, 27/12)
const fv = (total, l, tipos = {}) => ({ total, imagens: Object.entries(tipos).map(([k, tipo]) => ({ imagem: +k, tipo })), formulas: l.map(([imagens, requisicao, ativos = [], completos = true]) => ({ imagens, requisicao, completos, ativos: ativos.map(([nome, dose]) => ({ nome, dose })) })) });
for (let k = 0; k < 6; k++) { // os textos variam: roda algumas vezes
  x = P(fv(2, [[[1, 2], '300001-0']]), RHO, 'Quero repetir essa', 'inicio'); assert.equal(x.r.etapa_depois, 'repete_confirma'); assert.match(x.r.resposta, /as duas fotos.*mesma f/); assert.ok(!x.r.candidatos[0].duvida);
  x = P(fv(2, [[[1], '300001-0'], [[2], '300001-0']]), RHO); assert.match(x.r.resposta, /as duas fotos.*mesma f/); // a IA separou, o numero e igual
  x = P(fv(2, [[[1], '300001-0'], [[2], '', [['Rhodiola', '200 mg'], ['Magnésio', '100mg']]]]), RHO); assert.equal(ids(x), '300001-0'); assert.match(x.r.resposta, /as duas fotos.*mesma f/); // frente e verso
  x = P(fv(2, [[[1], '300001-0'], [[2], '', [['Magnésio', '']], false]]), RHO); assert.ok(x.r.candidatos[0].duvida); assert.match(x.r.resposta, /cortada|só uma parte/);
  x = P(fv(2, [[[1], '300001-0']]), RHO); assert.ok(x.r.candidatos[0].duvida); assert.match(x.r.resposta, /uma das fotos/); assert.match(x.r.resposta, /mesma fórmula.*\?/); assert.equal((x.r.resposta.match(/\?/g) || []).length, 1); assert.equal(x.r.fila.length, 0);
  let y = P(fv(2, [[[1], '300001-0'], [[2], '999999-0']]), RHO); assert.ok(y.r.candidatos[0].duvida); assert.match(y.r.resposta, /não encontrei igual/);
  y = P(fv(2, [[[1], '300001-0']], { 2: 'comprovante' }), RHO); assert.ok(!y.r.candidatos[0].duvida); assert.doesNotMatch(y.r.resposta, /mesma f/);
  y = P(fv(2, [[[1], '300001-0'], [[2], '300001-1']]), [...RHO, ...CAF]); assert.equal(y.r.etapa_depois, 'repete_escolhe'); assert.match(y.r.resposta, /diferentes/);
  y = P(fv(3, [[[1], '300001-0'], [[2], '300001-1']]), [...RHO, ...CAF]); assert.match(y.r.resposta, /\n(Só que|Mas).*uma das fotos.*(Qual|Me diz)/);
  y = P(fv(2, []), []); assert.equal(y.r.acao, 'perguntar_foto'); assert.match(y.r.resposta, /fotos/);
  y = P(fv(2, [[[1], '300001-0']]), RHO, 'repetir com 60 e 90 cápsulas', 'inicio'); assert.ok(y.r.candidatos[0].duvida); assert.equal(y.r.candidatos[0].opcoes.length, 2); assert.match(y.r.resposta, /1\. .*\n2\. .*\n\S/);
}
for (const [t, etapa] of [['sim', 'transferir_usuario_robo_em_atendimento'], ['é a mesma', 'transferir_usuario_robo_em_atendimento'], ['são da mesma', 'transferir_usuario_robo_em_atendimento'], ['não', 'repete_outra'], ['é outra', 'repete_outra'], ['não é a mesma', 'repete_outra'], ['são dois produtos', 'repete_outra'], ['são 2 fórmulas diferentes', 'repete_outra'], ['quanto fica?', 'transferir_vendedor_ultimo_pedido'], ['é a mesma mas sem magnésio', 'transferir_vendedor_ultimo_pedido']]) assert.equal(P(undefined, RHO, t, 'repete_confirma', x.r.candidatos).r.etapa_depois, etapa, t);
s = P(undefined, RHO, 'não', 'repete_confirma', x.r.candidatos); const cOutra = s.r.candidatos; assert.equal(ids(s), '300001-0');
for (const t of ['300001-1', '300001 1', 'a de cafeína']) { s = P(undefined, [...RHO, ...CAF], t, 'repete_outra', cOutra); assert.equal(ids(s), '300001-0 300001-1', t); assert.equal(s.r.etapa_depois, 'repete_escolhe'); assert.doesNotMatch(s.r.resposta, /foto/); }
s = P(undefined, [...RHO, ...F(300003, '0', [['MAGNESIO DIMALATO', 300, 'MG'], ['TAURINA', 1, 'G'], ['INOSITOL', 1, 'G']])], 'a de magnésio', 'repete_outra', cOutra); assert.equal(ids(s), '300001-0 300003-0');
s = P(undefined, RHO, 'a de magnésio', 'repete_outra', cOutra); assert.equal(s.r.motivo, 'segunda_formula_nao_achada');
s = P(undefined, RHO, 'deixa só essa mesmo', 'repete_outra', cOutra); assert.equal(s.r.fila.length, 1);
s = P(undefined, RHO, '999999-0', 'repete_outra', cOutra); assert.equal(s.r.motivo, 'segunda_formula_nao_achada');
s = P(undefined, RHO, 'não sei', 'repete_outra', cOutra); assert.equal(s.r.etapa_depois, 'transferir_vendedor_ultimo_pedido');
// a segunda foto chegou depois da resposta
const PA = (foto, linhas, k = {}) => { const e = roda('entende.js', [{ cenario: 'x', pedido: '123456', telefone: '4544', etapa: 'repete_pergunta', texto_cliente: '', foto, candidatos: [], anteriores: [{ requisicao: 300001, serie: '0' }], ...k }], {})[0].json; return { e, r: roda('resposta.js', [], { 'Busca no ERP (so leitura)': linhas, 'Entende a mensagem': [e] })[0].json }; };
s = PA(fv(1, [[[1], '300001-0']]), RHO); assert.equal(s.r.etapa_depois, 'repete_confirma'); assert.match(s.r.resposta, /também.*mesma fórmula/); assert.ok(!s.r.candidatos[0].duvida);
s = PA(fv(1, [[[1], '300001-1']]), [...RHO, ...CAF]); assert.equal(ids(s), '300001-0 300001-1');
s = PA(fv(1, []), RHO); assert.ok(s.r.candidatos[0].duvida); s = PA(fv(1, []), RHO, { segunda: true }); assert.equal(s.r.motivo, 'segunda_formula_nao_achada');
s = PA(fv(1, [[[1], '300001-0']]), RHO, { anteriores: [{ requisicao: 300001, serie: '0', quantidade: 90 }] }); assert.match(s.r.resposta, /90 cápsulas/);
// junta: foto sem texto, foto no meio da confirmacao
const m = (em, texto, fotos = []) => ({ pedido: '10718046', de: '554484012303', em: `2026-12-30 ${em}-03`, texto, fotos, assentou: true }), J = (ms, est) => roda('junta.js', est || [{}], { 'Mensagens do teste': ms }), U = 'https://x/y.jpg';
const guarda = (etapa_depois, candidatos = []) => [{ id: 1, conversa_id: 'ciclo-4544-d', etapa_depois, candidatos_depois: JSON.stringify({ ultimo: '2026-12-30 10:00:00-03', candidatos }) }];
x = J([m('10:01:00', '', [U])], guarda('repete_pergunta'))[0].json; assert.deepEqual(x.fotos, [U]); assert.equal(x.texto_cliente, '');
x = J([m('10:01:00', '', JSON.stringify([U])), m('10:01:05', 'essa')], guarda('repete_confirma', [{ requisicao: 1 }]))[0].json; assert.equal(x.etapa, 'repete_pergunta'); assert.deepEqual(x.candidatos, []); assert.deepEqual(x.anteriores, [{ requisicao: 1 }]);
x = J([m('10:01:00', 'não, é essa', [U])], guarda('repete_confirma', [{ requisicao: 1 }]))[0].json; assert.deepEqual(x.anteriores, []);
x = J([m('10:01:00', '', [U])], guarda('repete_outra', [{ requisicao: 1 }]))[0].json; assert.equal(x.segunda, true); assert.equal(x.anteriores.length, 1);
x = J([m('10:01:00', '', Array(10).fill(U))], guarda('repete_pergunta'))[0].json; assert.equal(x.fotos.length, 8); assert.equal(x.fotos_total, 10);
assert.deepEqual(J([m('10:01:00', '', [U])], guarda('fim')), []); assert.deepEqual(J([m('10:01:00', '')], guarda('repete_pergunta')), []); assert.equal(J([m('10:01:00', '', ['http://x'])], guarda('repete_pergunta')).length, 0);
assert.equal(J([m('10:01:00', 'sim')], guarda('repete_confirma', [{ requisicao: 1 }]))[0].json.etapa, 'repete_confirma');
// leitura da IA
const L = t => roda('junta_foto.js', [t], { 'Baixa a foto': [{ cenario: 't1', corpo: 'grande' }] })[0].json;
x = L({ content: [{ type: 'thinking' }, { type: 'text', text: '```json\n{"formulas":[{"requisicao":"300001-0","ativos":[{"nome":"Zinco","dose":"1mg"}]}]}\n```' }] }); assert.equal(x.foto.formulas[0].requisicao, '300001-0'); assert.ok(!('corpo' in x)); assert.equal(x.foto.total, 1);
for (const t of [{ error: 'x' }, {}, { content: [{ type: 'text', text: 'nao consigo' }] }]) assert.equal(L(t).foto.erro, 'nao_lida');
console.log('ok');
