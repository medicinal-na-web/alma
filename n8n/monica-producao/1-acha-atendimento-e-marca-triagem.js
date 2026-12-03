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
const conversas = $('Conversas novas').all().map(function (i) { return i.json; });
const saida = [];
let lista = null;
async function listar() {
  let todos = [], cursor = null;
  for (let pg = 0; pg < 6; pg++) {
    const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 3 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: '', ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
    if (cursor) corpo.cursor = cursor;
    const r = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 15000 });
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
    if (!lista) lista = await listar();
    const f = String(c.fone_cliente || '').replace(/\D/g, '');
    const cand = lista.filter(function (a, i) { return String(a.dddCliente) === f.slice(2, 4) && String(a.telefoneCliente || '').replace(/\D/g, '').slice(-8) === f.slice(-8) && lista.findIndex(function (b) { return b.id === a.id; }) === i; });
    const novos = cand.filter(function (a) { return Number(a.status) === 1; });
    if (novos.length !== 1) { o.motivo = novos.length ? 'mais_de_um_atendimento_novo' : (cand.length ? 'atendimento_nao_esta_novo' : 'atendimento_nao_encontrado'); throw new Error(o.motivo); }
    const at = novos[0];
    if (at.atendenteId && !/^or[çc]amentista/i.test(String(at.atendenteNome || ''))) { o.motivo = 'atendimento_ja_tem_responsavel'; throw new Error(o.motivo); }
    o.at = { id: at.id, numero: String(at.numeroAtendimento || ''), clienteId: at.clienteId, nomeCliente: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, recebedorId: at.recebedorId };
    o.atendimento_id = at.id; o.numero_atendimento = String(at.numeroAtendimento || '');
    if (!at.recebedorId) { o.motivo = 'atendimento_sem_recebedor'; throw new Error(o.motivo); }
    const st = await helpers.httpRequest({ method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: ST_TRIAGEM.status, statusAtendimentoId: ST_TRIAGEM.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
    if (st.statusCode !== 200 || (st.body && st.body.sucesso === false)) { o.motivo = 'status_triagem_falhou_' + st.statusCode; throw new Error(o.motivo); }
    o.etapa = 'status_triagem'; o.ok = true;
  } catch (e) { o.motivo = o.motivo || String((e && e.message) || e).slice(0, 200); }
  saida.push({ json: o });
}
return saida;
