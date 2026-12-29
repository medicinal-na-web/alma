// ----- no do n8n
const m = $('Preparar').first().json, base = $('Pausa e historico').first().json || {}, helpers = this.helpers;
const TESTE = '84014544'; // so o numero de teste dele
const API = 'https://api-prod-01.pharmaphusion.com.br', TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a', FILIAL = 8527, EM_ATENDIMENTO = '68916486e125ccdbeb12f06a';
const sai = (ok, motivo, o = {}) => [{ json: { passo: m.passo, pedido: m.pedido, ok, motivo, ...o } }];
if (m.recusa) return sai(false, m.recusa);
if (base.em_pausa !== false) return sai(false, 'fc_em_pausa');
const tok = ((($('Login').first().json || {}).body) || {}).access_token;
if (!tok) return sai(false, 'login_falhou');
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
const dig = v => String(v || '').replace(/[^0-9]/g, ''), espera = ms => new Promise(r => setTimeout(r, ms));
const get = u => helpers.httpRequest({ method: 'GET', url: API + u, headers: H, json: true, timeout: 10000 });
const put = (u, body) => helpers.httpRequest({ method: 'PUT', url: API + u, headers: H, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 12000, body });
const deu = r => r.statusCode === 200 && !(r.body && r.body.sucesso === false);
try {
  const c = await get('/atendimentos/api/ConfiguracaoStatusAtendimento/todos/' + FILIAL + ',' + TENANT);
  let st = (c && c.resultado) || c || []; if (st && st.data) st = st.data;
  st = (Array.isArray(st) ? st : []).map(x => ({ id: String(x.id), n: String(x.descricao || x.nome || x.nomeStatus || x.titulo || ''), t: Number(x.tipoStatus || x.tipoStatusAtendimento || x.tipo || x.status) || 0 }));
  if (!st.length) return sai(false, 'status_falhou');
  await espera(1000);
  const l = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, json: true, timeout: 12000, body: { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 10 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: m.pedido, ordenacaoAscendente: false, statusIds: st.map(x => x.id), tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [...new Set(st.map(x => x.t).filter(Boolean))] } });
  const ats = ((l && l.resultado && l.resultado.data) || []).filter(a => dig(a.numeroAtendimento).slice(-m.pedido.length) === m.pedido && dig(a.telefoneCliente).slice(-8) === TESTE);
  if (ats.length !== 1) return sai(false, 'atendimento_nao_encontrado');
  const at = ats[0], nome = (st.find(x => x.id === String(at.statusAtendimentoId || at.statusId || '')) || (st.filter(x => x.t === Number(at.status)).length === 1 ? st.find(x => x.t === Number(at.status)) : {})).n || '';
  const quem = dequem(at, nome, m), dono = String(at.atendenteId || '');
  if (quem) return sai(true, quem, { humano: true, dono });
  await espera(1000);
  const x = await get('/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT);
  const ops = (x && x.resultado) || [];
  // Na passagem vale o vendedor ja anunciado ao cliente. Sem ele (ou se ficou inativo), escolhe de novo.
  const v = (m.passo === 'passar' && ops.find(o => String(o.id) === m.vendedor_id)) || escolhe(base.historico || [], ops, base.rodizio || {});
  const vend = v ? { vendedor_id: String(v.id), vendedor_nome: v.nome, vendedor_mostra: v.mostra || '', vendedor_regra: v.regra || 'anunciado' } : {};
  if (m.passo === 'conferir') return sai(true, v ? 'livre' : 'livre_sem_vendedor', { humano: false, dono, ...vend });
  if (!v) return sai(false, 'sem_vendedor', { humano: false });
  if (!m.pode_passar) return sai(false, 'travado_sem_ok', { humano: false, ...vend });
  await espera(1000);
  let t; for (let k = 0; k < 2; k++) { t = await put('/atendimentos/api/atendimento/transfereAtendimento/' + at.id, { atendenteId: v.id, atendenteNome: v.nome, tenantId: TENANT }); if (deu(t)) break; await espera(3000); }
  if (!deu(t)) return sai(false, 'transferencia_recusada_' + t.statusCode, vend);
  await espera(1000);
  const s = await put('/atendimentos/api/atendimento/atualizarStatus/' + at.id, { status: 2, statusAtendimentoId: EM_ATENDIMENTO, manterAtendente: true, tenantId: TENANT });
  return sai(true, deu(s) ? 'passado' : 'passado_sem_mudar_status', vend);
} catch (e) { return sai(false, 'fc_falhou'); }
