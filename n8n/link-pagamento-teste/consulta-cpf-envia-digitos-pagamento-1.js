// TESTE do link de pagamento (14/12) - so o numero do Ricardo. Consulta o CPF do cliente no Formula Certa,
// envia os 2 ultimos digitos para validacao e muda o atendimento para Pagamento 1. Nao grava o CPF.
const tok = ((($('Login').first().json || {}).body) || {}).access_token;
const API = 'https://api-prod-01.pharmaphusion.com.br';
const TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a';
const FILIAL = 8527;
const ST_TRIAGEM = { status: 8, id: '6b11641e382ec691732a7258' };
const ST_CANAL_ABERTO = { status: 8, id: '6b116b27382ec691732a7a56' };
const ST_PAGAMENTO_1 = { status: 8, id: '6ae1dfef0239f911f12f5e8e' };
const STATUS = []; for (let i = 0x60; i <= 0x7f; i++) STATUS.push('68916486e125ccdbeb12f0' + i.toString(16)); STATUS.push(ST_TRIAGEM.id, ST_CANAL_ABERTO.id, ST_PAGAMENTO_1.id);
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
const helpers = this.helpers;
// Controle de carga (regras de 06/12): 1 s entre chamadas, teto por execucao, disjuntor e registro de cada chamada.
const dorme = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const TETO = 12; let total = 0, ultimo = 0, falhou = false;
const fc = async function (dono, nome, opts) {
  if (falhou) throw new Error('fc_em_pausa');
  if (total >= TETO) throw new Error('teto_de_chamadas');
  const espera = 1000 - (Date.now() - ultimo); if (espera > 0) await dorme(espera);
  const t0 = Date.now(); let x = null, err = null;
  try { x = await helpers.httpRequest(Object.assign({}, opts, { returnFullResponse: true, ignoreHttpStatusErrors: true })); } catch (e) { err = e; }
  ultimo = Date.now(); total++;
  (dono.fc = dono.fc || []).push({ no: 'link_pagamento', ep: nome, ms: ultimo - t0, http: x ? x.statusCode : null, erro: err ? String((err && err.message) || err).slice(0, 120) : null });
  if (err || (x && x.statusCode >= 500)) { falhou = true; dono.disjuntor = true; }
  if (err) throw err;
  if (opts.returnFullResponse) return x;
  if (x.statusCode >= 400) throw new Error(nome + '_http_' + x.statusCode);
  return x.body;
};
let p = {}; try { p = JSON.parse(Buffer.from(String(tok).split('.')[1], 'base64').toString('utf8')); } catch (e) {}
const roboId = p.id, roboNome = p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || p.name || 'Robo';
const pedidos = $('Pedido de link (teste)').all().map(function (i) { return i.json; });
const saida = [];
for (const c of pedidos) {
  const o = { conversa_id: c.conversa_id, regra: 'link_pagamento', etapa: 'inicio', enviadas: 0 };
  try {
    if (!tok) throw new Error('login_falhou');
    // 1) acha o atendimento do cliente (1 dia, ate 2 paginas)
    let lista = [], cursor = null;
    for (let pg = 0; pg < 2; pg++) {
      const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: '', ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
      if (cursor) corpo.cursor = cursor;
      const r = await fc(o, 'listar', { method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 40000 });
      const d = (r && r.resultado && r.resultado.data) || [];
      lista = lista.concat(d);
      const f0 = String(c.fone_cliente || '').replace(/\D/g, '');
      if (d.some(function (a) { return String(a.dddCliente) === f0.slice(2, 4) && String(a.telefoneCliente || '').replace(/\D/g, '').slice(-8) === f0.slice(-8); })) break;
      const novo = r && r.resultado && r.resultado.cursor;
      if (!d.length || !novo || novo === cursor) break;
      cursor = novo;
    }
    const f = String(c.fone_cliente || '').replace(/\D/g, '');
    const cand = lista.filter(function (a, i) { return String(a.dddCliente) === f.slice(2, 4) && String(a.telefoneCliente || '').replace(/\D/g, '').slice(-8) === f.slice(-8) && lista.findIndex(function (b) { return b.id === a.id; }) === i; });
    const abertos = cand.filter(function (a) { return Number(a.status) !== 1; }).sort(function (a, b) { return new Date(b.dataAtualizacao) - new Date(a.dataAtualizacao); });
    o.aviso = abertos.map(function (a) { return String(a.numeroAtendimento || '') + ' st' + a.status + ' ' + String(a.dataAtualizacao || '').slice(11, 19); }).join(' | ').slice(0, 300) || null;
    if (!abertos.length) { o.motivo = 'atendimento_nao_encontrado'; throw new Error(o.motivo); }
    // Mais de um aberto: so segue se o mais recente foi atualizado nos ultimos 15 min e os outros ha mais de 5 min antes dele.
    const t0a = new Date(abertos[0].dataAtualizacao).getTime();
    if (abertos.length > 1 && !(Date.now() - t0a < 15 * 60000 && abertos.slice(1).every(function (a) { return t0a - new Date(a.dataAtualizacao).getTime() > 5 * 60000; }))) { o.motivo = 'mais_de_um_atendimento_aberto'; throw new Error(o.motivo); }
    const at = abertos[0];
    o.atendimento_id = at.id; o.numero_atendimento = String(at.numeroAtendimento || ''); o.vendedor = at.atendenteNome || null;
    if (!at.recebedorId || !at.clienteId) { o.motivo = 'atendimento_incompleto'; throw new Error(o.motivo); }
    // 2) CPF no cadastro do cliente (nao e gravado)
    const pf = await fc(o, 'perfil_cliente', { method: 'GET', url: API + '/clientes/api/cliente/obterDadosParaPerfil/' + at.clienteId + ',' + TENANT, headers: H, json: true, timeout: 20000 });
    const res = (pf && pf.resultado) || {};
    let doc = String(res.documento || '').replace(/\D/g, '');
    if (doc.length !== 11) { const d2 = (res.clienteDocumento || []).map(function (x) { return String(x.numero || '').replace(/\D/g, ''); }).filter(function (x) { return x.length === 11; }); doc = d2.length === 1 ? d2[0] : ''; }
    if (doc.length !== 11) { o.motivo = 'cpf_nao_encontrado_no_cadastro'; throw new Error(o.motivo); }
    const finais = doc.slice(-2); doc = null;
    o.etapa = 'cpf_consultado';
    // 3) mensagens
    const numEmp = String(c.numero_empresa || '').replace(/\D/g, '');
    const textos = ['Claro! Vou consultar o seu CPF no nosso cadastro para gerar o link de pagamento. Só um instante.', 'Encontrei o seu cadastro. Para confirmar: o seu CPF termina em *' + finais + '*?'];
    for (let k = 0; k < textos.length; k++) {
      if (k) await dorme(6000);
      const corpo = { Remetente: { id: at.recebedorId, identificador: numEmp, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: textos[k], tipoMensagem: 0 };
      const e = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: corpo, json: true, returnFullResponse: true, timeout: 20000 });
      if (e.statusCode !== 200 || (e.body && e.body.sucesso === false)) throw new Error('envio_falhou_' + e.statusCode);
      o.enviadas++;
    }
    o.monica_resposta = textos.map(function (t) { return t.replace('*' + finais + '*', '*XX*'); }).join('\n\n');
    o.etapa = 'digitos_enviados';
    // 4) devolve ao atendente original, se o envio tiver mudado, e muda para Pagamento 1
    if (at.atendenteId && at.atendenteId !== roboId) await fc(o, 'transfere', { method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + at.id, headers: H, body: { atendenteId: at.atendenteId, atendenteNome: at.atendenteNome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 }).catch(function () { return null; });
    const st = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: ST_PAGAMENTO_1.status, statusAtendimentoId: ST_PAGAMENTO_1.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
    if (st.statusCode !== 200 || (st.body && st.body.sucesso === false)) o.aviso = 'status_pagamento_1_falhou_' + st.statusCode; else o.aviso = null;
    o.etapa = 'pagamento_1';
  } catch (e) { o.erro = String((e && e.message) || e).slice(0, 200); }
  saida.push({ json: o });
}
return saida;
