// MONAREPETE - Entende a mensagem do cliente e monta a consulta (so SELECT).
// Nao envia nada. Etapas: inicio -> repete_pergunta (pediu o numero) -> repete_ativo (pediu o ativo)
// -> repete_confirma (mostrou a formula) | repete_escolhe (mostrou a lista)
// -> repete_opcoes (pediu ao robo mais de uma quantidade; espera a escolha) -> repete_escolha (repetiu a escolha e espera o sim).
// repete_outra: o cliente disse que as fotos sao de formulas diferentes; espera o numero, o ativo ou a foto da outra.
// 26/12 (Ricardo): sem o numero, acha pelo ativo e pelo tipo (especie). A varredura de 30 dias mostrou que so ~2% escrevem o numero.
const LIBERADOS = ['4544']; // fim do telefone liberado para o teste (numero de teste do Ricardo)
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const SIM = /^(s|sim|isso|isso mesmo|essa|e essa|exato|exatamente|pode|pode ser|ok|certo|correto|confirmo|essa mesma|isso ai|perfeito|claro|beleza|blz|uhum|aham)\b/;
const NAO = /^(nao|n|nada|errado|outra|nenhuma)\b|nao e essa|nao eh essa|nao e esta/;
const MUDA = /(mudar|trocar|alterar|aumentar|diminuir|tirar|acrescentar|incluir|sem o|sem a|dobro|metade|outra dose|outra quantidade|mais capsula|menos capsula|\b(mas|porem|so que)\b|\d+\s*(capsula|cap|cp|comprimido|sache|envelope|dose|pote|frasco|unidade|ml\b|g\b|grama|dias\b|mes(es)?\b))/;
const DESVIO = /(preco|valor|quanto (fica|custa|sai)|desconto|prazo|quando fica|entrega|frete|motoboy|sedex|pix|cartao|parcel)/;
const MAIS_UMA = /\b(tambem|tbm|tb|mais (a|o|uma|um|outra|outro)|e (a|o|uma|um)? ?(outra|outro)|e (a|o) d[aeo])\b/;
// Numero sem a serie na 1a mensagem: so quando ele diz que e a formula, para nao confundir com CEP ou telefone.
const NUMERO_DITO = /\b(requisic\w*|formula|numero|rotulo|repetir|repete)( (a|o|da|do|de|numero|n|no|e|eh|formula|minha))*[ :#.º°]*\d{5,7}(?!\d|\s*(mg|mcg|ml|g|ui)\b)/;
const NAOSEI = /(nao (sei|lembro|tenho|achei|acho)|perdi|joguei|nao tem|sem (o|a) (pote|embalagem|rotulo|frasco|caixa))/;
// Mudanca pedida ja na busca: vai ao vendedor. Quantidade (60 capsulas) e conferida com a formula achada, em "Monta a resposta".
const MUDA_BUSCA = /\b(mudar|trocar|alterar|aumentar|diminuir|tirar|tirando|retirar|acrescentar|acrescentando|adicionar|incluir|dobro|metade|outra dose|no lugar|menos (o|a|os|as)|sem (o|a|os|as) (?!pote|embalagem|rotulo|frasco|caixa|numero|receita))\b|\b(para|pra|por)\s*\d+\s*(dias|mes|meses)\b/;
const ULTIMO = /(ultim[ao]s? (pedido|formula|compra|receita|vez|manipulac|requisic|medicac)|(pedido|formula|compra|receita|vez|mes) (anterior|passad[ao])|mesmo pedido|mesma receita|(meu|o) ultimo)/;

// Regra do Ricardo (26/12 18h23): quantidade (capsulas, comprimidos, saches, unidades) e numero de potes o robo muda; o resto vai ao vendedor.
// Acha "60 capsulas", "2 potes" etc. Devolve tambem o texto sem essas partes, para ver se o cliente pediu mais alguma coisa.
const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
const VERBO = '(?:(?:quero |queria |gostaria de |pode |so )?(?:mudar|mudando|trocar|trocando|alterar|alterando|aumentar|aumentando|diminuir|diminuindo)(?: (?:a|o|as|os|so|de|da|das|do|dos|quantidade|qtd|numero|volume|potes?|capsulas?|saches?|\\d{1,3}))* (?:para|pra|por|com) )?';
const RE_VEZ = /\b(em vez|ao inves|no lugar) d[eao]s? \d{1,3}( (capsulas?|caps?|cps?|comprimidos?|saches?|sachets?|envelopes?|unidades?|potes?|frascos?))?\b/g;
const RE_QTD = new RegExp(VERBO + '\\b(\\d{1,4})\\s*(capsulas?|caps?|cps?|comprimidos?|saches?|sachets?|envelopes?|unidades?)\\b', 'g');
const RE_POTES = new RegExp(VERBO + '\\b(\\d{1,3}|um|uma|dois|duas|tres|quatro|cinco|seis)\\s*(potes?|frascos?)\\b', 'g');
// "60 e 90 capsulas", "de 60 ou de 90 capsulas", "1 ou 2 potes": repete a unidade em cada numero. Com 2 ou 3 digitos, para nao confundir com o numero da opcao.
const LIGA = '(?:\\s*,\\s*|\\s*/\\s*|\\s+)(?:(?:e|ou|tambem|de|com|outr[oa]|um|uma|a|as)\\s+)*';
const RE_VARIAS = new RegExp(`\\b(\\d{2,3}(?:${LIGA}\\d{2,3})+)\\s*(capsulas?|caps?|cps?|comprimidos?|saches?|sachets?|envelopes?|unidades?)\\b`, 'g');
const N_POTE = '(?:\\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis)';
const RE_VARIOS_POTES = new RegExp(`\\b(${N_POTE})\\s+(?:e|ou)\\s+(?:com\\s+|de\\s+)?(${N_POTE})\\s*(potes?|frascos?)\\b`, 'g');
function pedeQuantidade(t, naLista) {
  t = t.replace(RE_VARIAS, (_, ns, u) => ns.match(/\d+/g).map(n => `${n} ${u}`).join(' e '));
  if (!naLista) t = t.replace(RE_VARIOS_POTES, '$1 $3 e $2 $3');
  let resto = t.replace(RE_VEZ, ' '); const qs = new Set(), ps = new Set(); let unidade = null;
  resto = resto.replace(RE_POTES, (_, n) => { ps.add(NUM[n] || +n); return ' '; });
  resto = resto.replace(RE_QTD, (_, n, u) => { qs.add(+n); unidade = /^(sache|sachet|envelope)/.test(u) ? 'sache' : /^unidade/.test(u) ? null : 'capsula'; return ' '; });
  // Varias quantidades = opcoes para o cliente comparar (Ricardo, 27/12). So uma das duas pode variar: "1 de 60 e 2 de 90" vai ao vendedor.
  const varias = Math.max(qs.size, ps.size) > 1, igualTambem = /\b(tambem|tbm|tb|alem d[aeo]|mais uma opcao)\b/.test(resto);
  const confuso = (qs.size > 1 && ps.size > 1) || Math.max(qs.size, ps.size) > 4 || (varias && /\b(\d+|um|dois|duas|tres) de\b/.test(resto)) || [...qs].some(n => n < 1 || n > 360) || [...ps].some(n => n < 1 || n > 12);
  let opcoes = null;
  if (varias) opcoes = (qs.size > 1 ? [...qs] : [[...qs][0] || null]).flatMap(q => (ps.size > 1 ? [...ps] : [[...ps][0] || null]).map(p => ({ quantidade: q, potes: p })));
  else if (qs.size + ps.size && igualTambem) opcoes = [{ quantidade: null, potes: null }, { quantidade: [...qs][0] || null, potes: [...ps][0] || null }];
  return { opcoes, quantidade: !opcoes && qs.size ? [...qs][0] : null, potes: !opcoes && ps.size ? [...ps][0] : null, unidade, confuso, resto, tem: qs.size + ps.size > 0 };
}
// Na confirmacao, so estas palavras podem sobrar ao lado da quantidade. Qualquer outra (dose, mais forte, sem X, 60 dias) vai ao vendedor.
const PODE_SOBRAR = new Set('s sim isso mesmo mesma essa esse e exato exatamente pode ser ok certo correto confirmo ai perfeito claro beleza blz uhum aham nao so somente apenas que mas porem agora dessa desta vez quero queria gostaria prefiro preciso de do da dos das com em cada a o as os um uma favor por me faz fazer manda mandar coloca vou querer obrigado obrigada oi bom boa dia tarde noite ou tambem tbm tb alem opcao opcoes orcamento orcamentos orcar comparar ver as duas os dois igual'.split(' '));

// Tipo dito pelo cliente. ESP = especies que casam. As 5 e 6 se misturam com as outras (Ricardo, 26/12):
// nunca saem pela especie, so quando a unidade diz claramente que e outra coisa (ex.: creme pedido, formula em capsulas).
const TIPOS = {
  capsula: { re: /\b(capsulas?|caps?|comprimidos?|cps?)\b/, esp: ['1'], uni: ['CAP', 'CP'] },
  sache: { re: /\b(saches?|sachets?|envelopes?)\b/, esp: ['15'], uni: ['ENV'] },
  dermato: { re: /\b(cremes?|gel|geis|locao|locoes|loc[ao]es|serum|pomadas?|shampoos?|xampus?|sabonetes?|emulsao|tonico)\b/, esp: ['2', '3', '4'], naoUni: ['CAP', 'CP', 'ENV'] },
  diferenciada: { re: /\b(strips?|filmes?|gomas?|chocolates?|pastilhas?|sublingual|orodispersiveis|orodispersivel|gotas|xarope|spray)\b/, esp: [] }
};
const lista = a => a.map(x => `'${x}'`).join(',');
const sqlTipo = k => { const p = TIPOS[k], e = `TRIM(CAST(r.TPFORMAFARMA AS VARCHAR(5)))`, u = `UPPER(TRIM(COALESCE(r.UNIVOL, '')))`;
  const outras = `(${e} IN ('5','6')${p.uni ? ` AND ${u} IN (${lista(p.uni)})` : ''}${p.naoUni ? ` AND ${u} NOT IN (${lista(p.naoUni)})` : ''})`;
  return p.esp.length ? `(${e} IN (${lista(p.esp)}) OR ${outras})` : outras; };

// Palavras do pedido que nao sao ativo.
const PARADAS = new Set(('a o de da do das dos e com que era minha meu minhas meus formula formulas formulacao formulacoes quero quer queria repetir repete repita repetido repeticao refazer refaz renovar manipular manipulacao manipulado manipulada essa esse essas esses isso aquela aquele aquelas aqueles uma um uns umas tinha tem tenho acho foi fiz fizemos feito feita pra para por favor gentileza ' +
  'oi ola bom boa dia tarde noite tudo bem mg mcg ml pote potes frasco sim nao mais menos agora aqui ainda mesmo mesma dela dele nome numero sei lembro gostaria preciso precisava precisando poderia podem pode consegue conseguem conseguir vou vamos voce voces fazer faz favor pedido pedidos pedir receita receitas remedio remedios medicamento medicamentos medicacao produto produtos ' +
  'novo novamente outra outro vez ultima ultimo ultimas ultimos anterior passado passada compra comprar comprei orcamento orcar valor quanto fica custa enviar envia mandar manda passar passa solicitar solicito encomendar somente apenas so tambem como quando qual quais onde capsula capsulas caps comprimido comprimidos sache saches sachet envelope envelopes creme cremes gel locao locoes serum pomada shampoo xampu sabonete ' +
  'emulsao tonico strip strips filme filmes goma gomas chocolate pastilha sublingual gotas xarope spray doutor doutora medico medica nutricionista obrigado obrigada mes meses dias hoje amanha urgente acabou acabando terminou uso usei usava tomo tomar tomava tomando filho filha mae pai marido esposa cabelo pele rosto dormir sono unidades unidade dose doses igual igualzinha verdade achei embalagem rotulo caixa perdi joguei fora esqueci chama chamava base ativo ativos componente algum alguma assim daquele daquela vitamina vitaminas suplemento estou estava esta estao entao porque tipo seria sera sobre aquilo parece sabe saber lembra lembrar olhar rotulos atendente falar conta pouco muito certo certeza unica unico primeira segunda terceira sempre comecar continuar cliente nossa nosso foto fotos imagem segue anexo print').split(' '));
const CURTOS = { b12: ['B12', 'COBALAMIN'], nac: ['ACETILCISTEINA', 'N-ACETIL', 'NAC '], dhea: ['DHEA', 'PRASTERONA'], gaba: ['GABA'], zma: ['ZMA'], cbd: ['CBD', 'CANABIDIOL'], peg: ['PEG ', 'POLIETILENOGLICOL'], coq10: ['COENZIMA', 'UBIQUIN'], q10: ['COENZIMA', 'UBIQUIN'], htp: ['HTP'], msm: ['MSM'], dmae: ['DMAE'], whey: ['WHEY'], pqq: ['PQQ', 'PIRROLOQUINOLINA'], '5htp': ['HTP'], iodo: ['IODO', 'IODETO'] };
const limpaSql = s => String(s).toUpperCase().replace(/[^A-Z0-9 \-]/g, '').slice(0, 30);
// Cada termo e uma lista de nomes possiveis no cadastro.
function termos(t) {
  const out = [];
  for (const m of t.matchAll(/\bvit(?:amina)?s?\.?\s+(b\s?\d{1,2}|[acdek]\s?\d?)\b/g)) { const v = m[1].replace(/\s/g, '').toUpperCase(); out.push(v === 'B12' ? CURTOS.b12 : [`VITAMINA ${v}`, `VIT ${v}`, `VIT. ${v}`.replace('.', '')]); }
  for (const w of t.split(/[^a-z0-9]+/)) if (CURTOS[w] && !out.includes(CURTOS[w])) out.push(CURTOS[w]);
  if (/\bvitaminas?\b/.test(t) && !out.length) out.push(['VITAMINA', 'VIT ']);
  const palavras = [...new Set(t.replace(/[^a-z ]/g, ' ').split(/\s+/))].filter(w => w.length >= 5 && !PARADAS.has(w) && !CURTOS[w]);
  for (const w of palavras.sort((a, b) => b.length - a.length)) out.push([w.length > 6 ? w.slice(0, 6) : w]); // "magnesio" acha "MAGNESIO QUELATO"
  return out.slice(0, 5).map(a => [...new Set(a.map(limpaSql))]);
}

// "2 potes" dito depois de mostrar 60 e 90 vale para as duas; quantidade nova troca as opcoes.
function juntaOpcoes(muda, e) {
  if (muda.opcoes) return muda.opcoes.map(o => ({ quantidade: o.quantidade || (o.potes && !e.opcoes && e.quantidade) || null, potes: o.potes || (o.quantidade && !e.opcoes && e.potes) || null }));
  return e.opcoes && !muda.quantidade && muda.potes ? [...new Set(e.opcoes.map(o => o.quantidade))].map(q => ({ quantidade: q, potes: muda.potes })) : null;
}

// O cliente recebeu as opcoes e diz qual quer. Na duvida, pergunta uma vez ou vai ao vendedor; nunca adivinha.
// Cada opcao guarda q (quantidade), p (potes) e t (total de capsulas, quando a dose tem mais de uma).
const ORDINAL = { primeira: 0, primeiro: 0, segunda: 1, segundo: 1, terceira: 2, terceiro: 2, quarta: 3, quarto: 3 };
const SOBRA_ESCOLHA = new Set('s sim isso mesmo mesma essa esse e exato exatamente pode ser ok certo correto confirmo perfeito claro beleza blz nao n so somente apenas mas entao quero queria gostaria prefiro escolho vou querer ficar fico fica com de do da dos das a o as os um uma por favor me faz manda mandar opcao opcoes numero orcamento capsula capsulas cap caps comprimido comprimidos sache saches envelope envelopes unidade unidades dose doses pote potes frasco frascos obrigado obrigada oi bom boa dia tarde noite seguir fechar vamos acho que melhor eu'.split(' '));
function entendeEscolha(t, ops, escolhida) {
  if (DESVIO.test(t) || /\?/.test(t)) return { acao: 'vendedor', motivo: 'pergunta_sobre_as_opcoes' };
  if (/\b(nenhum|nenhuma|desist\w*|cancela\w*|deixa pra la|nao vou querer|nao quero mais)\b/.test(t)) return { acao: 'vendedor', motivo: 'nao_quis_as_opcoes' };
  const todas = /\b(todas|todos|ambas|ambos|as duas|os dois|as tres|os tres|as quatro)\b/;
  let resto = t.replace(/\b(nao|sem) (quero |a |o |de |as |os |mais )+\d{1,3}\b/g, ' ? '); // "nao quero a de 90" nao e escolher a de 90
  if (resto.includes('?')) return { acao: 'perguntar_escolha' };
  if (todas.test(resto)) { resto = resto.replace(todas, ' '); return resto.split(/[^a-z0-9]+/).filter(Boolean).every(w => SOBRA_ESCOLHA.has(w)) ? { acao: 'confirmar_escolha', indices: ops.map((_, k) => k) } : { acao: 'vendedor', motivo: 'escolha_nao_entendida' }; }
  const ix = new Set(); let perdido = false;
  const poe = l => { if (l.length === 1) ix.add(l[0]); else perdido = true; };
  const quais = f => ops.map((o, k) => f(o) ? k : -1).filter(k => k >= 0);
  // "2 potes de 60": as duas coisas juntas; depois cada uma sozinha
  resto = resto.replace(new RegExp(`\\b(${N_POTE})\\s*(?:potes?|frascos?)(?:\\s*(?:de|com)\\s*(\\d{1,4}))?\\b`, 'g'), (_, p, q) => { const n = NUM[p] || +p; poe(quais(o => o.p === n && (!q || o.q === +q || o.t === +q))); return ' '; });
  resto = resto.replace(/\b(?:opcao|numero)\s*([1-9])\b/g, (_, n) => { poe(+n <= ops.length ? [+n - 1] : []); return ' '; });
  resto = resto.replace(/\b(primeir[ao]|segund[ao]|terceir[ao]|quart[ao])\b/g, (_, w) => { poe(ORDINAL[w] < ops.length ? [ORDINAL[w]] : []); return ' '; });
  resto = resto.replace(/\b\d{1,4}\b/g, n => {
    const porQtd = quais(o => o.q === +n || o.t === +n), porPote = quais(o => o.p === +n), porOrdem = +n >= 1 && +n <= ops.length ? [+n - 1] : [];
    if (porQtd.length) poe(porQtd); // "a de 60"
    else if (porOrdem.length && new Set(ops.map(o => o.p)).size > 1 && porPote.join() !== porOrdem.join()) perdido = true; // "a 2": opcao 2 ou 2 potes?
    else poe(porOrdem);
    return ' ';
  });
  const estranho = resto.split(/[^a-z0-9]+/).filter(Boolean).some(w => !SOBRA_ESCOLHA.has(w));
  if (estranho) return { acao: 'vendedor', motivo: 'escolha_nao_entendida' };
  if (perdido) return { acao: 'perguntar_escolha' };
  const indices = [...ix].sort((a, b) => a - b);
  if (escolhida && SIM.test(t) && !NAO.test(t) && (!indices.length || indices.join() === escolhida.join())) return { acao: 'escolha_confirmada', indices: escolhida };
  return indices.length ? { acao: 'confirmar_escolha', indices } : { acao: 'perguntar_escolha' };
}

// Foto lida pela IA (no "Junta a leitura da foto"): so formulas, sem dado de pessoa. Cada ativo guarda os nomes possiveis no cadastro.
// Com numero, procura pela chave. Sem numero (receita), procura no historico do cliente pelos ativos; a conferencia de ativos e doses e na resposta.
function preparaFoto(foto) {
  const fs = (foto.formulas || []).slice(0, 9).map(f => {
    const m = String(f.requisicao || '').replace(/\s/g, '').match(/^(\d{5,7})(?:[-\/.](\d{1,2}))?$/);
    return { imagens: f.imagens || [], requisicao: m ? +m[1] : null, serie: m && m[2] ? String(+m[2]) : null, completos: f.completos !== false, ativos: (f.ativos || []).slice(0, 30).map(a => ({ nome: String(a.nome || '').slice(0, 60), dose: String(a.dose || '').slice(0, 20), ts: termos(norm(a.nome)) })) };
  }).filter(f => f.requisicao || f.ativos.some(a => a.ts.length));
  const vistas = new Map(); // duas fotos do mesmo rotulo
  return fs.filter(f => { const k = f.requisicao ? `${f.requisicao}-${f.serie}` : f.ativos.map(a => a.nome + a.dose).join('|'), v = vistas.get(k); if (v) { v.imagens = [...v.imagens, ...f.imagens]; return false; } vistas.set(k, f); return true; });
}

// "As fotos sao da mesma formula?" Devolve 'mesma', 'outra' ou null (nao respondeu isso).
function respondeDuvida(t) {
  if (/\bdiferentes?\b|\bnao (e|eh|sao|era) (a |o |as |os )?mesm|\boutr[ao]s? (formula|produto|remedio)|\b(e|eh|sao|era) outr[ao]s?\b|\b(dois|duas|2) (produtos?|formulas?|remedios?)\b/.test(t)) return 'outra';
  if (/\b(mesm[ao]s?|igua(l|is))\b/.test(t)) return 'mesma';
  return /^(nao|n)\b/.test(t) ? 'outra' : null;
}

const out = [];
for (const it of $input.all()) {
  const c = it.json;
  const cen = String(c.cenario || 'c').replace(/[^a-z0-9_]/gi, '').slice(0, 20);
  const pedido = String(c.pedido || '').replace(/\D/g, '');
  c.texto_cliente = String(c.texto_cliente || '').replace(/(?<!\d)(\d{2,3})\.(\d{3})(?=\s*[-\/]\s*\d{1,2}(?!\d))/g, '$1$2'); // 123.456-0
  const t = norm(c.texto_cliente);
  const r = { ...c, cen, pedido, acao: null, sql: null, liberado: LIBERADOS.some(f => String(c.telefone || '').endsWith(f)) };
  const cliPed = `(SELECT FIRST 1 m.CDCLIWEB FROM FC0M000 m WHERE m.NRPEDIDO = ${pedido || 0} AND m.CDFILPEDIDO = 31)`;
  const cols = `'${cen}' AS CEN, r.NRRQU, r.SERIER, r.CDCLI, ${cliPed} AS CLIPED, r.VOLUME, r.UNIVOL, r.QTCONT, r.QTFOR, CAST(TRIM(CAST(r.TPFORMAFARMA AS VARCHAR(5))) AS VARCHAR(5)) AS ESPECIE, CAST(r.DTRET AS VARCHAR(10)) AS DTRET, CAST(r.DTENTR AS VARCHAR(10)) AS DTENTR, TRIM(COALESCE(p.DESCR, q.DESCR)) AS COMP, i.QUANT, i.UNIDA, i.ITEMID,
 (SELECT COUNT(*) FROM FC12110 x LEFT JOIN FC03000 px ON px.CDPRO = x.CDPRO LEFT JOIN FC03000 qx ON qx.CDPRO = x.CDPRIN WHERE x.CDFIL = r.CDFIL AND x.NRRQU = r.NRRQU AND x.SERIER = r.SERIER AND (TRIM(COALESCE(px.PORTA, '')) <> '' OR px.INDSNGPC = 'S' OR TRIM(COALESCE(qx.PORTA, '')) <> '' OR qx.INDSNGPC = 'S' OR TRIM(COALESCE(x.PORTA, '')) <> '' OR COALESCE(x.QTREALPSICO, 0) > 0)) AS CTRL,
 (SELECT COUNT(*) FROM FC12110 x LEFT JOIN FC03000 px ON px.CDPRO = x.CDPRO LEFT JOIN FC03000 qx ON qx.CDPRO = x.CDPRIN WHERE x.CDFIL = r.CDFIL AND x.NRRQU = r.NRRQU AND x.SERIER = r.SERIER AND px.CDPRO IS NULL AND qx.CDPRO IS NULL) AS SEMCAD`;
  // TPCMP: C = componente, S = produto pronto (ex.: shampoo pronto; ha formulas das especies 4, 5 e 6 so com S).
  const base = `FROM FC12100 r LEFT JOIN FC12110 i ON i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER AND i.TPCMP IN ('C', 'S') LEFT JOIN FC03000 p ON p.CDPRO = i.CDPRO LEFT JOIN FC03000 q ON q.CDPRO = i.CDPRIN`;
  const doCliente = `WHERE r.CDCLI = ${cliPed} AND r.CDFIL = 1 AND r.DTENTR >= DATEADD(-12 MONTH TO CURRENT_DATE)`;
  const ordem = `ORDER BY r.DTENTR DESC, r.NRRQU, r.SERIER`;
  const vazio = `SELECT '${cen}' AS CEN, 0 AS NADA FROM RDB$DATABASE`;
  let etapa = c.etapa || 'inicio';
  // "sim, e quero tambem a de vitamina D": a mostrada fica guardada e a outra e procurada (antes o pedido saia so com a primeira).
  const maisUma = etapa === 'repete_confirma' && !c.foto && !pedeQuantidade(t).tem && !DESVIO.test(t) && !MUDA.test(t) && SIM.test(t) && MAIS_UMA.test(t);
  if (maisUma && termos(t).length) { etapa = 'repete_outra'; r.etapa = etapa; }
  else if (maisUma) { r.acao = 'perguntar_outra'; r.escolhidas = c.candidatos; r.sql = vazio; if (pedido) { out.push({ json: r }); continue; } }

  if (!pedido) { r.acao = 'vendedor'; r.motivo = 'sem_pedido'; r.sql = vazio; out.push({ json: r }); continue; }

  // Foto no meio da escolha das opcoes: nao da para saber se e outra formula.
  if (c.foto && (etapa === 'repete_opcoes' || etapa === 'repete_escolha')) { r.acao = 'vendedor'; r.motivo = 'foto_na_escolha'; r.sql = vazio; out.push({ json: r }); continue; }
  if (etapa === 'repete_opcoes' || etapa === 'repete_escolha') {
    const cand = (c.candidatos || [])[0] || {}, ops = cand.opcoes || [];
    const e = entendeEscolha(t, ops, etapa === 'repete_escolha' ? cand.escolhida : null);
    r.acao = e.acao; r.motivo = e.motivo || null; r.escolhidas = [cand]; r.indices = e.indices || null;
    r.sql = e.acao === 'vendedor' || !ops.length ? vazio : `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND r.NRRQU = ${+cand.requisicao || 0} AND r.SERIER = '${String(cand.serie).replace(/\D/g, '') || '0'}'`;
    if (!ops.length) { r.acao = 'vendedor'; r.motivo = 'sem_opcoes_guardadas'; }
    out.push({ json: r }); continue;
  }

  const muda = pedeQuantidade(t, etapa === 'repete_escolhe');
  // "quanto fica 60 e 90 capsulas?" e pedido de orcamento, nao desvio: o orcamento responde.
  if (muda.tem) muda.resto = muda.resto.replace(/\b(qual (e )?(o )?|me passa o )?(preco|precos|valor|valores|quanto (fica|ficaria|ficam|custa|sai|seria))\b/g, ' ');
  if (etapa === 'repete_confirma' || etapa === 'repete_escolhe') {
    const sobra = muda.resto.split(/[^a-z0-9]+/).filter(Boolean);
    const soQuantidade = !muda.confuso && !/\b(outra|a|as) d[eao]s? *$/.test(t.slice(0, t.search(/\d/))) && sobra.every(w => PODE_SOBRAR.has(w) || (etapa === 'repete_escolhe' && /^([1-9]|numero|opcao|primeira|segunda)$/.test(w)));
    const duvida = etapa === 'repete_confirma' && ((c.candidatos || [])[0] || {}).duvida && !DESVIO.test(t) ? respondeDuvida(t) : null;
    if (duvida === 'outra') { r.acao = 'perguntar_outra'; r.escolhidas = c.candidatos; }
    else if (duvida === 'mesma' && !muda.tem && !MUDA.test(t)) { r.acao = 'pronto_para_fila'; r.escolhidas = c.candidatos; }
    else if (DESVIO.test(muda.tem ? muda.resto : t)) { r.acao = 'vendedor'; r.motivo = 'pergunta_preco_prazo_entrega'; }
    else if (muda.tem ? soQuantidade === false : MUDA.test(t)) { r.acao = 'vendedor'; r.motivo = 'quer_mudar_formula'; }
    else if (etapa === 'repete_escolhe') {
      const cand = c.candidatos || [];
      let esc = [];
      if (/(todas|as duas|os dois|ambas|as tres)/.test(t)) esc = cand.map((_, k) => k);
      else esc = [...new Set((muda.resto.match(/\b[1-9]\b/g) || []).map(n => +n - 1))].filter(k => k < cand.length);
      if (!esc.length && muda.tem && cand.length === 1) esc = [0];
      if (esc.length) { r.acao = 'pronto_para_fila'; r.escolhidas = esc.map(k => cand[k]); }
      else if (NAO.test(t)) { r.acao = 'vendedor'; r.motivo = 'nenhuma_da_lista'; }
      else { r.acao = 'vendedor'; r.motivo = 'escolha_nao_entendida'; }
    } else {
      if (muda.tem || (SIM.test(t) && !NAO.test(t))) { r.acao = 'pronto_para_fila'; r.escolhidas = c.candidatos || []; }
      else if (NAO.test(t)) { r.acao = 'vendedor'; r.motivo = 'cliente_disse_que_nao_e'; }
      else { r.acao = 'vendedor'; r.motivo = 'confirmacao_nao_entendida'; }
    }
    if (r.acao === 'pronto_para_fila') {
      // Quantidade ou potes novos: mostra a formula mudada e espera outro sim. Da lista, a mudanca pedida antes tambem e mostrada.
      const jaMudou = r.escolhidas.some(e => e.quantidade || e.potes || e.opcoes);
      if (muda.tem || (jaMudou && etapa === 'repete_escolhe')) {
        r.escolhidas = r.escolhidas.map(e => ({ ...e, opcoes: muda.tem ? juntaOpcoes(muda, e) : e.opcoes || null, quantidade: muda.quantidade || (muda.opcoes ? null : e.quantidade) || null, potes: muda.potes || (muda.opcoes ? null : e.potes) || null, unidade: muda.unidade || e.unidade || null }));
        if (r.escolhidas.length === 1) r.acao = 'confirmar_mudanca';
        else { r.acao = 'vendedor'; r.motivo = 'mudanca_em_varias_formulas'; r.sql = vazio; out.push({ json: r }); continue; }
      }
      // confere de novo controlado/cadastro das escolhidas, direto pela chave
      const ors = r.escolhidas.map(e => `(r.NRRQU = ${+e.requisicao || 0} AND r.SERIER = '${String(e.serie).replace(/\D/g, '') || '0'}')`).join(' OR ');
      r.sql = `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND (${ors || '1=0'})`;
    } else r.sql = vazio;
    out.push({ json: r }); continue;
  }

  // Busca: inicio (o cliente pode ja dizer qual e), repete_pergunta (esperava numero) e repete_ativo (esperava ativo).
  // No inicio, perguntar o preco faz parte do pedido: o orcamento responde.
  if (etapa !== 'inicio' && !c.foto && DESVIO.test(t)) { r.acao = 'vendedor'; r.motivo = 'pergunta_preco_prazo_entrega'; r.sql = vazio; out.push({ json: r }); continue; }
  const num = String(c.texto_cliente || '').match(/(?<!\d)(\d{5,7})\s*[-\/. ]\s*(\d{1,2})(?!\d)/);
  const soNumero = String(c.texto_cliente || '').match(/(?<!\d)(\d{5,7})(?!\d)/);
  // Ja tinha uma formula na conversa e veio outra foto, numero ou ativo: as duas entram juntas na busca.
  const lidas = c.foto ? preparaFoto(c.foto) : [], vistasAntes = etapa === 'repete_outra' ? c.candidatos || [] : c.anteriores || [];
  if (vistasAntes.length) {
    const n = num || soNumero, soEssa = /\b(deixa|(so|somente|apenas) (essa|ela|esta|a primeira)|(essa|ela) mesm[ao])\b/.test(t) && !MUDA.test(t), ts = soEssa ? [] : termos(t);
    if (n) lidas.push({ imagens: [], requisicao: +n[1], serie: num ? String(+num[2]) : null, completos: true, ativos: [] });
    else if (!lidas.length && ts.length) lidas.push({ falado: true, imagens: [], requisicao: null, serie: null, completos: false, ativos: ts.map(x => ({ nome: '', dose: '', ts: [x] })) });
    if (!lidas.length && !c.foto) { // "deixa so essa mesmo"
      if (soEssa) { r.acao = 'pronto_para_fila'; r.escolhidas = c.candidatos; r.sql = `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND (${vistasAntes.map(e => `(r.NRRQU = ${+e.requisicao || 0} AND r.SERIER = '${String(e.serie).replace(/\D/g, '') || '0'}')`).join(' OR ')})`; }
      else { r.acao = 'vendedor'; r.motivo = 'nao_disse_qual_a_outra'; r.sql = vazio; }
      out.push({ json: r }); continue;
    }
    const ja = vistasAntes.slice(0, 4).map(e => ({ anterior: true, imagens: [], requisicao: +e.requisicao || 0, serie: String(e.serie), completos: true, ativos: [] }));
    const novas = lidas.filter(f => !ja.some(e => e.requisicao === f.requisicao && (!f.serie || e.serie === f.serie)));
    for (const f of lidas) if (!novas.includes(f)) ja.find(e => e.requisicao === f.requisicao && (!f.serie || e.serie === f.serie)).imagens = f.imagens.length ? f.imagens : [0];
    lidas.splice(0, lidas.length, ...ja, ...novas);
  } else if (num) {
    r.acao = 'busca_numero'; r.busca = { requisicao: +num[1], serie: String(+num[2]) };
    r.sql = `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND r.NRRQU = ${+num[1]} AND r.SERIER = '${+num[2]}'`;
    out.push({ json: r }); continue;
  }
  if (soNumero && (etapa !== 'inicio' || NUMERO_DITO.test(t)) && !vistasAntes.length) { // sem serie: busca todas as series da requisicao
    r.acao = 'busca_numero'; r.busca = { requisicao: +soNumero[1], serie: null };
    r.sql = `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND r.NRRQU = ${+soNumero[1]}`;
    out.push({ json: r }); continue;
  }
  if (muda.confuso || MUDA_BUSCA.test(muda.resto)) { r.acao = 'vendedor'; r.motivo = 'quer_mudar_formula'; r.sql = vazio; out.push({ json: r }); continue; }

  const ts = termos(t);
  const tipos = Object.keys(TIPOS).filter(k => TIPOS[k].re.test(t));
  const tipo = tipos.length === 1 ? tipos[0] : null; // dois tipos na mesma frase: nao filtra
  const gml = t.match(/\b(\d{1,3})\s*(ml|g|gramas?)\b/);
  r.busca = { termos: ts, tipo, opcoes: muda.opcoes, quantidade: muda.quantidade, potes: muda.potes, unidade: muda.unidade, gml: gml ? +gml[1] : null, regra: tipo ? { esp: TIPOS[tipo].esp, uni: TIPOS[tipo].uni || null, naoUni: TIPOS[tipo].naoUni || null } : null };
  if (lidas.length) {
    r.acao = 'busca_foto'; r.busca.foto = lidas;
    // Toda foto tem de entrar na conta: as que nao mostraram formula viram pergunta (Ricardo, 27/12). Comprovante nao gera duvida.
    const total = c.foto ? c.foto.total || 1 : 0, vistasImg = new Set(lidas.flatMap(f => f.imagens)), tipoImg = k => ((c.foto.imagens || []).find(i => i.imagem === k) || {}).tipo;
    const resto = Array.from({ length: total }, (_, k) => k + 1).filter(k => !vistasImg.has(k)), comprovantes = resto.filter(k => tipoImg(k) === 'comprovante').length;
    r.busca.fotos = { total, sem: total + vistasAntes.length > 1 ? resto.length - comprovantes : 0, comprovantes, segunda: !!c.segunda || etapa === 'repete_outra', juntou: vistasAntes.length > 0 };
    if (vistasAntes.length) {
      r.busca.termos = [];
      const e = vistasAntes[0]; if (vistasAntes.length === 1 && !muda.tem) Object.assign(r.busca, { opcoes: e.opcoes || null, quantidade: e.quantidade || null, potes: e.potes || null, unidade: e.unidade || null });
    }
    const nums = lidas.filter(f => f.requisicao), semNum = lidas.filter(f => !f.requisicao), q = [];
    const chaves = nums.map(f => `(r.NRRQU = ${f.requisicao}${f.serie ? ` AND r.SERIER = '${f.serie}'` : ''})`).join(' OR ');
    if (nums.length) q.push(`SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND (${chaves})`);
    if (semNum.length) {
      // ate 3 nomes de cada formula bastam para trazer as parecidas; o resto confere na resposta
      const alvo = [...new Set(semNum.flatMap(f => f.ativos.filter(a => a.ts.length).slice(0, 3).flatMap(a => a.ts[0])))].slice(0, 24);
      q.push(`SELECT FIRST 1500 ${cols} ${base} WHERE r.CDCLI = ${cliPed} AND r.CDFIL = 1 AND r.DTENTR >= DATEADD(-24 MONTH TO CURRENT_DATE)${nums.length ? ` AND NOT (${chaves})` : ''}
 AND EXISTS (SELECT 1 FROM FC12110 y LEFT JOIN FC03000 py ON py.CDPRO = y.CDPRO LEFT JOIN FC03000 qy ON qy.CDPRO = y.CDPRIN WHERE y.CDFIL = r.CDFIL AND y.NRRQU = r.NRRQU AND y.SERIER = r.SERIER AND y.TPCMP IN ('C', 'S') AND (${alvo.map(a => `UPPER(py.DESCR) CONTAINING '${a}' OR UPPER(qy.DESCR) CONTAINING '${a}'`).join(' OR ')}))
 ${ordem}`);
    }
    r.sql = q.length > 1 ? q.map(s => `SELECT * FROM (${s})`).join(' UNION ALL ') : q[0];
  } else if (c.foto && !ts.length && !ULTIMO.test(t)) {
    // foto que nao deu para ler, ou sem formula (comprovante): pergunta uma vez
    if (etapa === 'repete_ativo') { r.acao = 'vendedor'; r.motivo = 'foto_nao_lida'; } else r.acao = 'perguntar_foto';
    r.sql = vazio;
  } else if (ts.length) {
    // Aqui o tipo nao entra no SQL: "Monta a resposta" filtra e, se nada sobrar, mostra o que achou pelo ativo.
    const cond = ts.flat().map(a => `UPPER(py.DESCR) CONTAINING '${a}' OR UPPER(qy.DESCR) CONTAINING '${a}'`).join(' OR ');
    r.acao = 'busca_ativo';
    r.sql = `SELECT FIRST 250 ${cols} ${base} ${doCliente}
 AND EXISTS (SELECT 1 FROM FC12110 y LEFT JOIN FC03000 py ON py.CDPRO = y.CDPRO LEFT JOIN FC03000 qy ON qy.CDPRO = y.CDPRIN WHERE y.CDFIL = r.CDFIL AND y.NRRQU = r.NRRQU AND y.SERIER = r.SERIER AND y.TPCMP IN ('C', 'S') AND (${cond}))
 ${ordem}`;
  } else if (ULTIMO.test(t)) {
    r.acao = 'busca_ultimo';
    r.sql = `SELECT FIRST 250 ${cols} ${base} ${doCliente} AND r.DTENTR = (SELECT MAX(z.DTENTR) FROM FC12100 z WHERE z.CDCLI = ${cliPed} AND z.CDFIL = 1)${tipo ? ` AND ${sqlTipo(tipo)}` : ''} ${ordem}`;
  } else if (tipo && etapa !== 'inicio') {
    r.acao = 'busca_tipo';
    r.sql = `SELECT FIRST 250 ${cols} ${base} ${doCliente} AND ${sqlTipo(tipo)} ${ordem}`;
  } else if (etapa === 'inicio') { r.acao = 'perguntar_numero'; r.sql = vazio; }
  else if (etapa === 'repete_pergunta') { r.acao = 'perguntar_ativo'; r.sql = vazio; }
  else if (NAOSEI.test(t)) { r.acao = 'busca_lista'; r.sql = `SELECT FIRST 120 ${cols} ${base} ${doCliente} ${ordem}`; }
  else { r.acao = 'vendedor'; r.motivo = 'nao_entendeu_ativo'; r.sql = vazio; }
  out.push({ json: r });
}
return out;
