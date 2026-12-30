// MONAREPETE - fim do atendimento, depois da entrada da formula. NAO envia mensagem.
// conferir: so le; humano = true se outra pessoa assumiu ou se ja foi finalizado (a Monica para). Os outros passos conferem de novo antes de mudar.
// reabrir: tira do Encerrado antes de falar, porque o envio recusa atendimento encerrado. transferir_giliarde: transfere e deixa Em Atendimento.
const m = $('Preparar').first().json, pz = $('Pausa do Formula Certa').first().json || {}, helpers = this.helpers;
const TESTE = '84014544'; // so o numero de teste dele
const API = 'https://api-prod-01.pharmaphusion.com.br', TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a', FILIAL = 8527, EM_ATENDIMENTO = '68916486e125ccdbeb12f06a', GILIARDE = 'df229bdd-8695-4eb4-aed6-18335df1167f';
const sai = (ok, motivo, o = {}) => [{ json: { passo: m.passo, pedido: m.pedido, ok, motivo, ...o } }];
if (m.recusa) return sai(false, m.recusa);
if (pz.em_pausa !== false) return sai(false, 'fc_em_pausa');
const tok = ((($('Login').first().json || {}).body) || {}).access_token;
if (!tok) return sai(false, 'login_falhou');
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
const dig = v => String(v || '').replace(/[^0-9]/g, ''), espera = ms => new Promise(r => setTimeout(r, ms));
const limpa = n => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const get = u => helpers.httpRequest({ method: 'GET', url: API + u, headers: H, json: true, timeout: 10000 });
const put = (u, body) => helpers.httpRequest({ method: 'PUT', url: API + u, headers: H, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 12000, body });
const deu = r => r.statusCode === 200 && !(r.body && r.body.sucesso === false);
try {
  const c = await get('/atendimentos/api/ConfiguracaoStatusAtendimento/todos/' + FILIAL + ',' + TENANT);
  let st = (c && c.resultado) || c || []; if (st && st.data) st = st.data;
  st = (Array.isArray(st) ? st : []).map(x => ({ id: String(x.id), n: String(x.descricao || x.nome || x.nomeStatus || x.titulo || ''), t: Number(x.tipoStatus || x.tipoStatusAtendimento || x.tipo || x.status) || 0 }));
  const ENC = st.filter(x => x.t === 8 && limpa(x.n) === 'encerrado'), FIN = st.filter(x => x.t === 3 && limpa(x.n) === 'finalizado');
  if (ENC.length !== 1 || FIN.length !== 1) return sai(false, 'status_nao_encontrado');
  await espera(1000);
  const l = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, json: true, timeout: 12000, body: { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 10 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: m.pedido, ordenacaoAscendente: false, statusIds: st.map(x => x.id), tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [...new Set(st.map(x => x.t).filter(Boolean))] } });
  const ats = ((l && l.resultado && l.resultado.data) || []).filter(a => dig(a.numeroAtendimento).slice(-m.pedido.length) === m.pedido && dig(a.telefoneCliente).slice(-8) === TESTE);
  if (ats.length !== 1) return sai(false, 'atendimento_nao_encontrado');
  const at = ats[0], dono = String(at.atendenteId || ''), tipo = Number(at.status), sid = String(at.statusAtendimentoId || at.statusId || '');
  const info = { dono, status_tipo: tipo, status_nome: (st.find(x => x.id === sid) || {}).n || '' };
  const robo = !dono || limpa(at.atendenteNome).split(/\s+/)[0] === 'monica'; // login do CRM na maquina do robo (30/12: o da Monica)
  const quem = !robo && dono !== m.dono ? 'outra_pessoa_assumiu' : tipo === 3 ? 'atendimento_finalizado' : '';
  if (m.passo === 'conferir') return sai(true, quem || 'livre', { humano: !!quem, ...info });
  if (quem) return sai(false, quem, info);
  if (!m.pode_mudar) return sai(false, 'travado_sem_ok', info);
  await espera(1000);
  const status = (tipoNovo, id) => put('/atendimentos/api/atendimento/atualizarStatus/' + at.id, { status: tipoNovo, statusAtendimentoId: id, manterAtendente: true, tenantId: TENANT });
  if (m.passo === 'transferir_giliarde') {
    const x = await get('/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT);
    const g = ((x && x.resultado) || []).find(o => String(o.id) === GILIARDE);
    if (!g) return sai(false, 'giliarde_inativo', info);
    let t; for (let k = 0; k < 2; k++) { t = await put('/atendimentos/api/atendimento/transfereAtendimento/' + at.id, { atendenteId: g.id, atendenteNome: g.nome, tenantId: TENANT }); if (deu(t)) break; await espera(3000); }
    if (!deu(t)) return sai(false, 'transferencia_recusada_' + t.statusCode, info);
    await espera(1000);
    const s = await status(2, EM_ATENDIMENTO);
    return sai(true, deu(s) ? 'passado_ao_giliarde' : 'passado_sem_mudar_status', info);
  }
  const alvo = m.passo === 'reabrir' ? [2, EM_ATENDIMENTO] : m.passo === 'status_encerrado' ? [8, ENC[0].id] : [3, FIN[0].id];
  if (sid === alvo[1]) return sai(true, 'ja_estava', info);
  const s = await status(alvo[0], alvo[1]);
  return sai(deu(s), deu(s) ? m.passo : 'fc_recusou_' + s.statusCode, info);
} catch (e) { return sai(false, 'fc_falhou'); }
