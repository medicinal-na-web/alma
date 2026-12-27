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
x = P(ft(['300001-0'], ['', R]), [...RHO, ...VIT]); assert.equal(ids(x), '300001-0 300002-0'); assert.match(x.e.sql, /UNION ALL/); assert.match(x.e.sql, /NOT IN \(300001\)/);
x = P(ft(['', R]), VIT.map(l => ({ ...l, CDCLI: 2 }))); assert.equal(x.r.motivo, 'foto_nao_achou_formula');
x = P(ft(['', [["Zinco'; DROP", '1mg']]]), []); assert.ok(!/;|DROP'/.test(x.e.sql));
// foto que nao deu para ler
x = P({ erro: 'nao_lida', formulas: [] }, []); assert.equal(x.r.acao, 'perguntar_foto'); assert.equal(x.r.etapa_depois, 'repete_ativo');
x = P({ formulas: [] }, [], '', 'repete_ativo'); assert.equal(x.r.motivo, 'foto_nao_lida');
x = P({ formulas: [] }, RHO, 'era a de rhodiola'); assert.equal(x.e.acao, 'busca_ativo');
x = P(ft(['300001-0']), RHO, 'repetir sem a rhodiola', 'inicio'); assert.equal(x.r.motivo, 'quer_mudar_formula');
x = P(ft(['300001-0']), [], '', 'repete_opcoes', [{ requisicao: 1, serie: '0', opcoes: [{ q: 1 }] }]); assert.equal(x.r.motivo, 'foto_na_escolha');
// junta: foto sem texto, foto no meio da confirmacao
const m = (em, texto, fotos = []) => ({ de: '554484012303', em: `2026-12-27 ${em}-03`, texto, fotos, assentou: true }), J = (ms, est) => roda('junta.js', est || [{}], { 'Mensagens do teste': ms }), U = 'https://x/y.jpg';
const guarda = (etapa_depois, candidatos = []) => [{ id: 1, conversa_id: 'ciclo-4544-b', etapa_depois, candidatos_depois: JSON.stringify({ ultimo: '2026-12-27 10:00:00-03', candidatos }) }];
x = J([m('10:01:00', '', [U])], guarda('repete_pergunta'))[0].json; assert.deepEqual(x.fotos, [U]); assert.equal(x.texto_cliente, '');
x = J([m('10:01:00', '', JSON.stringify([U])), m('10:01:05', 'essa')], guarda('repete_confirma', [{ requisicao: 1 }]))[0].json; assert.equal(x.etapa, 'repete_pergunta'); assert.deepEqual(x.candidatos, []);
assert.deepEqual(J([m('10:01:00', '', [U])], guarda('fim')), []); assert.deepEqual(J([m('10:01:00', '')], guarda('repete_pergunta')), []); assert.equal(J([m('10:01:00', '', ['http://x'])], guarda('repete_pergunta')).length, 0);
assert.equal(J([m('10:01:00', 'sim')], guarda('repete_confirma', [{ requisicao: 1 }]))[0].json.etapa, 'repete_confirma');
// leitura da IA
const L = t => roda('junta_foto.js', [t], { 'Baixa a foto': [{ cenario: 't1', corpo: 'grande' }] })[0].json;
x = L({ content: [{ type: 'thinking' }, { type: 'text', text: '```json\n{"formulas":[{"requisicao":"300001-0","ativos":[{"nome":"Zinco","dose":"1mg"}]}]}\n```' }] }); assert.equal(x.foto.formulas[0].requisicao, '300001-0'); assert.ok(!('corpo' in x));
for (const t of [{ error: 'x' }, {}, { content: [{ type: 'text', text: 'nao consigo' }] }]) assert.equal(L(t).foto.erro, 'nao_lida');
console.log('ok');
