const s = $('Fase 1 - triagem e transferencia').first().json;
const tok = ((($input.first().json || {}).body) || {}).access_token;
const API = 'https://api-prod-01.pharmaphusion.com.br';
const TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a';
const FILIAL = 8527;
const out = { conversa_id: s.conversa_id, modo: s.modo, etapa: s.etapa, enviadas: s.enviadas, atendimento_id: s.atendimento_id, numero_atendimento: s.numero_atendimento, status_antes: s.status_antes, atendente_antes: s.atendente_antes, recebedor: s.recebedor, robo_nome: s.robo_nome, status_mudado: s.status_mudado, aviso_status: s.aviso_status };
const dorme = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
try {
  if (!tok) throw new Error('login_fase2_falhou');
  const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
  const STATUS = []; for (let i = 0x60; i <= 0x7f; i++) STATUS.push('68916486e125ccdbeb12f0' + i.toString(16)); STATUS.push('6b11641e382ec691732a7258');
  const helpers = this.helpers;
  const atual = async function () {
    const num = String(s.at.numero).replace(/^0031/, '');
    const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 30 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: num, ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
    const r = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 15000 });
    return ((r && r.resultado && r.resultado.data) || []).filter(function (a) { return a.id === s.at.id; })[0];
  };
  const a1 = await atual();
  if (!a1) throw new Error('atendimento_sumiu_da_busca');
  if (a1.atendenteId !== s.nicole_id) { out.responsavel_agora = a1.atendenteNome || null; throw new Error('responsavel_mudou_antes_do_vendedor'); }
  const envia = async function (texto) {
    const corpo = { Remetente: { id: s.remetente.id, identificador: s.remetente.identificador, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: s.robo_id, atendenteNome: s.robo_nome, atendimentoId: s.at.id, clienteId: s.at.clienteId, clienteNome: s.at.nomeCliente, dddCliente: s.at.dddCliente, ddiCliente: s.at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: s.at.telefoneCliente, telefoneId: s.at.telefoneId, tenantId: TENANT, texto: texto, tipoMensagem: 0 };
    const r = await helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: corpo, json: true, returnFullResponse: true, timeout: 20000 });
    if (r.statusCode !== 200 || (r.body && r.body.sucesso === false)) throw new Error('envio_vendedor_falhou_' + r.statusCode);
    out.enviadas++;
  };
  for (let i = 0; i < s.vendedor.length; i++) { if (i) await dorme(6000); await envia(s.vendedor[i]); }
  out.etapa = 'vendedor_enviado';
  const a2 = await atual();
  if (a2 && a2.atendenteId !== s.nicole_id) {
    await helpers.httpRequest({ method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + s.at.id, headers: H, body: { atendenteId: s.nicole_id, atendenteNome: s.nicole_nome, tenantId: TENANT }, json: true, timeout: 15000 });
    out.retransferido = true;
  }
  out.etapa = 'concluido';
} catch (e) {
  out.erro = String((e && e.message) || e).slice(0, 300);
}
return [{ json: out }];
