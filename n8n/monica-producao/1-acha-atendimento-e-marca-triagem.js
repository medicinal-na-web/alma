// Para cada conversa nova reservada: acha o atendimento "Novo" do cliente no Formula Certa e muda o status para Triagem.
const tok = ((($('Login (fase 1)').first().json || {}).body) || {}).access_token;
const API = 'https://api-prod-01.pharmaphusion.com.br';
const TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a';
const FILIAL = 8527;
const ST_TRIAGEM = { status: 8, id: '6b11641e382ec691732a7258' };
const ST_CANAL_ABERTO = { status: 8, id: '6b116b27382ec691732a7a56' };
const ST_EM_ATENDIMENTO = { status: 2, id: '68916486e125ccdbeb12f06a' };
const STATUS = []; for (let i = 0x60; i <= 0x7f; i++) STATUS.push('68916486e125ccdbeb12f0' + i.toString(16)); STATUS.push(ST_TRIAGEM.id, ST_CANAL_ABERTO.id);
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
const helpers = this.helpers;
// Controle de carga (regras de 06/12): 1 s entre chamadas, teto por execucao, disjuntor e registro de cada chamada.
const dorme = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const TETO = 30; let total = 0, ultimo = 0, falhou = false;
const fc = async function (dono, nome, opts) {
  if (falhou) throw new Error('fc_em_pausa');
  if (total >= TETO) throw new Error('teto_de_chamadas');
  const espera = 1000 - (Date.now() - ultimo); if (espera > 0) await dorme(espera);
  const t0 = Date.now(); let x = null, err = null;
  try { x = await helpers.httpRequest(Object.assign({}, opts, { returnFullResponse: true, ignoreHttpStatusErrors: true })); } catch (e) { err = e; }
  ultimo = Date.now(); total++;
  (dono.fc = dono.fc || []).push({ no: 'fase1_atendimento', ep: nome, ms: ultimo - t0, http: x ? x.statusCode : null, erro: err ? String((err && err.message) || err).slice(0, 120) : null });
  if (err || (x && x.statusCode >= 500)) { falhou = true; dono.disjuntor = true; }
  if (err) throw err;
  if (opts.returnFullResponse) return x;
  if (x.statusCode >= 400) throw new Error(nome + '_http_' + x.statusCode);
  return x.body;
};
const conversas = $('Conversas novas').all().map(function (i) { return i.json; });
const saida = [];
let lista = null;
async function listar(dono) {
  let todos = [], cursor = null;
  for (let pg = 0; pg < 2; pg++) {
    const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 1 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: '', ordenacaoAscendente: false, statusIds: ['68916486e125ccdbeb12f069'], tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
    if (cursor) corpo.cursor = cursor;
    const r = await fc(dono, 'listar', { method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 40000 });
    const d = (r && r.resultado && r.resultado.data) || [];
    todos = todos.concat(d);
    const novo = r && r.resultado && r.resultado.cursor;
    if (!d.length || !novo || novo === cursor) break;
    cursor = novo;
  }
  return todos;
}
for (const c of conversas) {
  const o = { conversa_id: c.conversa_id, evento: c.evento, numero_empresa: c.numero_empresa, ok: false, etapa: 'inicio', enviadas: 0 };
  try {
    if (!tok) throw new Error('login_falhou');
    if (!lista) lista = await listar(o);
    const f = String(c.fone_cliente || '').replace(/\D/g, '');
    const cand = lista.filter(function (a, i) { return String(a.dddCliente) === f.slice(2, 4) && String(a.telefoneCliente || '').replace(/\D/g, '').slice(-8) === f.slice(-8) && lista.findIndex(function (b) { return b.id === a.id; }) === i; });
    const novos = cand.filter(function (a) { return Number(a.status) === 1; });
    if (novos.length !== 1) { o.motivo = novos.length ? 'mais_de_um_atendimento_novo' : 'atendimento_novo_nao_encontrado'; throw new Error(o.motivo); }
    const at = novos[0];
    if (at.atendenteId && !/^or[çc]amentista/i.test(String(at.atendenteNome || ''))) { o.motivo = 'atendimento_ja_tem_responsavel'; throw new Error(o.motivo); }
    o.at = { id: at.id, numero: String(at.numeroAtendimento || ''), clienteId: at.clienteId, nomeCliente: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, recebedorId: at.recebedorId };
    o.atendimento_id = at.id; o.numero_atendimento = String(at.numeroAtendimento || '');
    if (!at.recebedorId) { o.motivo = 'atendimento_sem_recebedor'; throw new Error(o.motivo); }
    const st = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: ST_TRIAGEM.status, statusAtendimentoId: ST_TRIAGEM.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
    if (st.statusCode !== 200 || (st.body && st.body.sucesso === false)) { o.motivo = 'status_triagem_falhou_' + st.statusCode; throw new Error(o.motivo); }
    o.etapa = 'status_triagem'; o.ok = true;
  } catch (e) { o.motivo = o.motivo || String((e && e.message) || e).slice(0, 200); }
  saida.push({ json: o });
}
return saida;
