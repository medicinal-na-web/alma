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
x = T('minoxidil 30 cápsulas', 'repete_ativo', tudo); assert.equal(x.r.motivo, 'quer_outra_quantidade');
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
for (const m of ['sim, mas quero 30 sachês', 'sim, 2 potes', 'isso, para 60 dias', 'essa, só que mais forte']) { x = T(m, 'repete_confirma', []); assert.equal(x.r.motivo, 'quer_mudar_formula', m); }
x = T('sim, essa mesma', 'repete_confirma', []); assert.equal(x.e.acao, 'pronto_para_fila');
x = T('a 2 mesmo', 'repete_escolhe', []); assert.notEqual(x.r.motivo, 'quer_mudar_formula');
console.log('ok');
