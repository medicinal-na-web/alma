// MONA 0 - REGRA GERAL (Ricardo 31/12 9h15 "sim, ja coloque como regra"): na reabertura depois de periodo fechado, quem escreveu com a loja
// fechada e ficou com as 24 h vencidas recebe tp_retomada_atendimento_2. LIGADO 31/12 10h (Ricardo: "quero que ja seja automatico pela monica"); so envia a partir de seg 04/01 8h05 (INICIO).
// Travas: so dia util de atendimento, das 8h05 as 11h59; so com a fila da retomada normal vazia; 1 envio por cliente a cada 7 dias
// (tabela "ALMA mona0 envios", inclusive recusas); confere no FC (Novo sem dono) no no seguinte; lote de LOTE a cada 15 min.
const LIGADO = true, LOTE = 20;
const INICIO = '2027-01-04'; // nada sai antes da reabertura de 04/01
const GRUPOS = ['pedido_claro']; // 28/12 8h52: so pedido claro (saudacao, so arquivo e anuncio sem pergunta ficam de fora)
const SO = []; // lista manual opcional (cliente cifrado); vazia = todos os que passam nas travas
const MODELO = 'tp_retomada_atendimento_2';
const TEXTO = 'Ol\u00e1! Aqui \u00e9 da Medicinal.\n\nRecebemos seu contato e j\u00e1 estamos prontos para responder.\n\nPodemos continuar o atendimento por aqui?';
const FERIADOS = ['2026-12-25', '2026-12-26', '2027-01-01', '2027-01-02']; // manter igual ao FER da consulta
if (!LIGADO) return [];
const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date());
const g = t => (f.find(x => x.type === t) || {}).value;
const hoje = g('year') + '-' + g('month') + '-' + g('day'), wd = g('weekday'), min = Number(g('hour')) * 60 + Number(g('minute'));
if (hoje < INICIO) return [];
if (wd === 'Sun' || wd === 'Sat' || FERIADOS.indexOf(hoje) >= 0) return [];
if (min < 485 || min >= 720) return [];
const dig = v => String(v || '').replace(/[^0-9]/g, '');
const fone = x => { const d = dig(x); return d.startsWith('55') ? d : '55' + d; };
const cifra = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const lista = $('Quem espera com a janela fechada').all().map(i => i.json);
const fila = Number((lista[0] || {}).fila_recesso || 0);
if (fila > 0) return [];
const lote = new Date().toISOString().slice(0, 16);
const desde = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 16);
const clienteFeito = {}; $input.all().forEach(i => { const j = i.json || {}; if (j.chave && String(j.lote || '') >= desde) clienteFeito[j.chave] = 1; });
const item = (j, para) => { const de = dig(j.de), linha = de.slice(-4); return { envio_id: cifra(j.chave || para) + '|' + linha, cliente: cifra(j.chave || para), ult: String(j.ult || ''), grupo: j.grupo || '', rota: linha === '4719' ? 'mensageria' : 'fc', lote, nrpedido: dig(j.atendimento).replace(/^0031/, '').slice(-8), mobi_corpo: { para, de, texto: TEXTO }, modelo: { nome: MODELO, parametros: [] }, aceita_novo: true }; };
const porCliente = {};
lista.filter(j => j.de && j.fone && j.chave && GRUPOS.indexOf(j.grupo) >= 0).map(j => item(j, fone(j.fone))).forEach(x => { const a = porCliente[x.cliente]; if (!a || x.ult > a.ult) porCliente[x.cliente] = x; });
const todos = Object.values(porCliente).filter(x => !clienteFeito[x.cliente] && (!SO.length || SO.indexOf(x.cliente) >= 0));
// FC primeiro, 4719 (mensageria) por ultimo; mais antigos primeiro
todos.sort((a, b) => (a.rota === b.rota ? a.ult.localeCompare(b.ult) : (a.rota === 'fc' ? -1 : 1)));
return todos.slice(0, LOTE).map(j => ({ json: j }));
