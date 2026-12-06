// Le a resposta da Monica (Sandbox), envia a mensagem da triagem e encaminha: vendedor identificado -> transfere (status segue Triagem);
// sem vendedor -> status Canal Aberto. Em caso de duvida nao envia nada e relata.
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
const TETO = 30; let total = 0, ultimo = 0, falhou = $('Acha atendimento e marca Triagem').all().some(function (i) { return i.json && i.json.disjuntor; });
const fc = async function (dono, nome, opts) {
  if (falhou) throw new Error('fc_em_pausa');
  if (total >= TETO) throw new Error('teto_de_chamadas');
  const espera = 1000 - (Date.now() - ultimo); if (espera > 0) await dorme(espera);
  const t0 = Date.now(); let x = null, err = null;
  try { x = await helpers.httpRequest(Object.assign({}, opts, { returnFullResponse: true, ignoreHttpStatusErrors: true })); } catch (e) { err = e; }
  ultimo = Date.now(); total++;
  (dono.fc = dono.fc || []).push({ no: 'fase1_triagem', ep: nome, ms: ultimo - t0, http: x ? x.statusCode : null, erro: err ? String((err && err.message) || err).slice(0, 120) : null });
  if (err || (x && x.statusCode >= 500)) { falhou = true; dono.disjuntor = true; }
  if (err) throw err;
  if (opts.returnFullResponse) return x;
  if (x.statusCode >= 400) throw new Error(nome + '_http_' + x.statusCode);
  return x.body;
};
const prep = $('Atendimento pronto?').all();
const res = $input.all();
function limpa(n) { return String(n || '').replace(/�/g, 'a').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function mesmo(a, b) { const x = limpa(a), y = limpa(b); if (!x || !y) return false; if (x === y) return true; const c = x.length <= y.length ? x : y, l = x.length <= y.length ? y : x; if (l.indexOf(c + ' ') === 0) return true; if (c.indexOf(' ') < 0) { const t = l.split(' '); return t[0] === c; } return false; }
let p = {}; try { p = JSON.parse(Buffer.from(String(tok).split('.')[1], 'base64').toString('utf8')); } catch (e) {}
const roboId = p.id, roboNome = p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || p.name || 'Robo';
let ops = null;
const saida = [];
for (let i = 0; i < res.length; i++) {
  const r = res[i].json || {};
  let idx = i; const pi = res[i].pairedItem;
  if (Array.isArray(pi) && pi[0] && typeof pi[0].item === 'number') idx = pi[0].item; else if (pi && typeof pi.item === 'number') idx = pi.item;
  const c = (prep[idx] && prep[idx].json) || {};
  const o = { conversa_id: c.conversa_id, atendimento_id: c.atendimento_id, numero_atendimento: c.numero_atendimento, etapa: c.etapa, enviadas: 0, seguir: false, fc: (c.fc || []).slice() };
  try {
    if (!tok) throw new Error('login_falhou');
    if (r.error) throw new Error('monica_falhou');
    const ms = Array.isArray(r.mensagens) ? r.mensagens.filter(function (m) { return m && m.texto; }) : [];
    if (!ms.length) throw new Error('monica_sem_resposta');
    o.monica_resposta = ms.map(function (m) { return (Number(m.atraso_segundos) >= 60 ? '[VENDEDOR] ' : '') + String(m.texto).trim(); }).join('\n\n').slice(0, 4000);
    o.regra = r.atendente_regra || null; o.destino = r.atendente_destino || null;
    if (r.atendente_regra == null) throw new Error('monica_sem_classificacao');
    const iv = ms.findIndex(function (m) { return Number(m.atraso_segundos) >= 60; });
    const triagem = (iv < 0 ? ms : ms.slice(0, iv)).map(function (m) { return String(m.texto).trim(); });
    const vendedor = iv < 0 ? [] : ms.slice(iv).map(function (m) { return String(m.texto).trim(); });
    if (!triagem.length) throw new Error('monica_sem_mensagem_de_triagem');
    const identificado = o.regra !== 'fila_geral' && !!String(o.destino || '').trim();
    let vend = null;
    if (identificado) {
      if (!ops) { const x = await fc(o, 'operadores', { method: 'GET', url: API + '/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT, headers: H, json: true, timeout: 15000 }); ops = (x && x.resultado) || []; }
      const alvo = ops.filter(function (op) { return mesmo(o.destino, op.nome); });
      if (alvo.length !== 1) throw new Error(alvo.length ? 'vendedor_ambiguo' : 'vendedor_nao_achado_no_formula_certa');
      vend = alvo[0]; o.vendedor = vend.nome;
    }
    const at = c.at;
    const numEmp = String(c.numero_empresa || '').replace(/\D/g, '');
    const envia = async function (texto) {
      const corpo = { Remetente: { id: at.recebedorId, identificador: numEmp, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: texto, tipoMensagem: 0 };
      const x = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: corpo, json: true, returnFullResponse: true, timeout: 20000 });
      if (x.statusCode !== 200 || (x.body && x.body.sucesso === false)) throw new Error('envio_falhou_' + x.statusCode);
      o.enviadas++;
    };
    const status = async function (s) {
      const x = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: s.status, statusAtendimentoId: s.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
      return x.statusCode === 200 && !(x.body && x.body.sucesso === false);
    };
    for (let k = 0; k < triagem.length; k++) { if (k) await dorme(6000); await envia(triagem[k]); }
    o.etapa = 'triagem_enviada';
    if (!vend) {
      o.aviso = (await status(ST_CANAL_ABERTO)) ? null : 'status_canal_aberto_falhou';
      o.etapa = 'canal_aberto';
    } else {
      const t = await fc(o, 'transfere', { method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + at.id, headers: H, body: { atendenteId: vend.id, atendenteNome: vend.nome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
      if (t.statusCode !== 200 || (t.body && t.body.sucesso === false)) throw new Error('transferencia_falhou_' + t.statusCode);
      o.etapa = 'transferido';
      if (!(await status(ST_TRIAGEM))) o.aviso = 'status_triagem_apos_transferir_falhou';
      if (vendedor.length) { o.seguir = true; o.ctx = { at: at, numEmp: numEmp, roboId: roboId, roboNome: roboNome, vendId: vend.id, vendNome: vend.nome, vendedor: vendedor }; }
      else o.aviso = (o.aviso ? o.aviso + '; ' : '') + 'sem_mensagem_do_vendedor';
    }
  } catch (e) { o.erro = String((e && e.message) || e).slice(0, 200); o.seguir = false; }
  saida.push({ json: o });
}
return saida;
