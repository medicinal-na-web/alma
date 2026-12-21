// Define o atendente responsavel sem usar o modelo.
// Ordem (Ricardo, 24/11/2026; pesos de 21/12/2026): 1) prescritor na planilha (regra aurea); 2) canal forte: regiao pelo CRM do prescritor
// (ex.: Regiao 67 (CRM/MS)) se sobrepoe a especialidade; 3) canal de especialidade ou parceria;
// 3) historico (ultimo atendimento) so quando o cliente quer repetir uma formula; 4) fila geral.
const PILOTO = ['nicole'];
const base = Object.assign({}, $('Retorno Mensagem').first().json);
let body = {};
try { body = ($('Webhook POST').first().json || {}).body || {}; } catch (e) { body = {}; }

function semAcento(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function limpa(s) { return semAcento(s).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
const FORA = new Set(['dr', 'dra', 'doutor', 'doutora', 'prof', 'jr', 'junior', 'filho', 'neto', 'de', 'da', 'do', 'dos', 'das', 'e']);
function partes(nome) { return limpa(nome).split(' ').filter(function (t) { return t && !FORA.has(t); }); }
function linhas(no) { try { return $(no).all().map(function (i) { return i.json || {}; }); } catch (e) { return []; } }
function ativo(l) { return limpa(l.ativo) === 'sim'; }

let cl = {};
try { cl = typeof base.classificacao === 'string' ? JSON.parse(base.classificacao || '{}') : (base.classificacao || {}); } catch (e) { cl = {}; }
const nomePresc = String(base.prescritor_nome || (cl.prescritor && cl.prescritor.nome) || '').trim();
const classeDoc = String(base.classe || cl.classe || '');
const DOCS = ['receita_medica', 'formula_papel', 'print_orcamento', 'print_produto_medicinal', 'print_acompanhamento_pedido'];
const PEDIDOS = ['print_orcamento', 'print_produto_medicinal', 'print_acompanhamento_pedido'];
const temDocumento = DOCS.indexOf(classeDoc) > -1;
const temPedido = PEDIDOS.indexOf(classeDoc) > -1;

const nomesPlan = linhas('Le planilha de prescritores').concat(linhas('Le planilha de canais')).map(function (l) { return String(l.atendente || '').trim(); }).filter(Boolean);
function nomeCurto(nome) {
  if (!nome) return '';
  const alvoA = limpa(nome);
  let c = '';
  for (const n of nomesPlan) { const ln = limpa(n); if (ln && (alvoA === ln || alvoA.indexOf(ln + ' ') === 0) && n.length > c.length) c = n; }
  if (!c) { const p0 = String(nome).trim().split(/\s+/)[0] || ''; c = p0.charAt(0).toUpperCase() + p0.slice(1).toLowerCase(); }
  return c;
}

// 1) prescritor da receita na planilha
let porReceita = '', detReceita = '', prescPlanilha = '';
if (nomePresc) {
  const alvo = partes(nomePresc);
  const achados = [];
  for (const l of linhas('Le planilha de prescritores')) {
    if (!ativo(l) || !l.atendente) continue;
    const p = partes(l.prescritor);
    if (!p.length || !alvo.length) continue;
    const menor = p.length <= alvo.length ? p : alvo;
    const maior = p.length <= alvo.length ? alvo : p;
    const igual = p.join(' ') === alvo.join(' ');
    const contido = menor.length >= 2 && menor[0] === maior[0] && menor.every(function (t) { return maior.indexOf(t) > -1; });
    if (igual || contido) achados.push({ l: l, igual: igual });
  }
  let escolha = achados.filter(function (a) { return a.igual; });
  if (!escolha.length) escolha = achados;
  const nomes = Array.from(new Set(escolha.map(function (a) { return String(a.l.atendente).trim(); })));
  if (nomes.length === 1) { porReceita = nomes[0]; prescPlanilha = String(escolha[0].l.prescritor); detReceita = prescPlanilha; }
  else if (nomes.length > 1) {
    const moby = escolha.filter(function (a) { return limpa(a.l.canal) === 'moby'; });
    if (moby.length === 1) { porReceita = String(moby[0].l.atendente).trim(); prescPlanilha = String(moby[0].l.prescritor); detReceita = prescPlanilha + ' (canal moby)'; }
  }
}

// 1b) prescritor da planilha citado por escrito pelo cliente, sem receita lida
let prescCitado = '';
if (!porReceita && !nomePresc) {
  const txtCli = ' ' + partes(body.Texto).join(' ') + ' ';
  const vistos = {};
  for (const l of linhas('Le planilha de prescritores')) {
    if (!ativo(l) || !l.atendente) continue;
    const p = partes(l.prescritor);
    if (p.length < 2) continue;
    if (txtCli.indexOf(' ' + p.join(' ') + ' ') > -1 || txtCli.indexOf(' ' + p[0] + ' ' + p[p.length - 1] + ' ') > -1) vistos[String(l.atendente).trim()] = String(l.prescritor);
  }
  const ks = Object.keys(vistos);
  if (ks.length === 1) { porReceita = ks[0]; prescCitado = vistos[ks[0]]; prescPlanilha = prescCitado; detReceita = prescCitado + ' (citado pelo cliente)'; }
}

// 2) parceria ou especialidade citada pelo cliente ou lida no documento
// 2a) canal forte (Ricardo, 21/12/2026): regiao pelo CRM do prescritor lido na receita; vale mais que a especialidade.
const prRec = (cl && cl.prescritor) || {};
let ufCrm = String(prRec.uf || '').trim().toUpperCase();
if (!/^[A-Z]{2}$/.test(ufCrm)) {
  const regTxt = String(prRec.registro || '') + ' ' + String(prRec.texto_original || '') + ' ' + String(base.prescritor_registro || '');
  const mUf = regTxt.toUpperCase().match(/CR[MO][\s\-\/:.]*([A-Z]{2})\b/) || regTxt.toUpperCase().match(/CR[MO][^A-Z0-9]{0,4}\d+\s*[\-\/]\s*([A-Z]{2})\b/);
  ufCrm = mUf ? mUf[1] : '';
}
let porForte = '', detForte = '';
if (ufCrm && (nomePresc || prRec.numero)) {
  for (const l of linhas('Le planilha de canais')) {
    if (!ativo(l) || !l.atendente || limpa(l.tipo) !== 'regiao') continue;
    const mC = String(l.canal || '').toUpperCase().match(/CR[MO]\s*\/\s*([A-Z]{2})/);
    if (mC && mC[1] === ufCrm) { porForte = String(l.atendente).trim(); detForte = String(l.canal); break; }
  }
}

const texto = limpa(String(body.Texto || '') + ' ' + String(base.mensagem || '') + ' ' + JSON.stringify(cl));
let porCanal = '', detCanal = '';
for (const l of linhas('Le planilha de canais')) {
  if (!ativo(l) || !l.atendente || limpa(l.tipo) === 'regiao') continue; // regiao e canal forte, tratado acima pelo CRM
  const c = limpa(String(l.canal || '').replace(/\(.*\)/, ''));
  if (c.length < 5) continue;
  const variantes = [c, c.replace(/ll/g, 'l')];
  // especialidade de uma palavra casa pela raiz: ortopedistas -> ortoped (ortopedia, ortopedista, ortopedico)
  if (c.indexOf(' ') < 0) { const raiz = c.replace(/(istas|ista|ia)$/, ''); if (raiz.length >= 6 && raiz !== c) variantes.push(raiz); }
  if (variantes.some(function (v) { return texto.indexOf(v) > -1; })) { porCanal = String(l.atendente).trim(); detCanal = String(l.canal); break; }
}

// 3) historico do cliente: so vale para repetir formula (ou acompanhar pedido, tratado no aviso)
const hist = linhas('Historico do cliente').filter(function (h) { return h.cdfunre != null; });
let detHistorico = '', ultimoNome = '';
if (hist.length) {
  detHistorico = hist.map(function (h) { return String(h.nome || h.cdfunre) + ' x' + h.atendimentos; }).join('; ');
  const ord = hist.slice().sort(function (a, b) { return new Date(b.ultimo).getTime() - new Date(a.ultimo).getTime(); });
  ultimoNome = String(ord[0].nome || hist[0].nome || '').trim();
}
const txtCli0 = ' ' + limpa(body.Texto) + ' ';
const REPETE = ['repetir', 'repeticao', 'repete', 'repor', 'reposicao', 'refazer', 'recompra', 'novamente', 'de novo', 'mesma formula', 'mesmo pedido', 'mesma receita', 'mesmo produto', 'igual ao ultimo', 'igual a ultima', 'igual ao anterior', 'ultimo pedido', 'pedido anterior', 'manipular outra vez'];
const repeticao = temPedido || REPETE.some(function (r) { return txtCli0.indexOf(' ' + r + ' ') > -1; });
const porHistorico = (repeticao && ultimoNome) ? ultimoNome : '';

let atendente = '', regra = 'fila_geral', detalhe = '';
if (porReceita) { atendente = porReceita; regra = 'receita'; detalhe = detReceita; }
else if (porForte) { atendente = porForte; regra = 'canal'; detalhe = detForte; }
else if (porCanal) { atendente = porCanal; regra = 'canal'; detalhe = detCanal; }
else if (porHistorico) { atendente = porHistorico; regra = 'historico'; detalhe = 'repeticao de formula; ultimo atendimento: ' + ultimoNome + ' (' + detHistorico + ')'; }

const primeiro = partes(atendente)[0] || '';
const piloto = PILOTO.indexOf(primeiro) > -1;

base.atendente_destino = atendente;
base.atendente_regra = regra;
base.atendente_detalhe = detalhe;
base.atendente_por_receita = porReceita;
base.atendente_por_historico = ultimoNome;
base.atendente_por_canal = porForte || porCanal;
base.prescritor_uf_crm = ufCrm;
base.atendente_ultimo = ultimoNome;
base.repeticao = repeticao;
base.prescritor_lido = nomePresc || prescCitado;
base.piloto = piloto;

// Fase: o vendedor so e confirmado com receita ou pedido em maos, ou prescritor da planilha citado.
const confirmado = !!atendente && (regra === 'receita' || (regra === 'canal' && temDocumento) || (regra === 'historico' && temPedido));
const curto = nomeCurto(atendente);
const curtoUltimo = nomeCurto(ultimoNome);
let motivo = '';
if (regra === 'receita') motivo = 'o prescritor ' + prescPlanilha + ' tem um canal exclusivo de atendimento na Medicinal, com este vendedor';
else if (regra === 'canal' && porForte && atendente === porForte && detalhe === detForte) motivo = 'o medico da sua receita e de uma regiao que tem um canal especifico de atendimento na Medicinal, com este vendedor';
else if (regra === 'canal') motivo = 'a especialidade ou parceria "' + detCanal + '" tem um canal especifico de atendimento, com este vendedor';
else if (regra === 'historico') motivo = 'este vendedor foi quem atendeu os ultimos pedidos deste cliente';
base.fase = confirmado ? 'vendedor' : 'triagem';
base.vendedor_nome = confirmado ? curto : '';
base.vendedor_motivo = confirmado ? motivo : '';

// Variacao das palavras (Ricardo, 25/11/2026): o fluxo sorteia a saudacao e o jeito de dizer o encaminhamento.
function sorteia(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
let hora = 12;
try { hora = parseInt(new Date((Number(body.Time) || Date.now() / 1000) * 1000).toLocaleString('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }), 10); } catch (e) { hora = 12; }
const per = hora < 12 ? { p: 'Bom dia', d: 'um excelente dia' } : (hora < 18 ? { p: 'Boa tarde', d: 'uma excelente tarde' } : { p: 'Boa noite', d: 'uma excelente noite' });
let nomeCli = '';
const brutoCli = String(body.ClienteNome || '').trim();
const tok = brutoCli.split(/\s+/).filter(function (t) { return ['dr', 'dra', 'sr', 'sra', 'dr.', 'dra.'].indexOf(t.toLowerCase()) < 0; })[0] || '';
if (/^[A-Za-zÀ-ÿ]{3,14}$/.test(tok) && /[aeiouAEIOUÀ-ÿ]/.test(tok) && !(tok === tok.toUpperCase() && tok.length <= 4) && (brutoCli.indexOf(' ') > -1 || /^[A-ZÀ-Ý]/.test(tok))) nomeCli = tok.charAt(0).toUpperCase() + tok.slice(1).toLowerCase();
const N = nomeCli ? ', ' + nomeCli : '';
const saudacao = sorteia([
  per.p + N + '! Tudo bem?',
  per.p + N + '! Como você está?',
  'Oi' + N + ', ' + per.p.toLowerCase() + '! Que você tenha ' + per.d + '!',
  per.p + N + '! Começo desejando ' + per.d + ' para você.',
  'Olá' + N + '! ' + per.p + ', tudo bem por aí?',
  per.p + N + '! Que bom falar com você.',
  'Oi' + N + '! ' + per.p + ', espero que esteja tudo bem com você.',
  per.p + N + '! Que bom ter você aqui na Medicinal.',
  'Olá' + N + ', ' + per.p.toLowerCase() + '! Desejo ' + per.d + ' para você.',
  'Oi' + N + ', tudo bem? ' + per.p + '!',
  per.p + N + '! É um prazer falar com você.',
  'Olá' + N + '! ' + per.p + ', como vai?'
]);
const jeito = sorteia([
  'já deixei seu atendimento com X', 'quem vai cuidar do seu pedido é X', 'passei sua solicitação para X', 'seu atendimento segue agora com X',
  'X vai dar continuidade ao seu atendimento', 'já encaminhei tudo para X', 'coloquei você em contato com X', 'X assume seu atendimento a partir de agora',
  'direcionei seu pedido para X', 'a partir de agora você fala com X', 'X vai te atender em seguida', 'deixei tudo certo para X seguir com você'
]);
const estilo = '\n[SAUDACAO] Se esta for a primeira resposta do atendimento, o primeiro bloco é esta saudação, sozinha: "' + saudacao + '"'
  + '\n[JEITO DE ENCAMINHAR] Se nesta resposta você for dizer que encaminhou o atendimento, use esta forma (X é o vendedor, com o artigo certo, ou "a equipe responsável"): "' + jeito + '". Não use as frases dos exemplos.';
base.saudacao_sorteada = saudacao;
const usoHistorico = ultimoNome
  ? '\n[ULTIMO ATENDIMENTO] ' + ultimoNome + ' (uso interno; primeiro nome: ' + curtoUltimo + '). O historico so serve em dois casos. (a) O cliente quer REPETIR uma formula: se ele ainda nao disse qual, pergunte qual formula quer repetir, sem citar vendedor; depois que ele disser qual (ou mandar o rotulo ou o pedido), faca a passagem da secao 0.0 para ' + curtoUltimo + ', com o motivo de que foi quem atendeu os ultimos pedidos dele. (b) O cliente quer ACOMPANHAR um pedido ja feito: siga a etapa J, sem citar o nome. Nos dois casos emita [[ATENDENTE: ' + ultimoNome + ']]. Em pedido novo, nao use o historico.'
  : '';
let aviso = '';
if (confirmado) {
  aviso = '[FASE] vendedor. [VENDEDOR RESPONSAVEL] ' + curto + '. [MOTIVO] ' + motivo + '. Se a passagem da secao 0.0 ainda nao foi feita neste atendimento, faca agora, uma unica vez, dizendo o motivo ao cliente e chamando o vendedor exatamente de "' + curto + '"; depois fale como o vendedor.'
    + '\n[ATENDENTE RESPONSAVEL] ' + atendente + ' (definido pelo sistema). Nao consulte nenhuma ferramenta para descobrir o atendente. Emita [[ATENDENTE: ' + atendente + ']].';
} else if (atendente && regra === 'canal') {
  aviso = '[FASE] triagem. O vendedor ainda NAO esta confirmado: nao chegou receita nem pedido nesta mensagem. Nao cite nenhum nome de vendedor ou consultora ao cliente, salvo se a passagem da secao 0.0 ja foi feita neste mesmo atendimento.'
    + '\n[ATENDENTE RESPONSAVEL] ' + atendente + ' (provavel, pela regra canal; uso interno). Nao consulte nenhuma ferramenta para descobrir o atendente. Emita [[ATENDENTE: ' + atendente + ']] apenas no marcador e nunca cite esse nome ao cliente nesta fase.'
    + usoHistorico;
} else {
  aviso = '[FASE] triagem. Nenhum vendedor confirmado pelo sistema. Nao cite nome de vendedor ou consultora ao cliente, salvo nos casos descritos abaixo ou se a passagem da secao 0.0 ja foi feita neste mesmo atendimento. Nao consulte nenhuma ferramenta para descobrir o atendente.'
    + (repeticao && ultimoNome ? '\n[REPETICAO] O cliente parece querer repetir uma formula.' : '')
    + usoHistorico;
}
base.mensagem = String(base.mensagem || '') + '\n\n' + aviso + estilo;
return [{ json: base, pairedItem: { item: 0 } }];

