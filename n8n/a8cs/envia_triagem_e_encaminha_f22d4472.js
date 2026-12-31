// Le a resposta da Monica (Sandbox), envia a mensagem da triagem e encaminha: vendedor identificado -> transfere (status segue Triagem);
// sem vendedor -> status Canal Aberto. Em caso de duvida nao envia nada e relata.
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
// 23/12 16h19 (execucao 1762112): 3 conversas na mesma rodada passaram de 60 s (limite do n8n), o no foi abortado no meio do envio e nada foi gravado.
// Orcamento de tempo: so comeca uma conversa nova se a rodada tiver gasto menos de 25 s; as outras voltam na rodada seguinte (etapa fora_do_horario, retomada normal), sem nenhuma chamada ao FC.
const T0 = Date.now(); const ORCAMENTO_MS = 25000;
// Conferencia no banco feita logo antes deste no: pausa do disjuntor, coletor em dia e se o atendente ja respondeu.
const conf = (($('Confere antes de enviar').first() || {}).json) || {};
const respondeu = conf.respondeu || {};
const rodCont = Object.assign({}, conf.rodizio || {}); // transferencias do rodizio hoje, por vendedor (vem do Confere antes de enviar)
// Controle de carga (regras de 06/12 + 21/12): 1 s entre chamadas, teto por execucao, disjuntor (erro, 5xx, 429 ou resposta acima de 10 s) e registro de cada chamada.
// forcar = true so para desfazer (devolver para Novo): permite 1 tentativa mesmo com o disjuntor aberto.
const dorme = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const TETO = 30; let total = 0, ultimo = 0, falhou = $('Acha atendimento e marca Triagem').all().some(function (i) { return i.json && i.json.disjuntor; }) || conf.pausa === true;
const fc = async function (dono, nome, opts, forcar) {
  if (falhou && !forcar) throw new Error('fc_em_pausa');
  if (total >= TETO) throw new Error('teto_de_chamadas');
  const espera = 1000 - (Date.now() - ultimo); if (espera > 0) await dorme(espera);
  const t0 = Date.now(); let x = null, err = null;
  try { x = await helpers.httpRequest(Object.assign({}, opts, { returnFullResponse: true, ignoreHttpStatusErrors: true })); } catch (e) { err = e; }
  ultimo = Date.now(); total++;
  const ms = ultimo - t0;
  (dono.fc = dono.fc || []).push({ no: 'fase1_triagem', ep: nome, ms: ms, http: x ? x.statusCode : null, erro: err ? String((err && err.message) || err).slice(0, 120) : null });
  if (err || (x && (x.statusCode >= 500 || x.statusCode === 429)) || ms > 10000) { falhou = true; dono.disjuntor = true; }
  if (err) throw err;
  if (opts.returnFullResponse) return x;
  if (x.statusCode >= 400) throw new Error(nome + '_http_' + x.statusCode);
  return x.body;
};
const ST_NOVO = { status: 1, id: '68916486e125ccdbeb12f069' };
let roboId = null; try { roboId = JSON.parse(Buffer.from(String(tok).split('.')[1], 'base64').toString('utf8')).id || null; } catch (e) {}
const avisa = function (o, t) { o.aviso = (o.aviso ? o.aviso + '; ' : '') + t; };
// Ricardo 22/12 18h12: fora do horario a Monica so manda a mensagem de inatividade (1 por conversa); o caso fica em Novo e o fluxo retoma no horario.
// Aberto: seg-sex 8h-20h, sab 8h-12h (Brasilia). Domingo e feriado: fechado (o fluxo de domingo ainda nao esta aprovado).
const INATIVIDADE = 'Oi! Recebemos sua mensagem \uD83D\uDE0A Nosso atendimento \u00e9 de segunda a sexta, das 8h \u00e0s 19h, e s\u00e1bado, das 8h \u00e0s 12h. Assim que retornarmos, seguimos com voc\u00ea por aqui.';
const FERIADOS = ['12-25', '12-26', '01-01', '01-02']; // 02/01/2027 (sabado): fechado (Ricardo 31/12 8h54) // 26/12/2026 (sabado): fechado (Ricardo 23/12 14h02)
// 23/12 (Ricardo 13h56: "amanha ate as 18"): dias com horario especial (minuto em que fecha) e textos de inatividade desses dias, com o dia de retorno (sem citar Natal).
const FECHA_ESPECIAL = { '12-24': 1080, '12-31': 1020 }; // 31/12: ate as 17h (Ricardo 31/12 8h53, "hj o expediente eh ate as 17 horas")
const TEXTO_ESPECIAL = { // Ricardo 23/12 18h10: sem citar Natal, texto aprovado igual para todos os dias
  '12-24': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta dos feriados de fim de ano, voltamos na segunda-feira, 28/12, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  '12-25': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta dos feriados de fim de ano, voltamos na segunda-feira, 28/12, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  '12-26': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta dos feriados de fim de ano, voltamos na segunda-feira, 28/12, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  '12-27': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta dos feriados de fim de ano, voltamos na segunda-feira, 28/12, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  // 31/12 (Ricardo 8h53-8h54): 31/12 ate as 17h; 01/01 e sabado 02/01 fechados; volta seg 04/01 8h. Antes das 8h de 31/12 vale o texto padrao (FECHA_ESPECIAL).
  '12-31': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta do feriado de fim de ano, voltamos na segunda-feira, 04/01, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  '01-01': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta do feriado de fim de ano, voltamos na segunda-feira, 04/01, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  '01-02': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta do feriado de fim de ano, voltamos na segunda-feira, 04/01, a partir das 8h, e seguimos com voc\u00ea por aqui.',
  '01-03': 'Oi! Recebemos sua mensagem \uD83D\uDE0A Por conta do feriado de fim de ano, voltamos na segunda-feira, 04/01, a partir das 8h, e seguimos com voc\u00ea por aqui.'
};
function hojeMD() { const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const g = function (t) { return (f.filter(function (x) { return x.type === t; })[0] || {}).value; }; return g('month') + '-' + g('day'); }
function foraDoHorario() {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date());
  const g = function (t) { return (f.filter(function (x) { return x.type === t; })[0] || {}).value; };
  const md = g('month') + '-' + g('day'); const wd = g('weekday'); const min = Number(g('hour')) * 60 + Number(g('minute'));
  if (FERIADOS.indexOf(md) >= 0 || wd === 'Sun') return true;
  if (wd === 'Sat') return !(min >= 480 && min < 720);
  if (FECHA_ESPECIAL[md]) return !(min >= 480 && min < FECHA_ESPECIAL[md]);
  return !(min >= 480 && min < 1200);
}
// 24/12 (Ricardo 10h34-10h40): a Monica CONDUZ a duvida simples sem levar ao vendedor. Ao fim de cada resposta pergunta se ha mais alguma duvida (atendimento em Triagem).
// Resolvido (nao/ok/obrigado) = despedida e transfere ao Giliarde so para avaliar (cliente nao e avisado, cartao 10h38). 2 h sem resposta (no horario) = resolvido, sem mensagem.
// Duvida que precisa de humano (ou passou de 3) = vendedor do ultimo pedido com aviso e nome (lista, ferias, pausa); sem vendedor = rodizio.
// Por ora a Monica so responde sozinha duvida de HORARIO; retirada com data agendada entra quando o dado do pedido chegar (fase B).
const LIBERA_DUVIDA_CONDUZ = true;
const MAX_DUVIDAS = 3;
const AVALIADOR = 'giliarde carvalho';
// 24/12 14h (Ricardo): "ficou mais alguma duvida" soa como encerramento; tom de continuidade, amigavel, sem ser meloso.
const PERG_MAIS = ['Se tiver algo mais em que eu possa te ajudar, é só me dizer por aqui 😊', 'Sigo por aqui, caso queira ver mais alguma coisa.', 'Se precisar de mais alguma informação, estou por aqui 🙂', 'Qualquer outra coisa que quiser saber, é só me chamar por aqui.', 'Fico à disposição por aqui se quiser ver mais alguma coisa 😊', 'Se surgir outra dúvida, pode me mandar que eu te ajudo.', 'Estou por aqui para o que mais precisar 💚', 'Se quiser saber de mais alguma coisa, sigo com você por aqui.'];
const DESPEDE = ['Combinado! Qualquer coisa, é só chamar por aqui 😊', 'Certo! Se precisar, estamos por aqui 💚', 'Perfeito! Sempre que precisar, é só mandar mensagem por aqui 🙂', 'Combinado! Seguimos por aqui sempre que precisar.', 'Ótimo! Se surgir mais alguma coisa, é só falar com a gente por aqui 😊', 'Tudo certo, então! Estamos por aqui para o que precisar.', 'Certo! Quando precisar, é só chamar 😊', 'Beleza! Conte com a gente por aqui 💚'];
const ESCALA_V = ['Para te ajudar com isso do jeito certo, passei sua mensagem para {N}, que vai seguir com voc\u00ea por aqui o quanto antes \uD83D\uDE0A', 'Essa eu vou deixar com {N}, que vai te responder por aqui o quanto antes \uD83D\uDE4C', 'Encaminhei sua d\u00favida para {N}, que vai te ajudar por aqui o quanto antes \uD83D\uDC9A', 'Para isso, quem te ajuda melhor \u00e9 {N}. J\u00e1 passei sua mensagem e a conversa segue por aqui \uD83D\uDE42', 'J\u00e1 deixei sua d\u00favida com {N}, que vai seguir com voc\u00ea por aqui o quanto antes \u2728', 'Passei para {N}, que vai cuidar disso com voc\u00ea por aqui o quanto antes \uD83D\uDE0A', 'Sua mensagem j\u00e1 est\u00e1 com {N}, que vai te dar o retorno por aqui o quanto antes \uD83D\uDC99', 'Vou deixar isso com {N}, que segue com voc\u00ea por aqui o quanto antes \uD83C\uDF3F'];
const sorteia = function (l) { return l[Math.floor(Math.random() * l.length)]; };
// 29/12 PREVIA (Ricardo 13h04: "nao desistir nao e apenas esperar... e indagar a cada hora ate ele responder, sem ser repetitiva"): depois das 3 perguntas,
// a Monica volta a puxar a conversa de hora em hora (no horario e dentro da janela de 24 h), sem repetir frase na mesma conversa. Sem saudacao (ja se apresentou),
// sem lista de opcoes, sem supor o que o cliente quer e sem prometer responder ela mesma: ela conduz ate quem atende.
const CONTATO_HORA = true;
const CONTATO_V = ['Ainda estou por aqui \ud83d\ude0a Me conta como posso te ajudar?', 'Oi de novo! O que voc\u00ea est\u00e1 precisando hoje?', 'Quando puder, me diz o que voc\u00ea procura, que eu j\u00e1 direciono seu atendimento \ud83d\ude0a', 'Passando para saber se ainda posso te ajudar com alguma coisa \ud83d\ude42', 'Pode me mandar do jeito que for mais f\u00e1cil para voc\u00ea: texto, \u00e1udio ou foto \ud83d\ude0a', 'Seu atendimento continua aberto aqui comigo. \u00c9 s\u00f3 me dizer o que voc\u00ea precisa.', 'Me conta o que voc\u00ea gostaria, que eu sigo com voc\u00ea por aqui \ud83d\udc9a', 'Sigo acompanhando sua conversa por aqui. Em que posso te ajudar?', 'Assim que voc\u00ea me responder, j\u00e1 sigo com o seu atendimento \ud83d\ude42', 'Estou por aqui para o que voc\u00ea precisar \ud83d\udc9a Me conta?', 'Quando tiver um minutinho, me conta o que voc\u00ea precisa \ud83d\ude0a', 'Me avisa o que voc\u00ea precisa, que eu j\u00e1 te encaminho para a pessoa certa \ud83d\ude42', 'Fico feliz em te ajudar no que for preciso. O que posso fazer por voc\u00ea?', 'Se tiver qualquer d\u00favida ou pedido, \u00e9 s\u00f3 me escrever aqui \ud83d\ude0a', 'Pode me escrever do seu jeito, do jeito que ficar mais f\u00e1cil. Como posso te ajudar?', 'Por aqui est\u00e1 tudo pronto para continuar seu atendimento \ud83d\ude0a \u00c9 s\u00f3 me dizer o que voc\u00ea precisa.']; // revisadas por Textos e tom 29/12
const DUV_HORA = /\b(horario|horarios|que horas|ate que hora|ate quando|abre|abrem|abert[oa]s?|fecha|fecham|fechad[oa]|funciona|funcionam|funcionamento|expediente|atendem|sabado|domingo|feriado)\b/;
const DUV_OUTRO = /\b(orcamento|orcar|cotacao|receita|formula|formulas|pedido|pedidos|entrega|entregar|retirar|retirada|buscar|pronto|pronta|prontos|prontas|pagamento|pagar|pix|link|cartao|boleto|valor|valores|preco|precos|quanto|custa|manipular|manipulacao|comprar|repetir|produto|produtos|capsula|capsulas)\b/;
const RESOLVIDO = /^(nao|n|nada|nao obrigad[oa]|nao obg|obrigad[oa]|obg|brigad[oa]|valeu|vlw|ok|okay|okk+|ta|ta bom|ta otimo|tudo certo|certo|beleza|blz|show|top|perfeito|otimo|entendi|entendido|era so isso|so isso|e so isso|era isso|so|tranquilo|de nada|disponha|sim obrigad[oa]|ok obrigad[oa]|ah ok|ahh ok|ah ta|joia|massa)( (obrigad[oa]|obg|muito obrigad[oa]|valeu|tudo certo|era so isso|so isso|ate mais|bom dia|boa tarde|boa noite|abracos?|feliz natal|boas festas))*$/;
// 24/12 (Ricardo 13h52 "faca isso... correcoes importantes"): horario de RETIRADA pela regra geral, sem a data do pedido: formula para retirada fica disponivel
// sempre a partir das 16h do dia agendado; a Monica nunca diz que esta pronta nem qual e o dia do cliente. Pergunta de pronto, dia, entrega ou outra coisa = humano.
const LIBERA_RET_REGRA = true;
const DUV_RET = /\b(retirar|retirada|retiro|buscar|busco|pegar|pego)\b/;
const RET_HORA = /\b(que hora|que horas|ate que hora|ate que horas|ate quando|horario|horarios|hora|horas|fecha|fecham|abre|abrem|aberto|aberta)\b/;
const RET_OUTRO = /\b(orcamento|orcar|cotacao|receita|entrega|entregar|pronto|pronta|prontos|prontas|pagamento|pagar|pix|link|cartao|boleto|valor|valores|preco|precos|quanto|custa|manipular|manipulacao|comprar|repetir|capsula|capsulas|que dia|qual dia|quando fica|data|amanha|segunda|terca|quarta|quinta|sexta|sabado|domingo|semana|motoboy|correio|correios|sedex|endereco|outra pessoa|alguem)\b/;
const ehRetHora = function (t) { return DUV_RET.test(t) && RET_HORA.test(t) && !RET_OUTRO.test(t) && t.length <= 300; };
const RET_V = ['Hoje a loja atende at\u00e9 as {FECHA}h. As f\u00f3rmulas para retirada ficam dispon\u00edveis a partir das 16h do dia agendado: se a sua est\u00e1 agendada para hoje, o hor\u00e1rio \u00e9 das 16h \u00e0s {FECHA}h \uD83D\uDE0A', 'Atendemos at\u00e9 as {FECHA}h hoje. A retirada das f\u00f3rmulas \u00e9 sempre a partir das 16h do dia agendado. Se a sua est\u00e1 agendada para hoje, o hor\u00e1rio \u00e9 das 16h \u00e0s {FECHA}h.', 'A loja fica aberta at\u00e9 as {FECHA}h. Toda f\u00f3rmula agendada para retirada fica dispon\u00edvel a partir das 16h do dia marcado: se a sua est\u00e1 agendada para hoje, o hor\u00e1rio \u00e9 das 16h \u00e0s {FECHA}h \uD83D\uDC9A', 'Hoje vamos at\u00e9 as {FECHA}h. A retirada da f\u00f3rmula fica liberada a partir das 16h do dia do agendamento, ent\u00e3o, se a sua est\u00e1 agendada para hoje, o hor\u00e1rio \u00e9 das 16h \u00e0s {FECHA}h \uD83D\uDE42', 'Estamos aqui at\u00e9 as {FECHA}h. As retiradas ficam dispon\u00edveis a partir das 16h do dia agendado: se a sua est\u00e1 agendada para hoje, o hor\u00e1rio \u00e9 das 16h \u00e0s {FECHA}h \u2728'];
const RET_OI = ['Oi! Aqui \u00e9 a M\u00f4nica, da Medicinal \uD83D\uDE0A', 'Ol\u00e1! Sou a M\u00f4nica, da Medicinal \uD83D\uDC9A', 'Oi, tudo bem? Aqui \u00e9 a M\u00f4nica \uD83D\uDE0A', 'Ol\u00e1, tudo bem? Quem fala \u00e9 a M\u00f4nica, da Medicinal \uD83D\uDE42'];
// Hora em que a loja fecha hoje (null = sabado, domingo ou feriado: a regra das 16h nao cabe, vai ao vendedor).
const FECHA_HOJE = (function () { const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(new Date()); const g = function (t) { return (f.filter(function (x) { return x.type === t; })[0] || {}).value; }; const md = g('month') + '-' + g('day'); const wd = g('weekday'); if (FERIADOS.indexOf(md) >= 0 || wd === 'Sun' || wd === 'Sat') return null; return FECHA_ESPECIAL[md] ? Math.floor(FECHA_ESPECIAL[md] / 60) : 19; })();
const LIBERA_LEMBRETE_LINK = true; // 23/12 13h25 (Ricardo: "Ligar tudo"): resposta a lembrete de link (alma_lembretes_link) vai ao vendedor do ultimo pedido
const TESTE_FORA = conf.teste_fora === true; // monica_config teste_fora = 'sim': trata os numeros de teste como fora do horario
const FORA_AGORA = foraDoHorario();
function emTriagem(a) { const sid = a.statusAtendimentoId || a.statusId || null; if (sid) return String(sid) === ST_TRIAGEM.id; return Number(a.status) === ST_TRIAGEM.status; }
function semDono(a) { return !a.atendenteId || a.atendenteId === roboId || /^or[çc]amentista/i.test(String(a.atendenteNome || '')); }
// Busca leve de UM atendimento pelo numero, janela de 1 dia (~0,4 s, medido em 15/12).
async function buscaNumero(dono, at, forcar) {
  const num = String(at.numero || '').replace(/^0031/, '');
  if (!num) return null;
  const corpo = { atendenteIds: [], campoOrdenacao: 'dataAtualizacao', canalIds: [8, 10, 6], dataInicial: new Date(Date.now() - 86400000).toISOString(), dataFinal: new Date(Date.now() + 86400000).toISOString(), filialOrigemIds: [FILIAL], naoLidos: false, numeroAtendimento: num, ordenacaoAscendente: false, statusIds: STATUS, tamanhoPagina: 50, tenantId: TENANT, tipoFiltroPeriodo: 1, tipoStatusEnumIds: [4, 5, 10, 2, 11, 8, 1, 6] };
  const r = await fc(dono, 'listar_numero', { method: 'POST', url: API + '/atendimentos/api/atendimentoSearch/listar', headers: H, body: corpo, json: true, timeout: 40000 }, forcar);
  return ((r && r.resultado && r.resultado.data) || []).filter(function (a) { return a.id === at.id; })[0] || null;
}
// Desfaz a Triagem: so devolve para Novo se o atendimento ainda estiver em Triagem e sem dono (ou com o orcamentista/robo).
async function desfazer(dono, at) {
  try {
    const a = await buscaNumero(dono, at, true);
    if (!a) { avisa(dono, 'desfazer_nao_achou'); return; }
    if (!emTriagem(a)) { avisa(dono, 'nao_estava_em_triagem'); return; }
    if (!semDono(a)) { avisa(dono, 'em_triagem_com_responsavel_nao_mexi'); return; }
    const x = await fc(dono, 'atualizarStatus_novo', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: ST_NOVO.status, statusAtendimentoId: ST_NOVO.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 }, true);
    avisa(dono, x.statusCode === 200 && !(x.body && x.body.sucesso === false) ? 'devolvido_para_novo' : 'devolver_novo_falhou_' + x.statusCode);
  } catch (e) { avisa(dono, 'devolver_novo_falhou: ' + String((e && e.message) || e).slice(0, 60)); }
}
const prep = $('Atendimento pronto?').all();
const res = $('Monica responde (Sandbox)').all();
function limpa(n) { return String(n || '').replace(/\uFFFD/g, 'a').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function mesmo(a, b) { const x = limpa(a), y = limpa(b); if (!x || !y) return false; if (x === y) return true; const c = x.length <= y.length ? x : y, l = x.length <= y.length ? y : x; if (l.indexOf(c + ' ') === 0) return true; if (c.indexOf(' ') < 0) { const t = l.split(' '); return t[0] === c; } return false; }
let p = {}; try { p = JSON.parse(Buffer.from(String(tok).split('.')[1], 'base64').toString('utf8')); } catch (e) {}
const roboNome = p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || p.name || 'Robo';
let ops = null;
const saida = [];
for (let i = 0; i < res.length; i++) {
  const r = res[i].json || {};
  let idx = i; const pi = res[i].pairedItem;
  if (Array.isArray(pi) && pi[0] && typeof pi[0].item === 'number') idx = pi[0].item; else if (pi && typeof pi.item === 'number') idx = pi.item;
  const c = (prep[idx] && prep[idx].json) || {};
  const o = { conversa_id: c.conversa_id, atendimento_id: c.atendimento_id, numero_atendimento: c.numero_atendimento, etapa: c.etapa, aviso: c.aviso || null, enviadas: 0, seguir: false, fc: (c.fc || []).slice() };
  let encaminhado = false, naoDesfazer = false, emTriagemPorMim = false;
  if (i > 0 && Date.now() - T0 > ORCAMENTO_MS) { o.etapa = 'fora_do_horario'; o.adiado = true; avisa(o, 'adiado_por_tempo_da_rodada'); saida.push({ json: o }); continue; }
  try {
    if (!tok) throw new Error('login_falhou');
    // 29/12 PREVIA: contato de hora em hora (evento Contato, vem da retomada depois de sem_resposta/contato_N). Nao usa o texto do Sandbox.
    // Para se a equipe falou ou assumiu, se o status saiu de Novo/Triagem ou se a janela de 24 h fechou. Falha passageira volta na hora seguinte.
    if (CONTATO_HORA && c.evento && c.evento.Contato === true) {
      const at = c.at; const nC = Number(c.evento.ContatoN) || 1;
      const espera = function (motivo) { o.etapa = c.etapa || ('contato_' + (nC - 1)); if (o.etapa === 'contato_0') o.etapa = 'sem_resposta'; o.regra = 'perguntar'; o.monica_resposta = ''; avisa(o, 'contato_adiado_' + motivo); encaminhado = true; naoDesfazer = true; throw new Error('fora_ok'); };
      if (!at) espera('sem_atendimento');
      if (c.evento.JanelaFechada === true) { naoDesfazer = true; o.ignorado = true; throw new Error('contato_janela_fechada'); }
      if (conf.coletor_ok !== true) espera('coletor_atrasado');
      if (respondeu[String(c.conversa_id)] === true) { naoDesfazer = true; throw new Error('atendente_ja_respondeu'); }
      const a0 = await buscaNumero(o, at);
      if (!a0) espera('atendimento_nao_achado');
      if (!emTriagem(a0) && Number(a0.status) !== 1) { naoDesfazer = true; throw new Error('status_mudou_antes_de_enviar'); }
      if (!semDono(a0)) { naoDesfazer = true; throw new Error('atendente_assumiu_antes_de_enviar'); }
      const histC = limpa((c.evento && c.evento.HistoricoConversa) || '');
      const livres = CONTATO_V.filter(function (t) { return histC.indexOf(limpa(t)) < 0; });
      const txC = sorteia(livres.length ? livres : CONTATO_V);
      const numEmpC = String(c.numero_empresa || '').replace(/\D/g, '');
      const xc = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: { Remetente: { id: at.recebedorId, identificador: numEmpC, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: txC, tipoMensagem: 0 }, json: true, returnFullResponse: true, timeout: 20000 });
      if (xc.statusCode !== 200 || (xc.body && xc.body.sucesso === false)) throw new Error('envio_falhou_' + xc.statusCode);
      o.enviadas++; o.monica_resposta = txC; o.regra = 'perguntar'; o.destino = null; o.etapa = 'contato_' + nC;
      o.leitura = { fase: 'contato_hora', texto_enviado: txC, contato_n: nC, repetiu: !livres.length };
      avisa(o, 'contato_de_hora_em_hora_' + nC); encaminhado = true; naoDesfazer = true; throw new Error('fora_ok');
    }
    if (r.error && !(LIBERA_DUVIDA_CONDUZ && c.evento && c.evento.ParaAvaliacao === true)) throw new Error('monica_falhou');
    const ms = Array.isArray(r.mensagens) ? r.mensagens.filter(function (m) { return m && m.texto; }) : [];
    if (!ms.length && !(LIBERA_DUVIDA_CONDUZ && c.evento && c.evento.ParaAvaliacao === true)) throw new Error('monica_sem_resposta');
    o.monica_resposta = ms.map(function (m) { return (Number(m.atraso_segundos) >= 60 ? '[VENDEDOR] ' : '') + String(m.texto).trim(); }).join('\n\n').slice(0, 4000);
    o.regra = r.atendente_regra || null; o.destino = r.atendente_destino || null;
    // Perguntas da Monica (Ricardo 22/12 12h49): sem intencao clara ela pergunta (ate 3 vezes, aos 2, 10 e 15 min da 1a msg do cliente), pondo em Triagem.
    // Passada >= 2 = o fluxo voltou nesta conversa (resposta do cliente ou lembrete). PerguntaN = numero da pergunta que sairia agora.
    const passada = Number((c.evento && c.evento.Passada) || 1);
    const lembrete = !!(c.evento && c.evento.Lembrete === true);
    const perguntaN = Number((c.evento && c.evento.PerguntaN) || 1);
    const ehTesteFora = TESTE_FORA && c.at && /(84014544|97564546)$/.test(String(c.at.dddCliente || '') + String(c.at.telefoneCliente || ''));
    if ((FORA_AGORA || ehTesteFora) && passada < 2 && !lembrete) {
      const at = c.at;
      if (!at) throw new Error('fora_sem_atendimento');
      // 23/12 (LINKS ENVIADOS): cliente respondendo a lembrete de link nao recebe a mensagem de inatividade; fica em Novo e o fluxo retoma no horario.
      if (LIBERA_LEMBRETE_LINK && c.evento && c.evento.AposLembreteLink === true) { o.etapa = 'fora_do_horario'; o.regra = null; o.destino = null; avisa(o, 'apos_lembrete_link_fora_sem_inatividade'); encaminhado = true; naoDesfazer = true; throw new Error('fora_ok'); }
      if (conf.coletor_ok !== true) throw new Error('coletor_atrasado');
      if (respondeu[String(c.conversa_id)] === true) throw new Error('atendente_ja_respondeu');
      const a0 = await buscaNumero(o, at);
      if (!a0) throw new Error('atendimento_sumiu_da_busca');
      if (Number(a0.status) !== 1) { naoDesfazer = true; throw new Error('status_mudou_antes_de_enviar'); }
      if (!semDono(a0)) { naoDesfazer = true; throw new Error('atendente_assumiu_antes_de_enviar'); }
      const numEmpF = String(c.numero_empresa || '').replace(/\D/g, '');
      // Antes das 8h de um dia com horario especial (ex.: 24/12 de madrugada) a loja ainda vai abrir: vale o texto padrao.
      const minAgora = (function () { const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()); const g = function (t) { return Number((f.filter(function (x) { return x.type === t; })[0] || {}).value); }; return g('hour') * 60 + g('minute'); })();
      const mdH = hojeMD();
      const textoFora = (FECHA_ESPECIAL[mdH] && minAgora < 480) ? INATIVIDADE : (TEXTO_ESPECIAL[mdH] || INATIVIDADE);
      const corpoF = { Remetente: { id: at.recebedorId, identificador: numEmpF, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: textoFora, tipoMensagem: 0 };
      const xf = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: corpoF, json: true, returnFullResponse: true, timeout: 20000 });
      if (xf.statusCode !== 200 || (xf.body && xf.body.sucesso === false)) throw new Error('envio_falhou_' + xf.statusCode);
      o.enviadas++;
      o.monica_resposta = textoFora; o.regra = null; o.destino = null; o.etapa = 'fora_do_horario';
      o.leitura = { fase: 'fora_do_horario', texto_enviado: textoFora };
      avisa(o, ehTesteFora && !FORA_AGORA ? 'fora_do_horario_teste' : 'fora_do_horario_so_aviso');
      encaminhado = true; naoDesfazer = true;
      throw new Error('fora_ok');
    }
    // 24/12: duvida conduzida pela Monica (etapa duvida_N). ParaAvaliacao = 2 h sem resposta; senao o cliente respondeu: resolvido, nova duvida simples ou precisa de humano.
    const aposDuvida = LIBERA_DUVIDA_CONDUZ && passada >= 2 && !!(c.evento && c.evento.AposDuvida === true);
    const duvidaN = Number((c.evento && c.evento.DuvidaN) || 1);
    let escalaDuvida = false, duvidaNova = false, duvidaResolvida = false, retHora = false;
    if (aposDuvida) {
      const novoTxt = limpa((c.evento && c.evento.TextoDesdeMonica) || '').replace(/\s+/g, ' ').trim();
      // So texto novo conta (o que o cliente mandou depois da ultima msg da Monica). Resposta sem texto (audio, foto, arquivo) = humano.
      if (c.evento.ParaAvaliacao === true) { duvidaResolvida = true; avisa(o, 'duvida_sem_resposta_2h'); }
      else if ((novoTxt !== '' && novoTxt.length <= 60 && RESOLVIDO.test(novoTxt)) || (novoTxt === '' && /^[\s\p{Extended_Pictographic}\u200d\ufe0f!.]+$/u.test(String((c.evento && c.evento.TextoDesdeMonica) || '')) && String((c.evento && c.evento.TextoDesdeMonica) || '').trim() !== '')) { duvidaResolvida = true; avisa(o, 'duvida_resolvida_pelo_cliente'); }
      else if (LIBERA_RET_REGRA && novoTxt !== '' && duvidaN < MAX_DUVIDAS && FECHA_HOJE && ehRetHora(novoTxt)) { duvidaNova = true; retHora = true; avisa(o, 'nova_duvida_retirada_horario_' + (duvidaN + 1)); }
      else if (novoTxt !== '' && duvidaN < MAX_DUVIDAS && DUV_HORA.test(novoTxt) && !DUV_OUTRO.test(novoTxt) && novoTxt.length <= 300) { duvidaNova = true; avisa(o, 'nova_duvida_simples_' + (duvidaN + 1)); }
      else { escalaDuvida = true; avisa(o, duvidaN >= MAX_DUVIDAS ? 'duvida_limite_escala_humano' : 'duvida_precisa_humano'); }
    }
    // Resolvido: despedida (so quando o cliente respondeu) e transfere ao avaliador, sem anunciar. Fica em Triagem.
    if (duvidaResolvida) {
      const at = c.at; if (!at) throw new Error('duvida_sem_atendimento');
      if (conf.coletor_ok !== true) throw new Error('coletor_atrasado');
      if (respondeu[String(c.conversa_id)] === true) { naoDesfazer = true; throw new Error('atendente_ja_respondeu'); }
      const a0 = await buscaNumero(o, at);
      if (!a0) throw new Error('atendimento_sumiu_da_busca');
      if (!emTriagem(a0) && Number(a0.status) !== 1) { naoDesfazer = true; throw new Error('status_mudou_antes_de_enviar'); }
      if (!semDono(a0)) { naoDesfazer = true; throw new Error('atendente_assumiu_antes_de_enviar'); }
      if (!ops) { const x = await fc(o, 'operadores', { method: 'GET', url: API + '/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT, headers: H, json: true, timeout: 15000 }); ops = (x && x.resultado) || []; }
      const av = ops.filter(function (op) { return limpa(op.nome) === AVALIADOR; });
      if (av.length !== 1) { naoDesfazer = true; throw new Error('avaliador_nao_achado'); }
      const janelaF = !!(c.evento && c.evento.JanelaFechada === true);
      if (c.evento.ParaAvaliacao !== true && !janelaF) {
        const numEmpD = String(c.numero_empresa || '').replace(/\D/g, '');
        const txtD = sorteia(DESPEDE);
        const xd = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: { Remetente: { id: at.recebedorId, identificador: numEmpD, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: txtD, tipoMensagem: 0 }, json: true, returnFullResponse: true, timeout: 20000 });
        if (xd.statusCode !== 200 || (xd.body && xd.body.sucesso === false)) throw new Error('envio_falhou_' + xd.statusCode);
        o.enviadas++; o.monica_resposta = txtD; o.leitura = { fase: 'duvida_resolvida', texto_enviado: txtD };
      } else { o.leitura = { fase: 'duvida_resolvida', texto_enviado: null }; }
      const tg = await fc(o, 'transfere', { method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + at.id, headers: H, body: { atendenteId: av[0].id, atendenteNome: av[0].nome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
      if (tg.statusCode !== 200 || (tg.body && tg.body.sucesso === false)) { naoDesfazer = true; throw new Error('transferencia_avaliador_falhou_' + tg.statusCode); }
      const sTg = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: ST_TRIAGEM.status, statusAtendimentoId: ST_TRIAGEM.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
      if (!(sTg.statusCode === 200 && !(sTg.body && sTg.body.sucesso === false))) avisa(o, 'status_triagem_apos_avaliador_falhou');
      o.regra = 'duvida_simples'; o.destino = av[0].nome; o.vendedor = av[0].nome; o.etapa = 'avaliacao_giliarde';
      encaminhado = true; naoDesfazer = true; throw new Error('fora_ok');
    }
    // 23/12 (LINKS ENVIADOS): o cliente respondeu (ou tocou "Tenho uma duvida") a um lembrete de link de pagamento e o atendimento esta em Novo sem dono.
    // E duvida do pedido: vai ao vendedor do ultimo pedido, como no TERMINO (lista de quem recebe e ferias valem; sem vendedor = rodizio). Texto do Sandbox nao sai; sai uma frase de passagem.
    const txtCli0 = limpa((c.evento && c.evento.Texto) || '');
    const duvidaSoHora0 = (r.intencao === 'duvida_horario' || r.intencao === 'duvida_simples') && DUV_HORA.test(txtCli0) && !DUV_OUTRO.test(txtCli0) && txtCli0.length <= 300;
    const retHora0 = LIBERA_RET_REGRA && (passada < 2 || (!aposDuvida && Number(c.evento && c.evento.PerguntasEnviadas) > 0)) && !lembrete && !!FECHA_HOJE && ehRetHora(txtCli0) && (r.intencao === 'duvida_horario' || r.intencao === 'duvida_simples' || r.fase === 'termino' || /retirada/.test(String(r.intencao || '') + ' ' + String(r.termino_tipo || ''))) && r.atendente_regra !== 'receita' && r.atendente_regra !== 'canal' && !(c.evento && c.evento.AposLembreteLink === true);
    if (retHora0) { retHora = true; avisa(o, 'retirada_horario_regra_16h'); }
    // 24/12 (caso 1774472): duvida simples que nao e so de horario, sem vendedor por receita/canal, nao para mais em canal_aberto_desligado: vai a quem atendeu o ultimo pedido.
    if (LIBERA_DUVIDA_CONDUZ && passada < 2 && !lembrete && (r.intencao === 'duvida_horario' || r.intencao === 'duvida_simples') && !duvidaSoHora0 && !retHora0 && r.atendente_regra !== 'receita' && r.atendente_regra !== 'canal' && !(c.evento && c.evento.AposLembreteLink === true)) { escalaDuvida = true; avisa(o, 'duvida_nao_horario_escala_humano'); }
    // 29/12 PREVIA (caso 10718768, audio sobre entrega): o Sandbox ficou em 'perguntar' mas escreveu so uma promessa ("quem cuida do seu atendimento segue com voce"),
    // sem pergunta e sem nome, e os lembretes repetiram isso. Se a fase e perguntar, o texto nao tem '?', a intencao foi entendida e ha vendedor do ultimo pedido,
    // vai a esse vendedor com frase de passagem e nome (mesmo caminho da duvida que precisa de humano; lista, ferias e pausa valem).
    const PERG_SEM_PERGUNTA_ESCALA = true;
    const pergSemPergunta = PERG_SEM_PERGUNTA_ESCALA && !lembrete && passada < 2 && (r.fase === 'perguntar' || r.atendente_regra === 'perguntar') && !ms.some(function (m) { return /\?/.test(String(m.texto || '')); }) && !!r.intencao && !/saudacao|sem_intencao|indefinid/.test(String(r.intencao)) && !!r.atendente_por_historico && !(c.evento && c.evento.AposLembreteLink === true);
    if (pergSemPergunta && !escalaDuvida) { escalaDuvida = true; avisa(o, 'pergunta_sem_pergunta_vai_ao_ultimo_vendedor'); }
    const aposLink = (LIBERA_LEMBRETE_LINK && !!(c.evento && c.evento.AposLembreteLink === true) && !lembrete) || escalaDuvida;
    if (escalaDuvida) { o.regra = 'termino_ultimo_pedido'; o.destino = r.atendente_por_historico || null; }
    // Duvida so de horario (1a passada) ou nova duvida simples (passada 2+): a Monica conduz sozinha, sem vendedor, sem rodizio e sem as perguntas da Triagem.
    const conduzir = LIBERA_DUVIDA_CONDUZ && !escalaDuvida && !lembrete && !(c.evento && c.evento.AposLembreteLink === true) && ((((passada < 2 && duvidaSoHora0) || retHora0) && r.atendente_regra !== 'receita' && r.atendente_regra !== 'canal') || duvidaNova);
    if (conduzir) { o.regra = 'fila_geral'; o.destino = null; avisa(o, 'duvida_conduzida_pela_monica'); }
    else if (aposLink && !escalaDuvida) { o.regra = 'termino_ultimo_pedido'; o.destino = r.atendente_por_historico || null; avisa(o, 'apos_lembrete_link_pedido_' + String((c.evento && c.evento.LembreteIdPedido) || '')); }
    // 22/12 (caso 9h13): o Define atendente devolve fila_geral mesmo quando a propria Monica escreve que passou ao vendedor do historico.
    // Segue o historico quando a intencao e recompra ou quando o texto da triagem cita o vendedor do historico pelo nome.
    if (o.regra === 'fila_geral' && r.atendente_por_historico && !conduzir) {
      const pnh = limpa(r.atendente_por_historico).split(' ')[0];
      const txt = limpa(ms.map(function (m) { return m.texto; }).join(' '));
      const cita = pnh.length >= 3 && (' ' + txt + ' ').indexOf(' ' + pnh + ' ') >= 0;
      // Ricardo 22/12 14h29: se nao identificou pelas regras dos canais exclusivos, buscar pelo historico (todo cliente que ja comprou).
      o.regra = 'historico'; o.destino = r.atendente_por_historico;
      avisa(o, r.intencao === 'recompra' ? 'historico_por_recompra' : (cita ? 'historico_citado_no_texto' : 'historico_sem_canal'));
    }
    // Ricardo 22/12 14h35 (caso Poliane, "erro grave"): pelo historico so recebe quem esta na lista de vendedores (titulares de ferias caem no substituto).
    // Historico apontando para outra pessoa (ex.: Poliane, Bruna em ferias sem substituto) conta como sem vendedor e vai para o rodizio.
    // Nome confere quando todas as palavras do nome da lista estao no nome do ERP/FC (o ERP traz nome do meio).
    const RECEBE_HISTORICO = ['matheus franco', 'thais santiago', 'joao couto', 'camila camurci', 'angel silva', 'nathan branco', 'maria amelia', 'raphael neto', 'guilherme',
      'maria carolina', 'nicole betiati', 'luana macelino', 'ariadine figueiredo', 'arilton goncalves', 'junior gonsalves']; // ultima linha: titulares de ferias (vao ao substituto)
    const naLista = function (n) { const t = limpa(n).split(' ').filter(Boolean); return t.length > 0 && RECEBE_HISTORICO.some(function (x) { const y = x.split(' '); return y[0] === t[0] && y.every(function (w) { return t.indexOf(w) >= 0; }); }); };
    let histForaLista = false, histExcluido = null;
    // TERMINO (Ricardo 22/12 14h48): pronto, retirada, entrega, rastreio e nota fiscal vao ao vendedor do ultimo pedido, com aviso; sem vendedor, rodizio.
    // A Monica nunca diz se esta pronto nem promete prazo (texto do Sandbox). nota_vendedor/pcp_etapa vao so para o painel (leitura), nunca ao cliente.
    const ehTermino = r.fase === 'termino' || o.regra === 'termino_ultimo_pedido' || o.regra === 'termino_sem_vendedor';
    let terminoSemVend = false;
    if (ehTermino) { avisa(o, 'termino_' + (r.termino_tipo || 'sem_tipo')); if (o.regra === 'termino_sem_vendedor' || !o.destino) { o.regra = 'fila_geral'; o.destino = null; terminoSemVend = true; } }
    if ((o.regra === 'historico' || o.regra === 'termino_ultimo_pedido') && o.destino && !naLista(o.destino)) { avisa(o, 'historico_fora_da_lista_' + limpa(o.destino).split(' ')[0]); histExcluido = limpa(o.destino).split(' ')[0]; o.regra = 'fila_geral'; o.destino = null; histForaLista = true; }
    // Ricardo 22/12 15h44/15h46: fila da Thais alta. Ela nao recebe mais por HISTORICO de atendimento (nem o dela nem o da Ariadine, que cai nela nas ferias)
    // e sai do rodizio. Continua recebendo receitas/canais da planilha (cartela da Ariadine) e o TERMINO de pedidos. Para voltar, tire o nome das listas abaixo.
    const PAUSA_HISTORICO = ['thais santiago', 'ariadine figueiredo'];
    const PAUSA_RODIZIO = ['thais santiago'];
    const naPausaHist = function (n) { const t = limpa(n).split(' ').filter(Boolean); return t.length > 0 && PAUSA_HISTORICO.some(function (x) { const y = x.split(' '); return y[0] === t[0] && y.every(function (w) { return t.indexOf(w) >= 0; }); }); };
    let histPausado = false; const tiraNomes = [];
    if (o.regra === 'historico' && o.destino && naPausaHist(o.destino)) { avisa(o, 'historico_pausado_' + limpa(o.destino).split(' ')[0]); o.regra = 'fila_geral'; o.destino = null; histPausado = true; tiraNomes.push('thais', 'ariadine'); }
    if (histExcluido) tiraNomes.push(histExcluido);
    // Ricardo 22/12 14h33: arquivo recebido e nao lido, sem canal e sem historico -> rodizio entre vendedores (por igual, contando os de hoje).
    // Para mudar quem entra no rodizio, edite a lista abaixo (nome como no Formula Certa).
    const RODIZIO = ['Nathan Branco', 'Maria Amelia', 'Thais Santiago', 'Raphael Neto'].filter(function (nm) { return PAUSA_RODIZIO.indexOf(limpa(nm)) < 0; });
    // Ricardo 22/12 12h02: rodizio tambem para receita lida sem vendedor (prescritor fora da planilha, sem canal e sem historico).
    let clR = r.classificacao; if (typeof clR === 'string') { try { clR = JSON.parse(clR); } catch (e4) { clR = null; } }
    const naoLido = limpa(r.nota_atendente).indexOf('nao lido pela leitura automatica') >= 0;
    const receitaLida = !naoLido && (r.classe || (clR && clR.classe) || '') === 'receita_medica' && String(r.legivel) === 'true' && (r.leitura_status || 'ok') === 'ok';
    // Ricardo 22/12 15h39/15h41: arquivo sem texto (inclusive receita legivel) = intencao nao clara. A Monica diz que recebeu e pergunta antes de destinar.
    // O Sandbox pergunta (fase perguntar); se nao perguntar, o fluxo segura (fica em Novo) em vez de transferir. O rodizio de receita/arquivo so depois da intencao.
    const SEGURA_ARQUIVO_SEM_TEXTO = true;
    const ehPerg0 = !aposLink && !conduzir && (r.fase === 'perguntar' || r.atendente_regra === 'perguntar');
    const txtArq = String((c.evento && c.evento.Texto) || '').replace(/\[(arquivo|imagem|audio|documento)\]/gi, '').trim();
    const soArquivo = passada < 2 && !txtArq && Array.isArray(c.evento && c.evento.Anexos) && c.evento.Anexos.length > 0;
    if (SEGURA_ARQUIVO_SEM_TEXTO && soArquivo && !ehPerg0 && !ehTermino) { avisa(o, 'arquivo_sem_intencao_segurado'); naoDesfazer = true; o.ignorado = true; throw new Error('arquivo_sem_intencao'); }
    // Ricardo 22/12 16h27: o rodizio e o Canal Aberto. Fila geral com intencao entendida (sem receita, canal ou historico) vai ao rodizio, transfere e Em Atendimento.
    // 16h58 (caso real): se o texto do Sandbox termina em pergunta, ela perguntou: nao vai ao rodizio (vira pergunta, mais abaixo).
    const msT = ms.filter(function (m) { return !(Number(m.atraso_segundos) >= 60); });
    // 28/12 (caso 10718109, 9h29): o texto perguntava ("pode me enviar tambem?") e terminava com uma frase ("Isso ajuda nas proximas etapas."), e foi ao rodizio.
    // Agora vale como pergunta se o ULTIMO PARAGRAFO da ultima mensagem tem '?' (a saudacao "tudo bem?" do 1o paragrafo nao conta). No ar 29/12 (Ricardo: "pode corrigir").
    const ultTxt = String((msT[msT.length - 1] || {}).texto || '').trim();
    const ultPar = ultTxt.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean).pop() || '';
    const fimPergunta = /\?\s*$/.test(ultTxt) || (/\?/.test(ultPar) && ultPar !== ultTxt.split(/\n\s*\n/)[0].trim());
    const semVendRodizio = !lembrete && r.intencao !== 'duvida_horario' && r.intencao !== 'duvida_simples' && !fimPergunta;
    if (!ehPerg0 && !conduzir && o.regra === 'fila_geral' && RODIZIO.length && (naoLido || receitaLida || histForaLista || histPausado || terminoSemVend || semVendRodizio || (passada >= 2 && !lembrete && r.fase !== 'perguntar' && r.atendente_regra !== 'perguntar'))) {
      const cont = RODIZIO.map(function (nm) { let n = 0; Object.keys(rodCont).forEach(function (k) { if (mesmo(nm, k)) n += Number(rodCont[k]) || 0; }); return n; });
      let ix = 0; for (let q = 1; q < cont.length; q++) if (cont[q] < cont[ix]) ix = q;
      o.regra = 'rodizio'; o.destino = RODIZIO[ix]; rodCont[RODIZIO[ix]] = (Number(rodCont[RODIZIO[ix]]) || 0) + 1;
      avisa(o, histPausado ? 'rodizio_historico_pausado' : terminoSemVend ? 'rodizio_termino_sem_vendedor' : histForaLista ? 'rodizio_historico_fora_da_lista' : naoLido ? 'rodizio_arquivo_nao_lido' : (receitaLida ? 'rodizio_receita_sem_vendedor' : (passada >= 2 ? 'rodizio_apos_pergunta' : 'rodizio_no_lugar_do_canal_aberto')));
    }
    // Leitura para o painel destinar (Ricardo 21/12): o que a Monica leu da receita/documento e da planilha. Vai para monica_producao.evento->'leitura'.
    try {
      let cl = r.classificacao; if (typeof cl === 'string') { try { cl = JSON.parse(cl); } catch (e3) { cl = null; } }
      const lt = { classe: r.classe || (cl && cl.classe) || null, fase: r.fase || null, prescritor: r.prescritor_lido || (cl && cl.prescritor && cl.prescritor.nome) || null, regra_tentada: r.atendente_regra || null, vendedor_lido: r.atendente_destino || null, detalhe: r.atendente_detalhe || null, por_receita: r.atendente_por_receita || null, por_canal: r.atendente_por_canal || null, por_historico: r.atendente_por_historico || null, documento: (cl && typeof cl === 'object') ? cl : null };
      // Campos da leitura da imagem/receita que o Sandbox devolve (vazios ficam de fora).
      ['intencao', 'nota_atendente', 'legivel', 'leitura_status', 'controlado', 'n_itens', 'ativos', 'concentracoes', 'formas', 'quantidades', 'prescritor_payload', 'prescritor_base', 'rota_prescritor', 'classe_payload', 'legenda_cliente', 'itens_pedidos_legenda', 'termino_tipo', 'nota_vendedor', 'pcp_etapa'].forEach(function (k) { const v = r[k]; if (v !== undefined && v !== null && v !== '' && !(k === 'n_itens' && !v)) lt[k] = v; });
      if (JSON.stringify(lt).length > 8000) lt.documento = null;
      o.leitura = lt;
    } catch (e4) {}
    const LIBERA_PERGUNTA = true; // Ricardo 22/12 15h09: "pode ligar"
    const MAX_PERGUNTAS = 3;
    // 23/12 (caso 1751011): o cliente respondeu (texto ou arquivo) depois da 3a pergunta e a Monica ainda nao entendeu -> rodizio com frase de passagem, em vez de parar no painel.
    const RODIZIO_APOS_TRES = true;
    const ehPergBruto = !aposLink && !conduzir && (r.fase === 'perguntar' || r.atendente_regra === 'perguntar');
    const aposTres = RODIZIO_APOS_TRES && ehPergBruto && passada >= 2 && !lembrete && (r.acao_sugerida === 'sem_entendimento_painel' || perguntaN > MAX_PERGUNTAS) && RODIZIO.length > 0;
    if (aposTres) {
      const cont3 = RODIZIO.map(function (nm) { let n = 0; Object.keys(rodCont).forEach(function (k) { if (mesmo(nm, k)) n += Number(rodCont[k]) || 0; }); return n; });
      let ix3 = 0; for (let q = 1; q < cont3.length; q++) if (cont3[q] < cont3[ix3]) ix3 = q;
      o.regra = 'rodizio'; o.destino = RODIZIO[ix3]; rodCont[RODIZIO[ix3]] = (Number(rodCont[RODIZIO[ix3]]) || 0) + 1;
      avisa(o, 'rodizio_apos_tres_perguntas');
    }
    const ehPergunta = ehPergBruto && !aposTres;
    if (passada >= 2) avisa(o, lembrete ? 'lembrete_pergunta_' + perguntaN : 'resposta_do_cliente_passada_' + passada);
    // 29/12 PREVIA (casos 10718830 e 10718768): lembrete sem pergunta de verdade (Sandbox sem pergunta, texto sem '?' ou 'sem_entendimento_painel' ja na 2a)
    // fechava a conversa como 'duvida' e a resposta do cliente nao era mais lida. Agora o lembrete nao sai e a conversa segue esperando o cliente (etapa pergunta_N);
    // depois da 3a vira sem_resposta, e a resposta do cliente volta pela retomada (e, se ainda sem intencao, vai ao rodizio com passagem: regra de 23/12).
    const LEMBRETE_SEGURA = true;
    const temPergTxt = msT.some(function (m) { return /\?/.test(String(m.texto || '')); });
    if (LEMBRETE_SEGURA && lembrete && !duvidaNova && (!ehPergunta || r.acao_sugerida === 'sem_entendimento_painel' || !temPergTxt)) { o.etapa = 'pergunta_' + perguntaN; o.regra = 'perguntar'; o.monica_resposta = ''; avisa(o, 'lembrete_sem_pergunta_aguarda_cliente'); encaminhado = true; naoDesfazer = true; throw new Error('fora_ok'); }
    if (lembrete && !ehPergunta && !duvidaNova) { naoDesfazer = true; o.ignorado = true; throw new Error('lembrete_sem_pergunta'); }
    if (ehPergunta && (r.acao_sugerida === 'sem_entendimento_painel' || perguntaN > MAX_PERGUNTAS)) { naoDesfazer = true; o.ignorado = true; throw new Error('sem_entendimento_painel'); }
    let PERGUNTA = LIBERA_PERGUNTA && ehPergunta && (r.acao_sugerida === 'perguntar_sem_transferir' || r.acao_sugerida === 'ultima_pergunta') && perguntaN <= MAX_PERGUNTAS; // Sandbox 3da31c76: ultima_pergunta = 3a
    // 22/12 17h (Ricardo "Pode publicar"): na fila geral, se o texto do Sandbox termina em pergunta, vale como pergunta (fica em Triagem esperando o cliente), sem rodizio.
    const PERGUNTA_TEXTO = LIBERA_PERGUNTA && !conduzir && !ehPergunta && !lembrete && o.regra === 'fila_geral' && fimPergunta && perguntaN <= MAX_PERGUNTAS;
    if (PERGUNTA_TEXTO) { PERGUNTA = true; avisa(o, 'pergunta_pelo_texto'); }
    if (ehPergunta && !PERGUNTA) { naoDesfazer = true; o.ignorado = true; throw new Error('pergunta_desligada'); }
    if (r.atendente_regra == null) throw new Error('monica_sem_classificacao');
    const iv = ms.findIndex(function (m) { return Number(m.atraso_segundos) >= 60; });
    let triagem = (iv < 0 ? ms : ms.slice(0, iv)).map(function (m) { return String(m.texto).trim(); });
    let vendedor = iv < 0 ? [] : ms.slice(iv).map(function (m) { return String(m.texto).trim(); });
    if (histForaLista || histPausado) vendedor = []; // a mensagem 'como vendedor' do Sandbox seria no nome de quem nao recebe
    if (!triagem.length) throw new Error('monica_sem_mensagem_de_triagem');
    // 24/12 (caso 10718000, Ricardo: "Monica fala Ola duas vezes... soh se apresenta uma vez"): depois que ela ja falou com o cliente (pergunta ou duvida), tira a saudacao do inicio.
    if (passada >= 2 && (Number(c.evento && c.evento.PerguntasEnviadas) > 0 || aposDuvida) && triagem.length) {
      const nomeC = limpa((c.at && c.at.nomeCliente) || '').split(' ')[0];
      const SAUD = ['oi', 'ola', 'opa', 'bom', 'boa', 'dia', 'tarde', 'noite', 'tudo', 'bem', 'por', 'ai', 'e', 'com', 'voce', 'certo', 'blz', 'beleza', 'como', 'vai', 'esta', 'td'];
      const soSaud = function (f) { const w = limpa(f).split(' ').filter(Boolean); return w.length > 0 && w.length <= 10 && w.every(function (x) { return SAUD.indexOf(x) >= 0 || (nomeC && x === nomeC); }); };
      const fr = String(triagem[0]).split(/(?<=[.!?])\s+/); let k0 = 0; while (k0 < fr.length && soSaud(fr[k0])) k0++;
      if (k0 > 0) { const resto = fr.slice(k0).join(' ').trim(); if (resto) { triagem[0] = resto; avisa(o, 'saudacao_repetida_tirada'); } else if (triagem.length > 1) { triagem.shift(); avisa(o, 'saudacao_repetida_tirada'); } }
    }
    if (aposTres || aposLink) { triagem = []; vendedor = []; } // o texto do Sandbox era pergunta; sai so a frase de passagem do rodizio (abaixo)
    const identificado = o.regra !== 'fila_geral' && !!String(o.destino || '').trim();
    let vend = null;
    if (identificado) {
      if (!ops) { const x = await fc(o, 'operadores', { method: 'GET', url: API + '/permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=' + FILIAL + '&tenantId=' + TENANT, headers: H, json: true, timeout: 15000 }); ops = (x && x.resultado) || []; }
      let alvo = ops.filter(function (op) { return mesmo(o.destino, op.nome); });
      // 22/12: o nome do ERP (historico) traz o nome do meio (ex.: NOME MEIO SOBRENOME) e o Formula Certa nao. Aceita quando o primeiro nome e igual e todos os nomes do FC estao no nome do ERP.
      if (!alvo.length) {
        const td = limpa(o.destino).split(' ');
        alvo = ops.filter(function (op) { const to = limpa(op.nome).split(' '); return to.length >= 2 && to[0] === td[0] && to.every(function (t) { return td.indexOf(t) >= 0; }); });
        if (alvo.length === 1) avisa(o, 'vendedor_achado_sem_nome_do_meio');
      }
      // Apelidos confirmados pelo Ricardo (nome no ERP -> nome no Formula Certa), quando o nome e diferente.
      const APELIDOS = { 'arilton goncalves dos santos junior': 'junior gonsalves', 'arilton goncalves': 'junior gonsalves', 'arilton junior': 'junior gonsalves', 'arilton': 'junior gonsalves' }; // Ricardo 22/12 12h20
      if (!alvo.length && APELIDOS[limpa(o.destino)]) {
        alvo = ops.filter(function (op) { return limpa(op.nome) === APELIDOS[limpa(o.destino)]; });
        if (alvo.length === 1) avisa(o, 'vendedor_achado_por_apelido');
      }
      if (alvo.length !== 1) throw new Error(alvo.length ? 'vendedor_ambiguo' : 'vendedor_nao_achado_no_formula_certa');
      vend = alvo[0]; o.vendedor = vend.nome;
      // Escala de ferias (Ricardo 22/12): quem esta de ferias e coberto por outro vendedor, inclusive quando o destino vem do historico.
      // A mensagem "como vendedor" do Sandbox usa o nome do titular; com substituto ela nao e enviada (o status vai para Em Atendimento do mesmo jeito).
      const FERIAS = { 'maria carolina': 'camila camurci', 'nicole betiati': 'matheus franco', 'luana macelino': 'angel silva', 'ariadine figueiredo': 'thais santiago', 'junior gonsalves': 'joao couto' }; // Arilton (FC: Junior Gonsalves) de ferias ate 12/01 -> Joao Couto (Ricardo 22/12 12h35)
      const sub = FERIAS[limpa(vend.nome)];
      if (sub) {
        const alvo2 = ops.filter(function (op) { return limpa(op.nome) === sub; });
        if (alvo2.length !== 1) throw new Error('substituto_de_ferias_nao_achado');
        o.vendedor_titular = vend.nome; vend = alvo2[0]; o.vendedor = vend.nome; vendedor = [];
        // Troca o nome do titular pelo do substituto nos textos da triagem (com artigo quando muda o genero).
        const pn = function (s) { return String(s || '').split(' ')[0]; };
        const de = { 'maria carolina': ['Maria Carolina', 'Carolina', 'Carol'], 'junior gonsalves': ['Arilton Junior', 'Arilton', 'Junior'] }[limpa(o.vendedor_titular)] || [pn(o.vendedor_titular)];
        const nvP = String(vend.nome || '').split(' ').filter(Boolean); const repP = (ops || []).filter(function (op) { return limpa(op.nome).split(' ')[0] === limpa(nvP[0]); }).length > 1; const para = (repP && nvP.length > 1 ? nvP.slice(0, 2) : nvP.slice(0, 1)).join(' '); /* 23/12: primeiro nome repetido (ex.: dois Matheus) -> usa os dois primeiros nomes, como exige a trava do aviso */ const masc = ['matheus', 'joao'].indexOf(limpa(para).split(' ')[0]) >= 0;
        triagem = triagem.map(function (t) {
          let s = t;
          de.forEach(function (n) {
            if (masc) { [['da ', 'do '], ['Da ', 'Do '], ['pela ', 'pelo '], ['Pela ', 'Pelo '], ['na ', 'no '], ['Na ', 'No '], ['à ', 'ao '], ['À ', 'Ao '], ['a ', 'o '], ['A ', 'O ']].forEach(function (q) { s = s.split(q[0] + n).join(q[1] + n); }); }
            s = s.replace(new RegExp('\\b' + n + '\\b', 'g'), para);
          });
          // 24/12 (conversa 1769983, Nicole -> Matheus): com substituto homem, os pronomes do vendedor tambem mudam (ela/dela/nela/-la). O cliente e tratado por voce, entao nao e afetado.
          if (masc) s = s.replace(/\b(E|e)la\b/g, '$1le').replace(/\b(D|d|N|n)ela\b/g, '$1ele').replace(/-la\b/g, '-lo');
          // A Monica as vezes chama a Maria Carolina so de "Maria": troca so quando vem com artigo (o nome do cliente pode ser Maria).
          if (limpa(o.vendedor_titular) === 'maria carolina') s = s.replace(/\b(a|A|da|Da|pela|Pela|na|Na) Maria\b(?! Am)/g, function (m0, art) { return art + ' ' + para; });
          return s;
        });
        avisa(o, 'ferias_' + limpa(o.vendedor_titular).split(' ')[0] + '_para_' + limpa(vend.nome).split(' ')[0]);
      }
    }
    // Simulacao 22/12 15h: no rodizio o Sandbox nao sabe quem vai receber ("a equipe responsavel"); o fluxo completa o aviso com o nome.
    // No TERMINO com ferias, o substituto nao cuidou do ultimo pedido: tira essa frase em vez de atribuir a ele.
    if (vend && (triagem.length || aposTres || aposLink)) {
      if (ehTermino && o.vendedor_titular) triagem = triagem.map(function (t) { return t.replace(/,?\s*que (cuidou|acompanhou|atendeu)[^,.!?]*(pedido|pedidos)\s*,?/gi, ''); });
      // 22/12 15h50: o Sandbox pode citar quem foi tirado (fora da lista ou pausado). Em vez de segurar o envio, tira so as frases que citam a pessoa.
      if (o.regra === 'rodizio' && tiraNomes.length) {
        const cita = function (f) { const lf = ' ' + limpa(f) + ' '; return tiraNomes.some(function (n) { return n && n.length >= 3 && lf.indexOf(' ' + n + ' ') >= 0; }); };
        const antes = triagem.join('\n');
        triagem = triagem.map(function (t) { return String(t).split(/(?<=[.!?])\s+/).filter(function (f) { return !cita(f); }).join(' ').trim(); }).filter(function (t) { return t.length > 0; });
        if (triagem.join('\n') !== antes) avisa(o, 'frase_com_nome_retirado');
        if (!triagem.length) { naoDesfazer = true; o.ignorado = true; throw new Error('texto_vazio_apos_retirar_nome'); }
      }
      const nvR = String(vend.nome || '').split(' ').filter(Boolean);
      const repR = (ops || []).filter(function (op) { return limpa(op.nome).split(' ')[0] === limpa(nvR[0]); }).length > 1;
      const mostra = (repR && nvR.length > 1 ? nvR.slice(0, 2) : nvR.slice(0, 1)).join(' ');
      // 23/12 9h35: Sandbox sorteia a fala e pode escrever so o 1o nome ("Sou o Matheus"). Se o 1o nome se repete entre operadores, completa com o 2o nome (a trava exige),
      // menos quando o cliente tem o mesmo primeiro nome (o cumprimento usa o nome dele).
      if (repR && nvR.length > 1 && limpa((c.at && c.at.nomeCliente) || '').split(' ')[0] !== limpa(nvR[0])) {
        const rxN = new RegExp('(^|[^A-Za-z\u00C0-\u00FF])(' + nvR[0] + ')(?!\\s+' + nvR[1] + ')(?=[^A-Za-z\u00C0-\u00FF]|$)', 'g');
        const antesN = triagem.join('\n');
        triagem = triagem.map(function (t) { return String(t).replace(rxN, function (m0, a, nm, off, str) { /* 28/12 (caso 10718184, no ar 29/12): 'Maria Amelia' sem acento virava 'Maria Amelia Amelia'; o 2o nome ja escrito (com ou sem acento) nao e completado de novo */ const depois = limpa(String(str).slice(off + m0.length, off + m0.length + nvR[1].length + 3)); return depois.indexOf(limpa(nvR[1])) === 0 ? m0 : a + mostra; }); });
        if (triagem.join('\n') !== antesN) avisa(o, 'nome_completado_' + limpa(nvR[0]));
      }
      if (aposLink && o.regra !== 'rodizio' && mostra && !triagem.length) {
        const LINK_V = o.vendedor_titular ? null : escalaDuvida ? ESCALA_V : ["Oi! J\u00e1 passei sua mensagem para {N}, que est\u00e1 cuidando do seu pedido e vai te ajudar por aqui \uD83D\uDE0A", "Recebi sua mensagem sobre o pedido! {N} vai seguir com voc\u00ea por aqui o quanto antes \uD83D\uDE4C", "Oi, tudo bem? Encaminhei para {N}, que acompanha o seu pedido e tira sua d\u00favida por aqui \uD83D\uDC9A", "Deixei sua mensagem com {N}, que est\u00e1 com o seu pedido em m\u00e3os e segue com voc\u00ea o quanto antes \uD83D\uDE0A", "J\u00e1 avisei {N}, que cuida do seu pedido, e a conversa continua por aqui \u2728", "Oi! Sua d\u00favida j\u00e1 est\u00e1 com {N}, que acompanha o seu pedido e vai te responder por aqui \uD83D\uDE42", "Passei para {N}, que est\u00e1 cuidando do seu pedido e vai seguir com voc\u00ea por aqui o quanto antes \uD83D\uDC9B", "Recebido! {N}, que acompanha seu pedido, j\u00e1 est\u00e1 com sua mensagem e continua com voc\u00ea por aqui \uD83D\uDE09", "Oi! Encaminhei sua mensagem para {N}, que vai te ajudar com o pedido por aqui \uD83C\uDF3F", "J\u00e1 deixei sua mensagem com {N}, respons\u00e1vel pelo seu pedido, e voc\u00eas seguem por aqui \uD83E\uDD1D", "Oi, tudo certo? {N} acompanha o seu pedido e j\u00e1 recebeu sua mensagem. Segue com voc\u00ea por aqui o quanto antes \uD83D\uDE0A", "Sua mensagem foi para {N}, que est\u00e1 com o seu pedido e vai te dar o suporte por aqui \uD83D\uDC99"];
        const LV = LINK_V || (escalaDuvida ? ESCALA_V : null);
        if (LV) { triagem.push(LV[Math.floor(Math.random() * LV.length)].split('{N}').join(mostra)); avisa(o, escalaDuvida ? 'passagem_escala_duvida' : 'passagem_lembrete_link'); }
      }
      // 30/12 PREVIA (casos 10719086, 10719099, 10719091; pedido de Textos e tom): no rodizio o Sandbox nao sabe o nome e escreve uma passagem generica
      // ("quem vai cuidar do seu atendimento...", "vou deixar voce com a equipe responsavel...") e as vezes ainda pergunta. O fluxo acrescentava a frase com o nome:
      // ficava a passagem duas vezes (sem nome e com nome) e uma pergunta que o vendedor e quem faz. Agora, no rodizio, tira da parte da Monica as frases de passagem
      // generica e as frases com '?' (menos o cumprimento "tudo bem?"); a frase com o nome (abaixo) e a unica passagem.
      const RODIZIO_LIMPA = true;
      if (RODIZIO_LIMPA && o.regra === 'rodizio' && mostra) {
        const rxGen = /(quem (vai )?(cuida|cuidar|atende|atender|acompanha|acompanhar|segue)|equipe responsavel|time responsavel|pessoa responsavel|alguem (da|do) (nossa |nosso )?(equipe|time)|nossa equipe (vai|ja)|nosso time (vai|ja)|vou (te )?(deixar|passar|encaminhar|direcionar)|ja (vou )?(te )?(passo|passei|encaminho|encaminhei|direciono|direcionei)|segue com voce daqui|te chama por aqui|vai te chamar|vai cuidar do seu)/;
        const antesR = triagem.join('\n');
        triagem = triagem.map(function (t) { return String(t).split(/\n\s*\n/).map(function (par) { return par.split(/(?<=[.!?])\s+/).filter(function (f) { const lf = limpa(f); const saud = /(tudo bem|tudo bom|tudo certo|como vai|como voce esta|como esta)( por ai| com voce)?$/.test(lf) && lf.split(' ').length <= 8; return (saud || !/\?/.test(f)) && !rxGen.test(lf); }).join(' ').trim(); }).filter(Boolean).join('\n\n'); }).filter(function (t) { return t.length > 0; });
        if (triagem.join('\n') !== antesR) avisa(o, 'rodizio_tirou_passagem_generica_ou_pergunta');
      }
      if ((o.regra === 'rodizio' || (aposLink && !triagem.length)) && mostra && (' ' + limpa(triagem.join(' ')) + ' ').indexOf(' ' + limpa(mostra) + ' ') < 0) {
        /* 23/12 (Ricardo 12h04-12h09): frase fixa era seca e repetitiva; sorteia 1 de 20 variacoes, em mensagem separada, sem artigo nem pronome (genero), sem prometer horario. Textos livres, Ricardo so da a direcao. */ const PASSA_V = ["Já estou passando seu atendimento para {N}, do nosso time, que vai dar sequência com você por aqui o quanto antes 😊", "Encaminhei sua mensagem para {N}, que vai seguir com seu atendimento por aqui o quanto antes 🙌", "Passei seu atendimento para {N}, que vai dar continuidade com você o quanto antes 💚", "Seu atendimento agora fica com {N}, que já recebeu sua mensagem e vai seguir com você o quanto antes 😊", "Transferi seu atendimento para {N}, que vai te acompanhar daqui em diante. Em breve vocês seguem a conversa por aqui ✨", "Deixei tudo com {N}, que vai cuidar da sua solicitação e continuar o atendimento com você o quanto antes 😊", "Estou transferindo seu atendimento para {N}, que vai te dar sequência por aqui o quanto antes 🙂", "{N} vai cuidar do seu atendimento a partir de agora e segue com você por aqui o quanto antes 😉", "Pronto! Seu pedido já está com {N}, que vai continuar a conversa com você o quanto antes 🌿", "Acabei de passar tudo para {N}, que vai te atender com todo o cuidado por aqui 💛", "Quem segue com você daqui pra frente é {N}, que já está com sua mensagem em mãos 😊", "Já deixei {N} por dentro da sua solicitação, e a conversa continua por aqui o quanto antes 🙏", "Combinado! Encaminhei para {N}, que vai cuidar de tudo e te responde por aqui o quanto antes ✨", "Sua solicitação já foi para {N}, que vai te acompanhar em cada detalhe 🤝", "Passei sua mensagem para {N}, do nosso time, que vai dar andamento com você por aqui 💚", "Agora é com {N}! Já está com sua mensagem e vai seguir com o atendimento o quanto antes 😄", "Repassei seu atendimento para {N}, que vai conversar com você por aqui assim que possível 🌸", "{N} vai assumir seu atendimento e continuar com você por aqui o quanto antes 💙", "Deixei sua solicitação nas mãos de {N}, que vai te dar todo o suporte por aqui 😊", "Encaminhei tudo para {N}, que vai seguir com você nessa conversa o quanto antes 🍃"]; triagem.push(PASSA_V[Math.floor(Math.random() * PASSA_V.length)].split('{N}').join(mostra));
        avisa(o, 'nome_do_rodizio_no_texto');
      }
    }
    // Ricardo 22/12 12h39: a Monica nao pode transferir sem avisar o cliente. Se o texto da triagem nao anuncia o encaminhamento
    // (cita o vendedor ou diz que passou/encaminhou/a equipe responsavel vai cuidar), nao envia nada, nao muda status e fica no painel.
    // 23/12 (recesso 24-27/12): na retomada, se o cliente escreveu ha mais de ~24 h, o WhatsApp nao entrega texto livre.
    // JANELA_FECHADA = 'transfere': define o vendedor, transfere e poe Em Atendimento sem mensagem (o vendedor retoma por template); 'painel': nao age.
    const JANELA_FECHADA = 'painel'; // 23/12 20h: sem texto livre com a janela fechada; a retomada por template e outra etapa (depende do template)
    const janelaFechada = !!(c.evento && c.evento.JanelaFechada === true);
    if (janelaFechada) {
      if (JANELA_FECHADA !== 'transfere' || !vend || false) { naoDesfazer = true; o.ignorado = true; throw new Error(vend ? 'janela_24h_fechada' : 'janela_24h_fechada_sem_vendedor'); }
      triagem = []; vendedor = []; avisa(o, 'janela_24h_fechada_transferido_sem_mensagem');
    }
    if (vend && !janelaFechada) {
      const tt = ' ' + limpa(triagem.join(' ')) + ' ';
      if (histExcluido && histExcluido.length >= 3 && tt.indexOf(' ' + histExcluido + ' ') >= 0) { naoDesfazer = true; o.ignorado = true; throw new Error('texto_cita_quem_nao_recebe'); }
      const pv = limpa(vend.nome).split(' ')[0];
      // 22/12 (proposta): exige o NOME do vendedor de destino (ja com ferias/apelidos). Frases genericas ("equipe responsavel") nao bastam.
      // Se o primeiro nome e de mais de um operador ativo (ex.: Maria), exige os dois primeiros nomes.
      const nv = limpa(vend.nome).split(' ').filter(Boolean);
      const repetido = (ops || []).filter(function (op) { return limpa(op.nome).split(' ')[0] === nv[0]; }).length > 1;
      const chave = repetido && nv.length > 1 ? nv.slice(0, 2).join(' ') : nv[0];
      const anuncia = !!pv && pv.length >= 3 && tt.indexOf(' ' + chave + ' ') >= 0;
      if (!anuncia) { naoDesfazer = true; o.ignorado = true; throw new Error('texto_nao_avisa_transferencia'); }
    }
    // Filtro de vendedores (Ricardo 21/12): Nicole por qualquer regra + qualquer vendedor quando o prescritor citado esta na planilha (regra receita, confirmacao 100%).
    // Fora disso (canal, historico de outro vendedor, Canal Aberto) a Monica nao toca no atendimento.
    const VENDEDORES = ['nicole'];
    const LIBERA_RECEITA = true;
    const LIBERA_CANAL = true; // Ricardo 21/12 17h55: libera atendimento por canal (especialidade/parceria da planilha)
    const TODOS_VENDEDORES = true; // Ricardo 22/12: piloto aberto para todos os vendedores, qualquer regra (receita, canal, historico)
    // Ricardo 22/12 14h29: sem vendedor, a Monica so responde duvida de HORARIO DE FUNCIONAMENTO (nao transfere, nao muda status).
    // Retirada, pagamento, entrega, orcamento e qualquer outro pedido no mesmo bloco continuam sem envio.
    const LIBERA_DUVIDA_HORARIO = true;
    const txtCli = limpa((c.evento && c.evento.Texto) || '');
    const ehHorario = /\b(horario|horarios|que horas|ate que hora|ate quando|abre|abrem|abert[oa]s?|fecha|fecham|fechad[oa]|funciona|funcionam|funcionamento|expediente|atendem|sabado|domingo|feriado)\b/.test(txtCli);
    const outroPedido = /\b(orcamento|orcar|cotacao|receita|formula|formulas|pedido|pedidos|entrega|entregar|retirar|retirada|buscar|pronto|pronta|prontos|prontas|pagamento|pagar|pix|link|cartao|boleto|valor|valores|preco|precos|quanto|custa|manipular|manipulacao|comprar|repetir|produto|produtos|capsula|capsulas)\b/.test(txtCli);
    const SO_RESPONDE = (LIBERA_DUVIDA_HORARIO && !vend && (r.intencao === 'duvida_horario' || r.intencao === 'duvida_simples') && ehHorario && !outroPedido && txtCli.length <= 300 && passada < 2) || (conduzir && !vend);
    // 24/12: duvida conduzida fica em Triagem e termina com a pergunta "mais alguma duvida?"
    const CONDUZ = LIBERA_DUVIDA_CONDUZ && SO_RESPONDE;
    if (!vend && (r.intencao === 'duvida_horario' || r.intencao === 'duvida_simples') && !SO_RESPONDE) avisa(o, 'duvida_simples_nao_e_horario');
    const permitido = vend ? (TODOS_VENDEDORES || VENDEDORES.some(function (v) { return limpa(vend.nome).split(' ')[0] === v; }) || (LIBERA_RECEITA && o.regra === 'receita') || (LIBERA_CANAL && o.regra === 'canal')) : (SO_RESPONDE || PERGUNTA || VENDEDORES.indexOf('canal_aberto') >= 0);
    if (!permitido) { naoDesfazer = true; o.ignorado = true; throw new Error(vend ? 'vendedor_fora_da_lista' : 'canal_aberto_desligado'); }
    const at = c.at;
    // Confere de novo antes de enviar qualquer coisa (o Sandbox pode ter levado ate 2,5 min).
    if (conf.coletor_ok !== true) throw new Error('coletor_atrasado');
    if (respondeu[String(c.conversa_id)] === true) throw new Error('atendente_ja_respondeu');
    const a0 = await buscaNumero(o, at);
    if (!a0) throw new Error('atendimento_sumiu_da_busca');
    const jaTriagem = passada >= 2 && emTriagem(a0); // ja posto em Triagem pela Monica na pergunta anterior
    if (Number(a0.status) !== 1 && !jaTriagem) { naoDesfazer = true; throw new Error('status_mudou_antes_de_enviar'); }
    if (!semDono(a0)) { naoDesfazer = true; throw new Error('atendente_assumiu_antes_de_enviar'); }
    // So agora marca Triagem (antes era no inicio). Se o PUT falhar ou nao responder, confere e devolve para Novo.
    let st = { statusCode: 200, body: {} };
    if ((!SO_RESPONDE || CONDUZ) && !jaTriagem) try { st = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: ST_TRIAGEM.status, statusAtendimentoId: ST_TRIAGEM.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 }); }
    catch (e2) { emTriagemPorMim = true; throw new Error('status_triagem_sem_resposta'); }
    if (st.statusCode !== 200 || (st.body && st.body.sucesso === false)) { emTriagemPorMim = true; throw new Error('status_triagem_falhou_' + st.statusCode); }
    if ((!SO_RESPONDE || CONDUZ) && !jaTriagem) { emTriagemPorMim = true; o.etapa = 'status_triagem'; }
    if (CONDUZ && retHora) { const txR = sorteia(RET_V).split('{FECHA}').join(String(FECHA_HOJE)); triagem = passada < 2 ? [sorteia(RET_OI), txR] : [txR]; avisa(o, 'texto_retirada_regra_16h'); }
    // 31/12 (caso 10719430, Ricardo "pode sim"): na duvida conduzida nao ha transferencia; o Sandbox citou a vendedora do historico (Ariadine, de ferias) e disse que ela ia assumir.
    // Tira tambem frases que citam qualquer vendedor (lista, ferias, rodizio) ou que falam em apresentar/assumir/acompanhar. O primeiro nome do cliente nao conta.
    const NOMES_VEND = ['matheus', 'thais', 'joao', 'camila', 'angel', 'nathan', 'maria amelia', 'raphael', 'guilherme', 'maria carolina', 'carol', 'nicole', 'luana', 'ariadine', 'arilton', 'junior', 'bruna', 'poliana', 'poliane', 'giliarde', 'glaucia'];
    const nomeCliC = limpa((c.at && c.at.nomeCliente) || '').split(' ')[0];
    const citaVendC = function (f) { const lf = ' ' + limpa(f) + ' '; return NOMES_VEND.some(function (n) { return n !== nomeCliC && lf.indexOf(' ' + n + ' ') >= 0; }) || /\b(apresento|apresentar|assumir|assume|acompanhou|acompanha|acompanhar|cuidar de tudo|quem vai cuidar)\b/.test(lf); };
    if (CONDUZ) { const rxP = /(passei|passando|vou passar|encaminh|transfer|direcion|repass|vendedor|vendedora|colega|equipe vai|time vai)/i; const antesC = triagem.join('\n'); triagem = triagem.map(function (t) { return String(t).split(/(?<=[.!?])\s+/).filter(function (f) { return !rxP.test(f) && !citaVendC(f); }).join(' ').trim(); }).filter(function (t) { return t.length > 0; }); if (triagem.join('\n') !== antesC) avisa(o, 'conduz_tirou_frase_de_passagem'); if (!triagem.length) { naoDesfazer = !emTriagemPorMim; throw new Error('conduz_texto_vazio'); } }
    if (CONDUZ && triagem.length) { const ult = triagem.length - 1; if (!/\?\s*$/.test(triagem[ult])) triagem[ult] = triagem[ult].replace(/\s+$/, '') + '\n\n' + sorteia(PERG_MAIS); }
    const numEmp = String(c.numero_empresa || '').replace(/\D/g, '');
    const envia = async function (texto) {
      const corpo = { Remetente: { id: at.recebedorId, identificador: numEmp, provedorDescricao: 'dialog360' }, assunto: '', atendenteId: roboId, atendenteNome: roboNome, atendimentoId: at.id, clienteId: at.clienteId, clienteNome: at.nomeCliente, dddCliente: at.dddCliente, ddiCliente: at.ddiCliente, filialId: FILIAL, origem: 2, statusAtendimentoSugeridoId: null, telefoneCliente: at.telefoneCliente, telefoneId: at.telefoneId, tenantId: TENANT, texto: texto, tipoMensagem: 0 };
      const x = await fc(o, 'mensagem', { method: 'POST', url: API + '/atendimentos/api/mensagem', headers: H, body: corpo, json: true, returnFullResponse: true, timeout: 20000 });
      if (x.statusCode !== 200 || (x.body && x.body.sucesso === false)) throw new Error('envio_falhou_' + x.statusCode);
      o.enviadas++;
    };
    const status = async function (s) {
      const x = await fc(o, 'atualizarStatus', { method: 'PUT', url: API + '/atendimentos/api/atendimento/atualizarStatus/' + at.id, headers: H, body: { status: s.status, statusAtendimentoId: s.id, manterAtendente: true, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
      return x.statusCode === 200 && !(x.body && x.body.sucesso === false);
    };
    for (let k = 0; k < triagem.length; k++) { if (k) await dorme(6000); await envia(triagem[k]); }
    o.etapa = 'triagem_enviada';
    if (o.leitura) o.leitura.texto_enviado = triagem.join('\n\n').slice(0, 4000); // painel: texto como saiu (depois de ferias/apelidos/rodizio)
    if (CONDUZ) { encaminhado = true; o.etapa = 'duvida_' + (aposDuvida ? duvidaN + 1 : 1); avisa(o, 'duvida_conduzida_aguardando_cliente'); }
    else if (SO_RESPONDE) { encaminhado = true; o.etapa = 'respondeu_duvida_horario'; avisa(o, 'so_respondeu_duvida_horario'); }
    else if (PERGUNTA) { encaminhado = true; o.etapa = 'pergunta_' + perguntaN; avisa(o, 'perguntou_aguardando_cliente'); } // fica em Triagem, sem transferir
    else if (!vend) {
      if (!(await status(ST_CANAL_ABERTO))) throw new Error('status_canal_aberto_falhou');
      encaminhado = true; o.etapa = 'canal_aberto';
      // Teste do risco 4: o envio como robo trocou o responsavel? Se havia um dono antes (orcamentista), devolve a ele; senao so registra.
      const a2 = await buscaNumero(o, at).catch(function () { return null; });
      if (a2 && roboId && a2.atendenteId === roboId && a0.atendenteId !== roboId) {
        avisa(o, 'robo_ficou_responsavel');
        if (a0.atendenteId) { await fc(o, 'transfere_volta', { method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + at.id, headers: H, body: { atendenteId: a0.atendenteId, atendenteNome: a0.atendenteNome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 }).catch(function () { return null; }); avisa(o, 'devolvido_ao_dono_anterior'); }
      }
    } else {
      const t = await fc(o, 'transfere', { method: 'PUT', url: API + '/atendimentos/api/atendimento/transfereAtendimento/' + at.id, headers: H, body: { atendenteId: vend.id, atendenteNome: vend.nome, tenantId: TENANT }, json: true, returnFullResponse: true, timeout: 15000 });
      if (t.statusCode !== 200 || (t.body && t.body.sucesso === false)) throw new Error('transferencia_falhou_' + t.statusCode);
      encaminhado = true; o.etapa = 'transferido';
      const transferidoEm = new Date().toISOString();
      if (!(await status(ST_TRIAGEM))) avisa(o, 'status_triagem_apos_transferir_falhou');
      // Segue para a fase 2 mesmo sem mensagem do vendedor, para o status ir a Em Atendimento (21/12: caso das 18h41 ficou em Triagem).
      o.seguir = true; o.ctx = { at: at, numEmp: numEmp, roboId: roboId, roboNome: roboNome, vendId: vend.id, vendNome: vend.nome, vendedor: vendedor, transferido_em: transferidoEm, textos: triagem };
      if (!vendedor.length) avisa(o, 'sem_mensagem_do_vendedor');
    }
  } catch (e) {
    if (String((e && e.message) || e) === 'fora_ok') { o.seguir = false; saida.push({ json: o }); continue; }
    o.erro = String((e && e.message) || e).slice(0, 200); o.seguir = false;
    if (o.ignorado) { o.motivo_ignorado = o.erro; }
    // Falhou depois de pôr em Triagem e antes de encaminhar: devolve para Novo (so se ainda em Triagem e sem dono).
    if (!encaminhado && !naoDesfazer && c.at && emTriagemPorMim) await desfazer(o, c.at);
  }
  saida.push({ json: o });
}
return saida;
