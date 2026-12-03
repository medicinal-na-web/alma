const c = $('Confere e reserva').first().json;
const tok = ((($input.first().json || {}).body) || {}).access_token;
const API = 'https://api-prod-01.pharmaphusion.com.br';
const TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a';
const FILIAL = 8527;
const REMETENTE_CONHECIDO = { '554484014719': '68917ce2a23bc34211095635' };
const VENDEDORA = 'nicole betiati';
const out = { conversa_id: c.conversa_id, modo: c.modo, etapa: 'inicio', enviadas: 0, seguir: false };
const dorme = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
try {
  if (!tok) throw new Error('login_falhou');
  let p = {};
  try { p = JSON.parse(Buffer.from(tok.split('.')[1], 'base64').toString('utf8')); } catch (e) {}
  const roboId = p.id;
  const roboNome = p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || p.name || 'Robo';
  if (!roboId) throw new Error('token_sem_id_do_robo');
  out.robo_nome = roboNome; out.robo_id = roboId;
  const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
  const blocos = String(c.monica_resposta || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
  const iv = blocos.findIndex(function (x) { return x.indexOf('[VENDEDOR]') === 0; });
  const triagem = iv < 0 ? blocos : blocos.slice(0, iv);
  const vendedor = iv < 0 ? [] : blocos.slice(iv).map(function (x) { return x.replace(/^\[VENDEDOR\]\s*/, '').trim(); }).filter(Boolean);
  if (!triagem.length && !vendedor.length) throw new Error('sem_texto_da_monica');
  out.n_triagem = triagem.length; out.n_vendedor = vendedor.length;
  const fone = String(c.fone_cliente || '').replace(/\D/g, '');
  const ddd = fone.slice(2, 4); const fim8 = fone.slice(-8);
  const STATUS = []; for (let i = 0x60; i <= 0x7f; i++) STATUS.push('68916486e125ccdbeb12f0' + i.toString(16)); STATUS.push('6b11641e382ec691732a7258');
  let cand = [], cursor = null;
  for (let pg = 0; pg < 8; pg++) {
    const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 30 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: '', ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
    if (cursor) corpo.cursor = cursor;
    const r = await this.helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 15000 });
    const d = (r && r.resultado && r.resultado.data) || [];
    cand = cand.concat(d.filter(function (a) { return String(a.dddCliente) === ddd && String(a.telefoneCliente || '').replace(/\D/g, '').slice(-8) === fim8; }));
    const novo = r && r.resultado && r.resultado.cursor;
    if (!d.length || !novo || novo === cursor) break;
    cursor = novo;
  }
  cand = cand.filter(function (a, i) { return cand.findIndex(function (b) { return b.id === a.id; }) === i; });
  out.candidatos = cand.length;
  const novos = cand.filter(function (a) { return Number(a.status) === 1; });
  if (novos.length > 1) throw new Error('mais_de_um_atendimento_novo');
  let at = novos[0];
  if (!at) at = cand.slice().sort(function (a, b) { return Date.parse(b.dataAtualizacao) - Date.parse(a.dataAtualizacao); })[0];
  if (!at) throw new Error('atendimento_nao_encontrado');
  out.atendimento_id = at.id; out.numero_atendimento = at.numeroAtendimento; out.status_antes = at.status; out.atendente_antes = at.atendenteNome || null;
  const ehOrcamentista = /^or[\u00e7c]amentista/i.test(String(at.atendenteNome || '').trim());
  out.estava_com_orcamentista = ehOrcamentista;
  if (at.atendenteId && Number(at.status) !== 1 && !ehOrcamentista && c.modo !== 'teste') throw new Error('atendimento_ja_tem_responsavel');
  const numEmp = String(c.numero_empresa || '').replace(/\D/g, '');
  const remId = at.recebedorId;
  out.recebedor = remId || null;
  if (!remId) throw new Error('atendimento_sem_recebedor');
  if (REMETENTE_CONHECIDO[numEmp] && remId !== REMETENTE_CONHECIDO[numEmp]) throw new Error('remetente_diferente_do_esperado');
  const ops = await this.helpers.httpRequest({ method: 'GET', url: API + '/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT, headers: H, json: true, timeout: 15000 });
  const alvo = ((ops && ops.resultado) || []).filter(function (o) { return String(o.nome).trim().toLowerCase() === VENDEDORA; });
  if (alvo.length !== 1) throw new Error('vendedora_nao_encontrada');
  const nic = alvo[0];
  const helpers = this.helpers;
  const envia = async function (texto) {
    const corpo = { Remetente: { id: remId, identificador: numEmp, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: texto, tipoMensagem: 0 };
    const r = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: corpo, json: true, returnFullResponse: true, timeout: 20000 });
    if (r.statusCode !== 200 || (r.body && r.body.sucesso === false)) throw new Error('envio_falhou_' + r.statusCode);
    out.enviadas++;
  };
  for (let i = 0; i < triagem.length; i++) { if (i) await dorme(6000); await envia(triagem[i]); }
  out.etapa = 'triagem_enviada';
  const t = await this.helpers.httpRequest({ method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + at.id, headers: H, body: { atendenteId: nic.id, atendenteNome: nic.nome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
  if (t.statusCode !== 200 || (t.body && t.body.sucesso === false)) throw new Error('transferencia_falhou_' + t.statusCode);
  out.etapa = 'transferido_para_nicole';
  try {
    const st = await this.helpers.httpRequest({ method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: 2, statusAtendimentoId: '68916486e125ccdbeb12f06a', manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
    out.status_mudado = st.statusCode === 200 && !(st.body && st.body.sucesso === false);
    if (!out.status_mudado) out.aviso_status = 'status_nao_mudou_' + st.statusCode;
  } catch (e) { out.status_mudado = false; out.aviso_status = 'status_nao_mudou: ' + String((e && e.message) || e).slice(0, 120); }
  out.nicole_id = nic.id; out.nicole_nome = nic.nome;
  out.vendedor = vendedor;
  out.at = { id: at.id, numero: String(at.numeroAtendimento || ''), clienteId: at.clienteId, nomeCliente: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId };
  out.remetente = { id: remId, identificador: numEmp };
  out.seguir = vendedor.length > 0;
  if (!out.seguir) out.etapa = 'concluido_sem_bloco_de_vendedor';
} catch (e) {
  out.erro = String((e && e.message) || e).slice(0, 300);
  out.seguir = false;
}
return [{ json: out }];
