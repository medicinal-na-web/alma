// Depois da pausa: confere que o atendimento continua com o vendedor, envia a mensagem no papel dele e muda o status para Em Atendimento.
const tok = ((($('Login (fase 2)').first().json || {}).body) || {}).access_token;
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
const TETO = 30; let total = 0, ultimo = 0, falhou = (($('Confere pausa').first() || {}).json || {}).pausa === true || $('Envia triagem e encaminha').all().some(function (i) { return i.json && i.json.disjuntor; });
const fc = async function (dono, nome, opts) {
  if (falhou) throw new Error('fc_em_pausa');
  if (total >= TETO) throw new Error('teto_de_chamadas');
  const espera = 1000 - (Date.now() - ultimo); if (espera > 0) await dorme(espera);
  const t0 = Date.now(); let x = null, err = null;
  try { x = await helpers.httpRequest(Object.assign({}, opts, { returnFullResponse: true, ignoreHttpStatusErrors: true })); } catch (e) { err = e; }
  ultimo = Date.now(); total++;
  (dono.fc = dono.fc || []).push({ no: 'fase2_vendedor', ep: nome, ms: ultimo - t0, http: x ? x.statusCode : null, erro: err ? String((err && err.message) || err).slice(0, 120) : null });
  if (err || (x && x.statusCode >= 500)) { falhou = true; dono.disjuntor = true; }
  if (err) throw err;
  if (opts.returnFullResponse) return x;
  if (x.statusCode >= 400) throw new Error(nome + '_http_' + x.statusCode);
  return x.body;
};
const itens = $('Tem mensagem do vendedor?').all().map(function (i) { return i.json; });
const saida = [];
for (const s of itens) {
  const o = Object.assign({}, s); delete o.ctx; o.seguir = false; o.fc = (s.fc || []).slice();
  const x = s.ctx || {};
  try {
    if (!tok) throw new Error('login_fase2_falhou');
    const num = String(x.at.numero).replace(/^0031/, '');
    const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 30 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: num, ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
    const r = await fc(o, 'listar', { method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 40000 });
    const a1 = ((r && r.resultado && r.resultado.data) || []).filter(function (a) { return a.id === x.at.id; })[0];
    if (!a1) throw new Error('atendimento_sumiu_da_busca');
    if (a1.atendenteId !== x.vendId) throw new Error('alguem_assumiu_durante_a_pausa');
    for (let k = 0; k < x.vendedor.length; k++) {
      if (k) await dorme(6000);
      const c2 = { Remetente: { id: x.at.recebedorId, identificador: x.numEmp, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: x.roboId, atendenteNome: x.roboNome, atendimentoId: x.at.id, clienteId: x.at.clienteId, clienteNome: x.at.nomeCliente, dddCliente: x.at.dddCliente, ddiCliente: x.at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: x.at.telefoneCliente, telefoneId: x.at.telefoneId, tenantId: TENANT, texto: x.vendedor[k], tipoMensagem: 0 };
      const e = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: c2, json: true, returnFullResponse: true, timeout: 20000 });
      if (e.statusCode !== 200 || (e.body && e.body.sucesso === false)) throw new Error('envio_vendedor_falhou_' + e.statusCode);
      o.enviadas = (o.enviadas || 0) + 1;
    }
    o.etapa = 'vendedor_enviado';
    const t = await fc(o, 'transfere', { method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + x.at.id, headers: H, body: { atendenteId: x.vendId, atendenteNome: x.vendNome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 }).catch(function () { return null; });
    const st = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + x.at.id, headers: H, body: { status: ST_EM_ATENDIMENTO.status, statusAtendimentoId: ST_EM_ATENDIMENTO.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
    if (st.statusCode !== 200 || (st.body && st.body.sucesso === false)) o.aviso = (o.aviso ? o.aviso + '; ' : '') + 'status_em_atendimento_falhou';
    o.etapa = 'concluido';
  } catch (e) { o.erro = String((e && e.message) || e).slice(0, 200); }
  saida.push({ json: o });
}
return saida;
