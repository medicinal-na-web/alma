// ALMA - Escolhe vendedor e passagem (NAO ENVIA). 30/12, pedido da conversa "Criar robo para repetir formulas" (Ricardo 30/12 10h46:
// depois da repeticao paga, "se for pedido, escalar para vendedor (dispara fluxo monica1 sem apresentacao)").
// Mesmas regras de destino do Envia do a8cS 248a561f (copia; o a8cS no ar nao muda): receita/canal do Sandbox, historico so de quem esta na lista,
// pausa da Thais, ferias com substituto, apelidos, rodizio pela contagem de hoje. O texto do Sandbox NAO sai: so uma frase de passagem com o nome.
const API = 'https://api-prod-01.pharmaphusion.com.br';
const TENANT = '82b13fb5-e712-4279-bd9b-6a631ded4a9a';
const FILIAL = 8527;
const ent = $('Entrada').first().json || {};
const mont = $('Monta evento').first().json || {};
const rodCont = Object.assign({}, mont.rodizio || {});
const avisos = [];
const avisa = function (t) { avisos.push(t); };
const fim = function (o) { return [{ json: Object.assign({ teste: ent.teste === true, nrpedido: String(ent.nrpedido || ''), avisos: avisos.join('; ') }, o) }]; };
if (mont.erro) return fim({ ok: false, motivo: mont.erro });
const sres = $('Monica responde (Sandbox)').first().json || {};
let r = sres; if (r && r.body && typeof r.body === 'object' && !Array.isArray(r.body)) r = r.body; if (Array.isArray(r)) r = r[0] || {};
if (!r || r.error || !r.atendente_regra && !r.atendente_por_historico && !r.intencao) return fim({ ok: false, motivo: 'monica_falhou' });
const tok = ((($('Login FC').first().json || {}).body) || {}).access_token;
if (!tok) return fim({ ok: false, motivo: 'login_falhou' });
const H = { Authorization: 'Bearer ' + tok, tenant: TENANT, 'Content-Type': 'application/json' };
function limpa(n) { return String(n || '').replace(/\uFFFD/g, 'a').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function mesmo(a, b) { const x = limpa(a), y = limpa(b); if (!x || !y) return false; if (x === y) return true; const c = x.length <= y.length ? x : y, l = x.length <= y.length ? y : x; if (l.indexOf(c + ' ') === 0) return true; if (c.indexOf(' ') < 0) { const t = l.split(' '); return t[0] === c; } return false; }
const RECEBE_HISTORICO = ['matheus franco', 'thais santiago', 'joao couto', 'camila camurci', 'angel silva', 'nathan branco', 'maria amelia', 'raphael neto', 'guilherme',
  'maria carolina', 'nicole betiati', 'luana macelino', 'ariadine figueiredo', 'arilton goncalves', 'junior gonsalves'];
const naLista = function (n) { const t = limpa(n).split(' ').filter(Boolean); return t.length > 0 && RECEBE_HISTORICO.some(function (x) { const y = x.split(' '); return y[0] === t[0] && y.every(function (w) { return t.indexOf(w) >= 0; }); }); };
const PAUSA_HISTORICO = ['thais santiago', 'ariadine figueiredo'];
const PAUSA_RODIZIO = ['thais santiago'];
const naPausaHist = function (n) { const t = limpa(n).split(' ').filter(Boolean); return t.length > 0 && PAUSA_HISTORICO.some(function (x) { const y = x.split(' '); return y[0] === t[0] && y.every(function (w) { return t.indexOf(w) >= 0; }); }); };
const RODIZIO = ['Nathan Branco', 'Maria Amelia', 'Thais Santiago', 'Raphael Neto'].filter(function (nm) { return PAUSA_RODIZIO.indexOf(limpa(nm)) < 0; });
const APELIDOS = { 'arilton goncalves dos santos junior': 'junior gonsalves', 'arilton goncalves': 'junior gonsalves', 'arilton junior': 'junior gonsalves', 'arilton': 'junior gonsalves' };
const FERIAS = { 'maria carolina': 'camila camurci', 'nicole betiati': 'matheus franco', 'luana macelino': 'angel silva', 'ariadine figueiredo': 'thais santiago', 'junior gonsalves': 'joao couto' };
// 1) destino: receita/canal do Sandbox (planilha); 2) historico (ultimo pedido); 3) rodizio.
let regra = null, destino = null;
if ((r.atendente_regra === 'receita' || r.atendente_regra === 'canal') && r.atendente_destino) { regra = r.atendente_regra; destino = r.atendente_destino; }
else if (r.atendente_por_historico) { regra = 'historico'; destino = r.atendente_por_historico; }
if (regra === 'historico' && !naLista(destino)) { avisa('historico_fora_da_lista_' + limpa(destino).split(' ')[0]); regra = null; destino = null; }
if (regra === 'historico' && naPausaHist(destino)) { avisa('historico_pausado_' + limpa(destino).split(' ')[0]); regra = null; destino = null; }
if (!regra) {
  if (!RODIZIO.length) return fim({ ok: false, motivo: 'rodizio_vazio' });
  const cont = RODIZIO.map(function (nm) { let n = 0; Object.keys(rodCont).forEach(function (k) { if (mesmo(nm, k)) n += Number(rodCont[k]) || 0; }); return n; });
  let ix = 0; for (let q = 1; q < cont.length; q++) if (cont[q] < cont[ix]) ix = q;
  regra = 'rodizio'; destino = RODIZIO[ix];
}
let ops = [];
try { const x = await this.helpers.httpRequest({ method: 'GET', url: API + '/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT, headers: H, json: true, timeout: 15000 }); ops = (x && x.resultado) || []; }
catch (e) { return fim({ ok: false, motivo: 'operadores_falhou', regra: regra }); }
let alvo = ops.filter(function (op) { return mesmo(destino, op.nome); });
if (!alvo.length) { const td = limpa(destino).split(' '); alvo = ops.filter(function (op) { const to = limpa(op.nome).split(' '); return to.length >= 2 && to[0] === td[0] && to.every(function (t) { return td.indexOf(t) >= 0; }); }); if (alvo.length === 1) avisa('vendedor_achado_sem_nome_do_meio'); }
if (!alvo.length && APELIDOS[limpa(destino)]) { alvo = ops.filter(function (op) { return limpa(op.nome) === APELIDOS[limpa(destino)]; }); if (alvo.length === 1) avisa('vendedor_achado_por_apelido'); }
if (alvo.length !== 1) return fim({ ok: false, motivo: alvo.length ? 'vendedor_ambiguo' : 'vendedor_nao_achado_no_formula_certa', regra: regra, destino_lido: destino });
let vend = alvo[0], titular = null;
const sub = FERIAS[limpa(vend.nome)];
if (sub) {
  const alvo2 = ops.filter(function (op) { return limpa(op.nome) === sub; });
  if (alvo2.length !== 1) return fim({ ok: false, motivo: 'substituto_de_ferias_nao_achado', regra: regra });
  titular = vend.nome; vend = alvo2[0]; avisa('ferias_' + limpa(titular).split(' ')[0] + '_para_' + limpa(vend.nome).split(' ')[0]);
}
const nv = String(vend.nome || '').split(' ').filter(Boolean);
const rep = ops.filter(function (op) { return limpa(op.nome).split(' ')[0] === limpa(nv[0]); }).length > 1;
const mostra = (rep && nv.length > 1 ? nv.slice(0, 2) : nv.slice(0, 1)).join(' ');
// Frase sem saudacao nem apresentacao (a Monica ja falou com o cliente na repeticao), sem artigo/pronome (genero), sem prometer horario.
const PASSA_V = ["J\u00e1 estou passando seu atendimento para {N}, do nosso time, que vai dar sequ\u00eancia com voc\u00ea por aqui o quanto antes \ud83d\ude0a", "Encaminhei sua mensagem para {N}, que vai seguir com seu atendimento por aqui o quanto antes \ud83d\ude4c", "Passei seu atendimento para {N}, que vai dar continuidade com voc\u00ea o quanto antes \ud83d\udc9a", "Seu atendimento agora fica com {N}, que j\u00e1 recebeu sua mensagem e vai seguir com voc\u00ea o quanto antes \ud83d\ude0a", "Transferi seu atendimento para {N}, que vai te acompanhar daqui em diante. Em breve voc\u00eas seguem a conversa por aqui \u2728", "Deixei tudo com {N}, que vai cuidar da sua solicita\u00e7\u00e3o e continuar o atendimento com voc\u00ea o quanto antes \ud83d\ude0a", "Estou transferindo seu atendimento para {N}, que vai te dar sequ\u00eancia por aqui o quanto antes \ud83d\ude42", "{N} vai cuidar do seu atendimento a partir de agora e segue com voc\u00ea por aqui o quanto antes \ud83d\ude09", "Pronto! Seu pedido j\u00e1 est\u00e1 com {N}, que vai continuar a conversa com voc\u00ea o quanto antes \ud83c\udf3f", "Acabei de passar tudo para {N}, que vai te atender com todo o cuidado por aqui \ud83d\udc9b", "Quem segue com voc\u00ea daqui pra frente \u00e9 {N}, que j\u00e1 est\u00e1 com sua mensagem em m\u00e3os \ud83d\ude0a", "J\u00e1 deixei {N} por dentro da sua solicita\u00e7\u00e3o, e a conversa continua por aqui o quanto antes \ud83d\ude4f", "Combinado! Encaminhei para {N}, que vai cuidar de tudo e te responde por aqui o quanto antes \u2728", "Sua solicita\u00e7\u00e3o j\u00e1 foi para {N}, que vai te acompanhar em cada detalhe \ud83e\udd1d", "Passei sua mensagem para {N}, do nosso time, que vai dar andamento com voc\u00ea por aqui \ud83d\udc9a", "Agora \u00e9 com {N}! J\u00e1 est\u00e1 com sua mensagem e vai seguir com o atendimento o quanto antes \ud83d\ude04", "Repassei seu atendimento para {N}, que vai conversar com voc\u00ea por aqui assim que poss\u00edvel \ud83c\udf38", "{N} vai assumir seu atendimento e continuar com voc\u00ea por aqui o quanto antes \ud83d\udc99", "Deixei sua solicita\u00e7\u00e3o nas m\u00e3os de {N}, que vai te dar todo o suporte por aqui \ud83d\ude0a", "Encaminhei tudo para {N}, que vai seguir com voc\u00ea nessa conversa o quanto antes \ud83c\udf43"];
const frase = PASSA_V[Math.floor(Math.random() * PASSA_V.length)].split('{N}').join(mostra);
return fim({ ok: true, vendedor_id: vend.id, vendedor_nome: vend.nome, vendedor_titular: titular, regra: regra, frase: frase, intencao: r.intencao || null, fase: r.fase || null, regra_sandbox: r.atendente_regra || null });
