const lista = JSON.parse(String($('Conversas sem numero').first().json.lista || '[]'));
const tok = ((($input.first().json || {}).body) || {}).access_token;
const API = 'https://api-prod-01.pharmaphusion.com.br';
const TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a';
const FILIAL = 8527;
if (!lista.length) return [{ json: { linhas: '[]', n: 0 } }];
if (!tok) return [{ json: { linhas: '[]', n: 0, erro: 'login_falhou' } }];
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
const STATUS = []; for (let i = 0x60; i <= 0x7f; i++) STATUS.push('68916486e125ccdbeb12f0' + i.toString(16)); STATUS.push('6b11641e382ec691732a7258');
const mapa = {};
let cursor = null, lidos = 0;
for (let pg = 0; pg < 16; pg++) {
  const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 4 * 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: '', ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
  if (cursor) corpo.cursor = cursor;
  const r = await this.helpers.httpRequest({ method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 15000 });
  const d = (r && r.resultado && r.resultado.data) || [];
  lidos += d.length;
  d.forEach(function (a) {
    const k = String(a.dddCliente || '') + '|' + String(a.telefoneCliente || '').replace(/\D/g, '').slice(-8);
    (mapa[k] = mapa[k] || []).push(a);
  });
  const novo = r && r.resultado && r.resultado.cursor;
  if (!d.length || !novo || novo === cursor) break;
  cursor = novo;
}
const linhas = [];
lista.forEach(function (c) {
  const f = String(c.fone_cliente || '').replace(/\D/g, '');
  const cand = (mapa[f.slice(2, 4) + '|' + f.slice(-8)] || []).filter(function (a, i, arr) { return arr.findIndex(function (b) { return b.id === a.id; }) === i; });
  const ini = Date.parse(c.inicio_em);
  const antes = cand.filter(function (a) { return Date.parse(a.dataCriacao) <= ini + 15 * 60000; }).sort(function (a, b) { return Date.parse(b.dataCriacao) - Date.parse(a.dataCriacao); });
  const at = antes[0];
  linhas.push({ conversa_id: String(c.conversa_id), achado: !!at, atendimento_id: at ? at.id : null, numero_atendimento: at ? String(at.numeroAtendimento || '') : null, atendente_atual: at ? (at.atendenteNome || null) : null, status: at ? Number(at.status) : null, candidatos: cand.length });
});
return [{ json: { linhas: JSON.stringify(linhas), n: linhas.length, achados: linhas.filter(function (l) { return l.achado; }).length, lidos: lidos } }];
