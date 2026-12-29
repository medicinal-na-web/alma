// Quem esta com o atendimento, escolha do vendedor e o no inteiro com um Formula Certa de mentira.
const fs = require('fs'), assert = require('assert'), { escolhe, dequem } = require('./equipe.js');
const ops = ['Matheus Franco', 'Matheus Silva', 'Camila Camurci', 'Thais Santiago', 'Nathan Branco', 'Maria Amelia', 'Maria Carolina', 'Raphael Neto', 'Joao Couto', 'Junior Gonsalves', 'Giliarde Carvalho', 'Poliane Souza', 'Nicole Betiati', 'Guilherme Alves'].map((nome, i) => ({ id: 'u' + i, nome }));
const v = (h, c) => { const r = escolhe(h, ops, c); return r && r.nome + '|' + r.mostra + '|' + r.regra; };
assert.equal(v(['MATHEUS DE SOUZA FRANCO']), 'Matheus Franco|Matheus Franco|historico');
assert.equal(v(['GILIARDE FARIA CARVALHO', 'CAMILA X CAMURCI']), 'Camila Camurci|Camila|historico'); // codigo do robo e quem nao recebe sao pulados
assert.equal(v(['NICOLE BETIATI']), 'Matheus Franco|Matheus Franco|historico_ferias');
assert.equal(v(['ARILTON GONCALVES DOS SANTOS JUNIOR']), 'Joao Couto|Joao|historico_ferias');
assert.equal(v(['POLIANE SOUZA', 'THAIS SANTIAGO'], { 'Nathan Branco': 3, 'Maria Amelia': 1, 'Raphael Neto': 2 }), 'Maria Amelia|Maria Amelia|rodizio');
assert.equal(v([]), 'Nathan Branco|Nathan|rodizio'); assert.equal(escolhe([], [], {}), null);
const q = (o, m) => dequem({ atendenteId: 'r', atendenteNome: 'Ricardo X', status: 2, ...o }, (o || {}).sn || '', { dono: '', robos: ['ricardo'], ...m });
assert.equal(q({}), ''); assert.equal(q({ atendenteId: null, atendenteNome: null, status: 1 }), ''); assert.equal(q({ atendenteId: 'z', atendenteNome: 'Camila' }), 'outra_pessoa_assumiu');
assert.equal(q({ atendenteId: 'z', atendenteNome: 'Camila' }, { dono: 'z' }), ''); assert.equal(q({ status: 3 }), 'atendimento_finalizado');
assert.equal(q({ status: 8, sn: 'Pagamento 1' }), ''); assert.equal(q({ status: 8, sn: 'Triagem' }), ''); assert.equal(q({ status: 8, sn: 'Em negociação' }), 'status_mudou'); assert.equal(q({ status: 8, sn: 'Encerrado' }, { pago: true }), '');
assert.equal(q({ atendenteId: 'z', atendenteNome: 'Camila' }, { pago: true }), 'outra_pessoa_assumiu');
const cod = fs.readFileSync(__dirname + '/equipe.js', 'utf8') + '\n' + fs.readFileSync(__dirname + '/equipe_fim.js', 'utf8').replace('espera = ms => new Promise(r => setTimeout(r, ms))', 'espera = async () => {}');
const AF = Object.getPrototypeOf(async function () {}).constructor;
async function roda(m, at, o = {}) {
  const chamadas = [], fc = { httpRequest: async r => { chamadas.push(r.method + ' ' + r.url.replace(/.*\/api\//, '')); if (o.cai) throw Error('x');
    if (/Configuracao/.test(r.url)) return { resultado: [{ id: 's2', descricao: 'Em Atendimento', tipoStatus: 2 }, { id: 's3', descricao: 'Finalizado', tipoStatus: 3 }] };
    if (/listar/.test(r.url)) return { resultado: { data: at ? [{ id: 'A', numeroAtendimento: '0031-10', telefoneCliente: '84014544', atendenteId: 'r', atendenteNome: 'Ricardo', status: 2, statusAtendimentoId: 's2', ...at }] : [] } };
    if (/operadores/.test(r.url)) return { resultado: ops }; return { statusCode: /transfere/.test(r.url) && o.nega ? 400 : 200, body: { sucesso: true } }; } };
  const N = { Preparar: { recusa: '', robos: ['ricardo'], dono: '', pedido: '10', ...m }, 'Pausa e historico': { em_pausa: false, historico: ['CAMILA CAMURCI'], rodizio: {}, ...o.base }, Login: { body: { access_token: 't' } } };
  const r = await new AF('$', 'module', cod).call({ helpers: fc }, n => ({ first: () => ({ json: N[n] }) }), undefined); return { ...r[0].json, chamadas: chamadas.filter(c => /^PUT/.test(c)).length };
}
(async () => {
  let r = await roda({ passo: 'conferir' }, {}); assert(r.ok && !r.humano && r.vendedor_mostra === 'Camila' && r.dono === 'r' && r.chamadas === 0);
  r = await roda({ passo: 'conferir' }, { atendenteId: 'z', atendenteNome: 'Joao Couto' }); assert(r.humano && r.motivo === 'outra_pessoa_assumiu');
  r = await roda({ passo: 'passar', vendedor_id: 'u4' }, {}); assert.equal(r.motivo, 'travado_sem_ok'); assert.equal(r.chamadas, 0);
  r = await roda({ passo: 'passar', vendedor_id: 'u4', pode_passar: true }, {}); assert.equal(r.motivo, 'passado'); assert.equal(r.vendedor_nome, 'Nathan Branco'); assert.equal(r.chamadas, 2);
  r = await roda({ passo: 'passar', pode_passar: true }, { atendenteId: 'z', atendenteNome: 'Joao Couto' }); assert(r.humano && r.chamadas === 0); // nunca tira de quem assumiu
  r = await roda({ passo: 'passar', pode_passar: true }, {}, { nega: true }); assert(!r.ok && r.chamadas === 2);
  r = await roda({ passo: 'conferir' }, null); assert.equal(r.motivo, 'atendimento_nao_encontrado'); r = await roda({ passo: 'conferir' }, {}, { cai: true }); assert.equal(r.motivo, 'fc_falhou');
  r = await roda({ passo: 'conferir' }, {}, { base: { em_pausa: true } }); assert.equal(r.motivo, 'fc_em_pausa'); r = await roda({ passo: 'conferir', recusa: 'so_pedido_de_teste' }, {}); assert(!r.ok);
  console.log('equipe ok');
})();
