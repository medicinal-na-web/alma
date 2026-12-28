// MONAREPETE 2 - le os 2 ultimos digitos do CPF do cadastro (passo ler_cpf) ou poe o atendimento em Pagamento 1 (passo pagamento_1).
// NAO envia mensagem. Pagamento 1 faz o Pipao gerar e enviar o link: por isso a trava. O CPF inteiro nunca sai deste no.
const PODE_MUDAR = $('Preparar').first().json.pode_mudar === true; // a trava fica no no Preparar
const TESTE = '84014544'; // so o numero de teste dele
const API = 'https://api-prod-01.pharmaphusion.com.br', TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a', FILIAL = 8527, PAGAMENTO_1 = '6ae1dfef0239f911f12f5e8e';
const m = $('Preparar').first().json, pz = $('Pausa do Formula Certa').first().json || {}, helpers = this.helpers;
const sai = (ok, motivo, o = {}) => [{ json: { passo: m.passo, pedido: m.pedido, ok, motivo, ...o } }];
if (m.recusa) return sai(false, m.recusa);
if (pz.em_pausa !== false) return sai(false, 'fc_em_pausa');
const tok = ((($('Login').first().json || {}).body) || {}).access_token;
if (!tok) return sai(false, 'login_falhou');
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
const dig = v => String(v || '').replace(/[^0-9]/g, ''), espera = ms => new Promise(r => setTimeout(r, ms));
const get = u => helpers.httpRequest({ method: 'GET', url: API + u, headers: H, json: true, timeout: 10000 });
try {
  const c = await get('/atendimentos/api/ConfiguracaoStatusAtendimento/todos/' + FILIAL + ',' + TENANT);
  let st = (c && c.resultado) || c || []; if (st && st.data) st = st.data;
  st = (Array.isArray(st) ? st : []).map(x => ({ id: String(x.id), n: String(x.descricao || x.nome || x.nomeStatus || x.titulo || ''), t: Number(x.tipoStatus || x.tipoStatusAtendimento || x.tipo || x.status) || 0 }));
  if (!st.length) return sai(false, 'status_falhou');
  await espera(1000);
  const l = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, json: true, timeout: 12000, body: { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 10 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: m.pedido, ordenacaoAscendente: false, statusIds: st.map(x => x.id), tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [...new Set(st.map(x => x.t).filter(Boolean))] } });
  const ats = ((l && l.resultado && l.resultado.data) || []).filter(a => dig(a.numeroAtendimento).slice(-m.pedido.length) === m.pedido && dig(a.telefoneCliente).slice(-8) === TESTE);
  if (ats.length !== 1) return sai(false, 'atendimento_nao_encontrado');
  const at = ats[0], tipo = Number(at.status);
  await espera(1000);
  if (m.passo === 'ler_cpf') {
    const p = await get('/clientes/api/cliente/obterDadosParaPerfil/' + at.clienteId + ',' + TENANT), r = (p && p.resultado) || {};
    let doc = dig(r.documento);
    if (doc.length !== 11) { const d = [...new Set((r.clienteDocumento || []).map(x => dig(x.numero)).filter(x => x.length === 11))]; doc = d.length === 1 ? d[0] : ''; }
    return sai(true, doc ? 'cpf_no_cadastro' : 'sem_cpf', { finais: doc ? doc.slice(-2) : null, status_tipo: tipo, lista: st.map(x => x.t + '=' + x.n).join('; '), campos: Object.keys(at).filter(k => /status/i.test(k)).join(',') });
  }
  // So a partir de Em Atendimento (2) ou de Aguardando Confirmacao, que e como o robo deixa depois de enviar. Outro status = alguem mexeu, fica com o vendedor.
  const nome = (st.find(x => x.id === String(at.statusAtendimentoId || at.statusId || '')) || (st.filter(x => x.t === tipo).length === 1 ? st.find(x => x.t === tipo) : {})).n || '';
  if (tipo !== 2 && !/^aguardando confirma/i.test(nome)) return sai(false, 'status_nao_em_atendimento', { status_tipo: tipo });
  if (!PODE_MUDAR) return sai(false, 'travado_sem_ok', { status_tipo: tipo });
  const s = await helpers.httpRequest({ method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 12000, body: { status: 8, statusAtendimentoId: PAGAMENTO_1, manterAtendente: true, tenantId: TENANT } });
  const certo = s.statusCode === 200 && !(s.body && s.body.sucesso === false);
  return sai(certo, certo ? 'em_pagamento_1' : 'fc_recusou_' + s.statusCode);
} catch (e) { return sai(false, 'fc_falhou'); }
