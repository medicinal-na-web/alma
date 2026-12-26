// MONAREPETE - Entende a mensagem do cliente e monta a consulta (so SELECT).
// Nao envia nada. Etapas: inicio -> repete_pergunta (pediu o numero) -> repete_ativo (pediu o ativo)
// -> repete_confirma (mostrou a formula) | repete_escolhe (mostrou a lista).
// 26/12 (Ricardo): sem o numero, acha pelo ativo e pelo tipo (especie). A varredura de 30 dias mostrou que so ~2% escrevem o numero.
const LIBERADOS = ['4544']; // fim do telefone liberado para o teste (numero de teste do Ricardo)
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const SIM = /^(s|sim|isso|isso mesmo|essa|e essa|exato|exatamente|pode|pode ser|ok|certo|correto|confirmo|essa mesma|isso ai|perfeito|claro|beleza|blz|uhum|aham)\b/;
const NAO = /^(nao|n|nada|errado|outra|nenhuma)\b|nao e essa|nao eh essa|nao e esta/;
const MUDA = /(mudar|trocar|alterar|aumentar|diminuir|tirar|acrescentar|incluir|sem o|sem a|dobro|metade|outra dose|outra quantidade|mais capsula|menos capsula|\b(mas|porem|so que)\b|\d+\s*(capsula|cap|cp|comprimido|sache|envelope|dose|pote|frasco|unidade|ml\b|g\b|grama|dias\b|mes(es)?\b))/;
const DESVIO = /(preco|valor|quanto (fica|custa|sai)|desconto|prazo|quando fica|entrega|frete|motoboy|sedex|pix|cartao|parcel)/;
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
function pedeQuantidade(t) {
  let resto = t.replace(RE_VEZ, ' '); const qs = new Set(), ps = new Set(); let unidade = null;
  resto = resto.replace(RE_POTES, (_, n) => { ps.add(NUM[n] || +n); return ' '; });
  resto = resto.replace(RE_QTD, (_, n, u) => { qs.add(+n); unidade = /^(sache|sachet|envelope)/.test(u) ? 'sache' : /^unidade/.test(u) ? null : 'capsula'; return ' '; });
  // dois numeros diferentes, ou fora do comum = nao arrisca
  const confuso = qs.size > 1 || ps.size > 1 || [...qs].some(n => n < 1 || n > 360) || [...ps].some(n => n < 1 || n > 12);
  return { quantidade: qs.size ? [...qs][0] : null, potes: ps.size ? [...ps][0] : null, unidade, confuso, resto, tem: qs.size + ps.size > 0 };
}
// Na confirmacao, so estas palavras podem sobrar ao lado da quantidade. Qualquer outra (dose, mais forte, sem X, 60 dias) vai ao vendedor.
const PODE_SOBRAR = new Set('s sim isso mesmo mesma essa esse e exato exatamente pode ser ok certo correto confirmo ai perfeito claro beleza blz uhum aham nao so somente apenas que mas porem agora dessa desta vez quero queria gostaria prefiro preciso de do da das dos com em cada a o as os um uma favor por me faz fazer manda mandar coloca vou querer obrigado obrigada oi bom boa dia tarde noite'.split(' '));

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
  'emulsao tonico strip strips filme filmes goma gomas chocolate pastilha sublingual gotas xarope spray doutor doutora medico medica nutricionista obrigado obrigada mes meses dias hoje amanha urgente acabou acabando terminou uso usei usava tomo tomar tomava tomando filho filha mae pai marido esposa cabelo pele rosto dormir sono unidades unidade dose doses igual igualzinha verdade achei embalagem rotulo caixa perdi joguei fora esqueci chama chamava base ativo ativos componente algum alguma assim daquele daquela vitamina vitaminas suplemento estou estava esta estao entao porque tipo seria sera sobre aquilo parece sabe saber lembra lembrar olhar rotulos atendente falar conta pouco muito certo certeza unica unico primeira segunda terceira sempre comecar continuar cliente nossa nosso').split(' '));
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

const out = [];
for (const it of $input.all()) {
  const c = it.json;
  const cen = String(c.cenario || 'c').replace(/[^a-z0-9_]/gi, '').slice(0, 20);
  const pedido = String(c.pedido || '').replace(/\D/g, '');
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
  const etapa = c.etapa || 'inicio';

  if (!pedido) { r.acao = 'vendedor'; r.motivo = 'sem_pedido'; r.sql = vazio; out.push({ json: r }); continue; }

  const muda = pedeQuantidade(t);
  if (etapa === 'repete_confirma' || etapa === 'repete_escolhe') {
    const sobra = muda.resto.split(/[^a-z0-9]+/).filter(Boolean);
    const soQuantidade = !muda.confuso && !/\b(outra|a|as) d[eao]s? *$/.test(t.slice(0, t.search(/\d/))) && sobra.every(w => PODE_SOBRAR.has(w) || (etapa === 'repete_escolhe' && /^([1-9]|numero|opcao|primeira|segunda)$/.test(w)));
    if (DESVIO.test(t)) { r.acao = 'vendedor'; r.motivo = 'pergunta_preco_prazo_entrega'; }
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
      const jaMudou = r.escolhidas.some(e => e.quantidade || e.potes);
      if (muda.tem || (jaMudou && etapa === 'repete_escolhe')) {
        r.escolhidas = r.escolhidas.map(e => ({ ...e, quantidade: muda.quantidade || e.quantidade || null, potes: muda.potes || e.potes || null, unidade: muda.unidade || e.unidade || null }));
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
  if (etapa !== 'inicio' && DESVIO.test(t)) { r.acao = 'vendedor'; r.motivo = 'pergunta_preco_prazo_entrega'; r.sql = vazio; out.push({ json: r }); continue; }
  const num = String(c.texto_cliente || '').match(/(?<!\d)(\d{5,7})\s*[-\/. ]\s*(\d{1,2})(?!\d)/);
  if (num) {
    r.acao = 'busca_numero'; r.busca = { requisicao: +num[1], serie: String(+num[2]) };
    r.sql = `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND r.NRRQU = ${+num[1]} AND r.SERIER = '${+num[2]}'`;
    out.push({ json: r }); continue;
  }
  const soNumero = String(c.texto_cliente || '').match(/(?<!\d)(\d{5,7})(?!\d)/);
  if (soNumero && etapa !== 'inicio') { // sem serie: busca todas as series da requisicao
    r.acao = 'busca_numero'; r.busca = { requisicao: +soNumero[1], serie: null };
    r.sql = `SELECT ${cols} ${base} WHERE r.CDFIL = 1 AND r.NRRQU = ${+soNumero[1]}`;
    out.push({ json: r }); continue;
  }
  if (muda.confuso || MUDA_BUSCA.test(muda.resto)) { r.acao = 'vendedor'; r.motivo = 'quer_mudar_formula'; r.sql = vazio; out.push({ json: r }); continue; }

  const ts = termos(t);
  const tipos = Object.keys(TIPOS).filter(k => TIPOS[k].re.test(t));
  const tipo = tipos.length === 1 ? tipos[0] : null; // dois tipos na mesma frase: nao filtra
  const gml = t.match(/\b(\d{1,3})\s*(ml|g|gramas?)\b/);
  r.busca = { termos: ts, tipo, quantidade: muda.quantidade, potes: muda.potes, unidade: muda.unidade, gml: gml ? +gml[1] : null, regra: tipo ? { esp: TIPOS[tipo].esp, uni: TIPOS[tipo].uni || null, naoUni: TIPOS[tipo].naoUni || null } : null };
  if (ts.length) {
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
