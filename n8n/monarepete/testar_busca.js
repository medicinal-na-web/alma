// Testes locais (dados ficticios) de entende.js + resposta.js. Rodar: node testar_busca.js
const fs = require('fs'), assert = require('assert');
const roda = (f, inp, nos) => new Function('$input', '$', fs.readFileSync(__dirname + '/' + f, 'utf8'))({ all: () => inp.map(json => ({ json })) }, n => ({ all: () => nos[n].map(json => ({ json })) }));
const F = (req, serie, esp, vol, uni, ativos, ent = '2026-10-01', extra = {}) => ativos.map((a, k) => ({ NRRQU: req, SERIER: serie, CDCLI: 1, CLIPED: 1, VOLUME: vol, UNIVOL: uni, ESPECIE: esp, DTRET: ent, DTENTR: ent, COMP: a, QUANT: 5, UNIDA: 'MG', ITEMID: k, CTRL: 0, SEMCAD: 0, ...extra }));
const CAP = F(100001, '0', '1', 90, 'CAP', ['MINOXIDIL BASE'], '2026-09-01'), LOC = F(100002, '0', '4', 100, 'ML', ['MINOXIDIL SULFATO'], '2026-10-01'), DIF = F(100003, '0', '5', 60, 'ML', ['MINOXIDIL BASE', 'BIOTINA'], '2026-11-01'), CAP6 = F(100004, '0', '6', 60, 'CAP', ['MINOXIDIL PRONTO'], '2026-11-02');
const T = (texto, etapa, linhas) => { const e = roda('entende.js', [{ cenario: 'x', pedido: '123456', telefone: '4544', etapa, texto_cliente: texto }], {})[0].json; const r = roda('resposta.js', [], { 'Busca no ERP (so leitura)': linhas.map(l => ({ CEN: 'x', ...l })), 'Entende a mensagem': [e] })[0].json; return { e, r, ids: r.candidatos.map(c => c.requisicao).sort() }; };
const tudo = [...CAP, ...LOC, ...DIF, ...CAP6]; let x;
x = T('quero repetir minha fórmula', 'inicio', []); assert.equal(x.e.acao, 'perguntar_numero');
x = T('Bom dia, tudo bem? Gostaria de refazer esse pedido por gentileza', 'inicio', []); assert.equal(x.e.acao, 'perguntar_numero');
x = T('quero repetir meu minoxidil em cápsulas', 'inicio', tudo); assert.equal(x.e.acao, 'busca_ativo'); assert.deepEqual(x.ids, [100001, 100004]);
x = T('a loção de minoxidil', 'repete_ativo', tudo); assert.deepEqual(x.ids, [100002, 100003]); // especie 5 em ml continua aparecendo
x = T('sachê de minoxidil', 'repete_ativo', tudo); assert.equal(x.r.tipo_usado, false); assert.equal(x.ids.length, 4); // tipo nao achou: nao esconde
x = T('era em strips, minoxidil', 'repete_ativo', tudo); assert.deepEqual(x.ids, [100003, 100004]);
x = T('minoxidil com biotina', 'repete_ativo', tudo); assert.deepEqual(x.ids, [100003]);
x = T('minoxidil 90 cápsulas', 'repete_ativo', tudo); assert.deepEqual(x.ids, [100001]);
x = T('minoxidil 30 cápsulas', 'repete_ativo', tudo); assert.equal(x.r.etapa_depois, 'repete_escolhe'); assert.equal(x.r.candidatos[0].quantidade, 30); // varias: escolhe primeiro
x = T('repetir minoxidil sem a biotina', 'inicio', tudo); assert.equal(x.r.motivo, 'quer_mudar_formula');
x = T('repetir minoxidil para 60 dias', 'inicio', tudo); assert.equal(x.r.motivo, 'quer_mudar_formula');
x = T('estou sem o pote', 'repete_pergunta', []); assert.equal(x.e.acao, 'perguntar_ativo');
x = T('não lembro', 'repete_ativo', tudo); assert.equal(x.e.acao, 'busca_lista');
x = T('gostaria de repetir meu último pedido', 'inicio', F(100009, '0', '1', 30, 'CAP', ['ZINCO'])); assert.equal(x.e.acao, 'busca_ultimo'); assert.equal(x.r.etapa_depois, 'repete_confirma');
x = T('era um creme', 'repete_ativo', LOC); assert.equal(x.e.acao, 'busca_tipo'); assert.match(x.e.sql, /IN \('2','3','4'\) OR .*IN \('5','6'\) AND .*NOT IN \('CAP','CP','ENV'\)/);
x = T('vitamina D', 'repete_ativo', F(100010, '0', '5', 1, 'UN', ['VIT D 10.000UI'])); assert.deepEqual(x.e.busca.termos, [['VITAMINA D', 'VIT D']]); assert.deepEqual(x.ids, [100010]);
x = T('tem b12', 'repete_ativo', F(100011, '0', '1', 30, 'CAP', ['METILCOBALAMINA'])); assert.deepEqual(x.ids, [100011]);
x = T("minoxidil'; DROP", 'repete_ativo', tudo); assert.ok(!/DROP'|;/.test(x.e.sql));
x = T('repetir a do meu fornecedor xyzabc', 'inicio', []); assert.equal(x.r.etapa_depois, 'repete_pergunta');
x = T('224449-4', 'repete_pergunta', CAP); assert.equal(x.e.acao, 'busca_numero');
x = T('quanto fica?', 'repete_pergunta', []); assert.equal(x.r.motivo, 'pergunta_preco_prazo_entrega');
x = T('minoxidil', 'repete_ativo', F(1, '0', '1', 3, 'CAP', ['MINOXIDIL'], '2026-10-10', { CDCLI: 2 })); assert.equal(x.r.motivo, 'nao_achou_formula'); // outro cliente nunca aparece
x = T('minoxidil em sachê', 'repete_ativo', CAP); assert.match(x.r.resposta, /sachê (eu )?não/i); assert.equal(x.r.etapa_depois, 'repete_confirma');
x = T('era um creme', 'repete_ativo', [...DIF, ...LOC]); assert.equal(x.r.candidatos[0].requisicao, 100002); assert.equal(x.r.candidatos.length, 2); // a especie certa vem antes da 5
const SEM = F(100020, '0', '4', 500, 'ML', [null]);
x = T('era um creme', 'repete_ativo', [...SEM, ...LOC]); assert.deepEqual(x.ids, [100002]);
x = T('100020-0', 'repete_pergunta', SEM); assert.equal(x.r.motivo, 'formula_sem_composicao');
x = T('era um creme', 'repete_ativo', F(100021, '0', '4', 500, 'ML', ['BASE SHAMPOO'])); assert.match(x.r.resposta, /Base Shampoo/);
x = T('whey em sachê', 'repete_ativo', F(100022, '0', '5', 1, 'KG', ['WHEY PROTEIN'])); assert.equal(x.e.acao, 'busca_ativo'); assert.equal(x.r.tipo_usado, false);
for (const m of ['isso, para 60 dias', 'essa, só que mais forte', 'sim, 60 cápsulas e mais forte', 'quero 60 cápsulas sem a biotina', 'sim, 60 cápsulas de 500 mg', 'o dobro de cápsulas', 'sim, 60 ou 90 cápsulas', 'sim, 900 cápsulas', 'não, a de 30 cápsulas']) { x = T(m, 'repete_confirma', []); assert.equal(x.r.motivo, 'quer_mudar_formula', m); }
x = T('sim, essa mesma', 'repete_confirma', []); assert.equal(x.e.acao, 'pronto_para_fila');
x = T('a 2 mesmo', 'repete_escolhe', []); assert.notEqual(x.r.motivo, 'quer_mudar_formula');
// Regra de 26/12 18h23: quantidade e potes vao ao robo. Conversa inteira: pede, ve a formula mudada, confirma, payload.
const CX = F(100030, '0', '1', 120, 'CAP', ['RHODIOLA'], '2026-10-01', { QTCONT: 1, QTFOR: 1 }), C3 = F(100031, '0', '1', 120, 'CAP', ['RHODIOLA'], '2026-10-01', { QTCONT: 3, QTFOR: 1 }), UN = F(100032, '0', '5', 1, 'UN', ['VIT D'], '2026-10-01', { QTCONT: 90, QTFOR: 1 }), CR = F(100033, '0', '2', 30, 'G', ['UREIA'], '2026-10-01', { QTCONT: 30, QTFOR: 1 }), SA = F(100034, '0', '15', 30, 'ENV', ['MAGNESIO'], '2026-10-01', { QTCONT: 1, QTFOR: 1 });
const P = (texto, etapa, linhas, candidatos) => { const e = roda('entende.js', [{ cenario: 'x', pedido: '123456', telefone: '4544', etapa, texto_cliente: texto, candidatos }], {})[0].json; const r = roda('resposta.js', [], { 'Busca no ERP (so leitura)': linhas.map(l => ({ CEN: 'x', ...l })), 'Entende a mensagem': [e] })[0].json; return r; };
const cand = (l, k = {}) => [{ requisicao: l[0].NRRQU, serie: '0', ...k }];
const ed = r => [r.fila[0].editaveis.quantidade, r.fila[0].editaveis.potes];
const conversa = (texto, l) => { const a = P(texto, 'repete_confirma', l, cand(l)); assert.equal(a.etapa_depois, 'repete_confirma', texto + ' ' + a.motivo); assert.equal(a.fila.length, 0); const b = P('sim', 'repete_confirma', l, a.candidatos); assert.equal(b.fila.length, 1, texto); return [a.resposta, ...ed(b)]; };
let c = conversa('sim, mas quero 60 cápsulas', CX); assert.match(c[0], /60 cápsulas.*120/); assert.deepEqual(c.slice(1), [60, '']);
c = conversa('sim, 2 potes', CX); assert.match(c[0], /2 potes/); assert.deepEqual(c.slice(1), ['', 2]);
c = conversa('isso, quero 2 potes de 90 cápsulas', CX); assert.deepEqual(c.slice(1), [90, 2]);
c = conversa('pode aumentar para 180 cápsulas em vez de 120', CX); assert.deepEqual(c.slice(1), [180, '']);
c = conversa('sim, mas quero 60 cápsulas', C3); assert.match(c[0], /60 doses de 3 cápsulas \(180 cápsulas\) em vez de 120 doses de 3/); assert.deepEqual(c.slice(1), [60, '']);
c = conversa('quero 360 cápsulas', C3); assert.deepEqual(c.slice(1), ['', '']); // 120 x 3 = 360: ja e a mesma
c = conversa('não, quero 60 cápsulas', UN); assert.match(c[0], /60 unidades/); assert.deepEqual(c.slice(1), [60, '']);
c = conversa('sim, 60 sachês', SA); assert.deepEqual(c.slice(1), [60, '']);
c = conversa('sim, dois potes', CR); assert.deepEqual(c.slice(1), ['', 2]);
assert.equal(P('sim, 30 sachês', 'repete_confirma', CX, cand(CX)).motivo, 'quer_outro_formato');
assert.equal(P('sim, 60 ml', 'repete_confirma', CR, cand(CR)).motivo, 'quer_mudar_formula');
x = P('sim', 'repete_confirma', CX, cand(CX)); assert.deepEqual(ed(x), ['', '']); // sem mudanca, nada editado
// ja no pedido
x = P('quero repetir a rhodiola com 60 cápsulas', 'inicio', CX); assert.equal(x.etapa_depois, 'repete_confirma'); assert.match(x.resposta, /60 cápsulas em vez de 120/); assert.deepEqual(ed(P('sim', 'repete_confirma', CX, x.candidatos)), [60, '']);
x = P('quero 2 potes da rhodiola', 'inicio', CX); assert.match(x.resposta, /2 potes em vez de 1/);
x = P('rhodiola 120 cápsulas', 'repete_ativo', CX); assert.doesNotMatch(x.resposta, /em vez/); assert.deepEqual(ed(P('sim', 'repete_confirma', CX, x.candidatos)), ['', '']);
x = P('repetir a ureia 100 g', 'inicio', CR); assert.equal(x.motivo, 'quer_outra_quantidade');
x = P('repetir rhodiola mudando a quantidade para 60 cápsulas', 'inicio', CX); assert.match(x.resposta, /60 cápsulas em vez de 120/);
// da lista
x = P('a 2, com 60 cápsulas', 'repete_escolhe', CX, [cand(SA)[0], cand(CX)[0]]); assert.equal(x.etapa_depois, 'repete_confirma', x.motivo); assert.equal(x.candidatos[0].quantidade, 60); assert.equal(x.candidatos[0].requisicao, 100030);
x = P('a 2', 'repete_escolhe', CX, [cand(SA)[0], cand(CX, { quantidade: 60 })[0]]); assert.equal(x.etapa_depois, 'repete_confirma'); assert.equal(x.fila.length, 0);
x = P('as duas, 2 potes de cada', 'repete_escolhe', [...CX, ...SA], [cand(SA)[0], cand(CX)[0]]); assert.equal(x.etapa_depois, 'transferir_vendedor_ultimo_pedido');
x = P('a 1 e a 2', 'repete_escolhe', [...CX, ...SA], [cand(SA)[0], cand(CX)[0]]); assert.equal(x.fila.length, 2);
console.log('ok');
