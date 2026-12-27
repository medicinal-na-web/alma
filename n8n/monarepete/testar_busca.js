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
for (const m of ['isso, para 60 dias', 'essa, só que mais forte', 'sim, 60 cápsulas e mais forte', 'quero 60 cápsulas sem a biotina', 'sim, 60 cápsulas de 500 mg', 'o dobro de cápsulas', 'sim, 900 cápsulas', 'não, a de 30 cápsulas']) { x = T(m, 'repete_confirma', []); assert.equal(x.r.motivo, 'quer_mudar_formula', m); }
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
// Varias quantidades (Ricardo, 27/12): opcoes, payload com uma linha por opcao, escolha confirmada.
const opc = (texto, l, etapa = 'repete_confirma', k) => { const a = P(texto, etapa, l, k || cand(l)); assert.equal(a.etapa_depois, 'repete_confirma', texto + ' ' + a.motivo + ' ' + a.resposta); const b = P('sim', 'repete_confirma', l, a.candidatos); assert.equal(b.etapa_depois, b.fila.length > 1 ? 'repete_opcoes' : 'transferir_usuario_robo_em_atendimento', texto); return { a, b, e: b.fila.map(f => [f.editaveis.quantidade, f.editaveis.potes]) }; };
for (const t of ['sim, 60 e 90 cápsulas', 'quero ver de 60 e de 90 cápsulas', '60 cápsulas e 90 cápsulas', 'sim, 60 ou 90 cápsulas', 'quanto fica 60 e 90 cápsulas?', 'qual o valor de 60 e de 90 cápsulas?']) assert.deepEqual(opc(t, CX).e, [[60, ''], [90, '']], t);
assert.deepEqual(opc('30, 60 e 90 cápsulas', CX).e.length, 3);
assert.deepEqual(opc('1 ou 2 potes', CX).e, [['', ''], ['', 2]]); assert.deepEqual(opc('60 e 90 cápsulas, 2 potes', CX).e, [[60, 2], [90, 2]]);
assert.deepEqual(opc('sim, e também com 60 cápsulas', CX).e, [['', ''], [60, '']]); assert.deepEqual(opc('60 e 120 cápsulas', CX).e, [[60, ''], ['', '']]);
assert.deepEqual(opc('60 e 90 unidades', UN).e, [[60, ''], ['', '']]); assert.deepEqual(opc('30 e 60 sachês', SA).e, [['', ''], [60, '']]); assert.deepEqual(opc('1 e 2 potes', CR).e, [['', ''], ['', 2]]);
assert.deepEqual(opc('repetir a rhodiola, 60 e 90 cápsulas', CX, 'inicio').e, [[60, ''], [90, '']]); assert.deepEqual(opc('quero 60 ou 90 cápsulas da rhodiola', CX, 'repete_ativo').e, [[60, ''], [90, '']]);
x = opc('60 e 90 cápsulas', CX).a; x = P('2 potes de cada', 'repete_confirma', CX, x.candidatos); assert.deepEqual(P('sim', 'repete_confirma', CX, x.candidatos).fila.map(f => f.editaveis), [{ quantidade: 60, potes: 2 }, { quantidade: 90, potes: 2 }]);
x = opc('60 e 90 cápsulas', CX).a; x = P('só 60 cápsulas', 'repete_confirma', CX, x.candidatos); assert.deepEqual(P('sim', 'repete_confirma', CX, x.candidatos).fila.map(f => f.editaveis.quantidade), [60]);
x = P('a 2, com 60 e 90 cápsulas', 'repete_escolhe', CX, [cand(SA)[0], cand(CX)[0]]); assert.equal(x.candidatos[0].opcoes.length, 2);
x = P('a 2', 'repete_escolhe', CX, [cand(SA)[0], cand(CX, { opcoes: [{ quantidade: 60, potes: null }, { quantidade: 90, potes: null }] })[0]]); assert.equal(x.candidatos[0].opcoes.length, 2); assert.equal(x.fila.length, 0);
for (const t of ['60 e 100 ml', '1 pote de 60 e 2 potes de 90 cápsulas', '60 e 90 cápsulas mais forte', '60 e 90 cápsulas e o frete?', '30 ou 60 dias', '30, 60, 90, 120 e 180 cápsulas']) assert.equal(P(t, 'repete_confirma', CX, cand(CX)).etapa_depois, 'transferir_vendedor_ultimo_pedido', t);
assert.equal(P('60 e 90 cápsulas', 'repete_confirma', CR, cand(CR)).etapa_depois, 'transferir_vendedor_ultimo_pedido');
// a escolha
const esc = (texto, l, k, etapa = 'repete_opcoes') => P(texto, etapa, l, k);
const K = opc('60 e 90 cápsulas', CX).b.candidatos, KP = opc('1 e 2 potes', CX).b.candidatos, K3 = opc('60 e 90 cápsulas', C3).b.candidatos;
const sai = (texto, l, k, ficam) => { const a = esc(texto, l, k); assert.equal(a.etapa_depois, 'repete_escolha', texto + ' ' + a.acao + ' ' + a.motivo); const b = esc('sim', l, a.candidatos, 'repete_escolha'); assert.equal(b.etapa_depois, 'transferir_usuario_robo_em_atendimento'); assert.deepEqual(b.escolha.ficam.map(o => o.quantidade || o.potes), ficam, texto); assert.equal(b.escolha.ficam.length + b.escolha.saem.length, 2); assert.equal(b.fila.length, 0); };
for (const t of ['quero a de 60', 'a de 60 cápsulas', '60', 'opção 1', 'a primeira', 'vou querer a 1', 'fico com a de 60, por favor', 'pode ser a de 60 cápsulas']) sai(t, CX, K, [60]);
for (const t of ['a de 90', 'a segunda', '2', 'opção 2']) sai(t, CX, K, [90]);
sai('as duas', CX, K, [60, 90]); sai('a de 60 e a de 90', CX, K, [60, 90]); sai('a de 180 cápsulas', C3, K3, [60]);
sai('2 potes', CX, KP, [2]); sai('a de dois potes', CX, KP, [2]); sai('a segunda', CX, KP, [2]);
assert.equal(esc('sim', CX, K).etapa_depois, 'repete_opcoes'); assert.equal(esc('não quero a de 90', CX, K).acao, 'perguntar_escolha'); assert.equal(esc('a de 120', CX, K).acao, 'perguntar_escolha');
x = esc('sim', CX, K); assert.equal(esc('ok', CX, x.candidatos).motivo, 'escolha_nao_entendida'); // pergunta uma vez so
for (const t of ['a de 60 tem desconto?', 'quanto fica a de 90', 'nenhuma', 'a de 60 mas sem o corante', 'a mais barata']) assert.equal(esc(t, CX, K).etapa_depois, 'transferir_vendedor_ultimo_pedido', t);
x = esc('a de 60', CX, K); x = esc('não, a de 90', CX, x.candidatos, 'repete_escolha'); assert.equal(x.etapa_depois, 'repete_escolha'); assert.deepEqual(esc('isso', CX, x.candidatos, 'repete_escolha').escolha.ficam, [{ quantidade: 90, potes: '' }]);
x = esc('a de 60', CX, K); assert.equal(esc('não', CX, x.candidatos, 'repete_escolha').acao, 'perguntar_escolha'); assert.equal(esc('sim, a de 90', CX, x.candidatos, 'repete_escolha').etapa_depois, 'repete_escolha');
if (process.argv[2]) { const q = opc('60 e 90 cápsulas', C3); console.log(q.a.resposta + '\n--\n' + q.b.resposta + '\n--\n' + esc('a de 60', C3, K3).resposta); }
console.log('ok');
