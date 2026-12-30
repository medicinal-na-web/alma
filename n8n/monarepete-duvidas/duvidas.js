// MONAREPETE - duvidas basicas no meio da repeticao. PREVIA: nao esta no n8n, nao envia e nao muda status.
// Separa a mensagem em duas partes: o que e duvida que a Monica sabe responder e o resto ("sim, e quanto e o frete?").
// A duvida e respondida e o resto segue para quem ja decide a etapa (entende.js ou negocia.js).
// Regras do Ricardo de 30/12: 11h39 pagamento, frete e datas do link, ela responde; uso e dose, pessoa. 11h41 ate 12x com parcela minima de R$ 85,
// sempre pelo link, outra pessoa retira so com o numero do pedido. 11h51 depois do link ela continua ate o cliente pagar, se souber; senao, escala.
const dvPick = a => a[Math.floor(Math.random() * a.length)];
const dvNorm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[ \t]+/g, ' ').trim();

const RESPOSTAS = {
  pix: [
    'Dá pra pagar no Pix sim 😊 Ele fica dentro do link de pagamento, em copia e cola.',
    'Pode ser no Pix! O código copia e cola aparece no próprio link de pagamento 😊',
    'Aceitamos Pix sim. É só abrir o link de pagamento e escolher Pix, que o copia e cola aparece ali.',
    'O Pix está no link de pagamento: você escolhe essa opção e copia o código 😊',
    'Tem Pix sim! Você encontra o copia e cola dentro do link de pagamento.'],
  parcelas: [
    'Parcela sim: em até 12 vezes, com parcela mínima de R$ 85 😊',
    'Dá pra parcelar em até 12x, desde que cada parcela fique em pelo menos R$ 85.',
    'O link permite parcelar em até 12 vezes, e a parcela mínima é de R$ 85 😊',
    'Você pode dividir em até 12x no cartão, com parcelas a partir de R$ 85.',
    'No cartão vai até 12 vezes. Só tem um detalhe: a parcela mínima é de R$ 85 😊'],
  forma: [
    'O pagamento é pelo link, no Pix ou no cartão 😊',
    'Você paga pelo link, e lá pode escolher entre Pix e cartão.',
    'É tudo pelo link de pagamento: Pix ou cartão, como ficar melhor pra você 😊',
    'No link de pagamento você escolhe se prefere Pix ou cartão.'],
  pagar_loja: [
    'O pagamento é sempre pelo link, mesmo quando a retirada é na loja 😊',
    'Pra gente começar o preparo, o pagamento é feito antes, pelo link. Isso vale pra retirada e pra entrega 😊',
    'Por aqui o pagamento é sempre pelo link, antes do preparo. Lá tem Pix e cartão 😊',
    'Na loja fica só a retirada: o pagamento é feito antes, pelo link.'],
  frete: [
    'O valor do frete aparece no link de pagamento, assim que você coloca o endereço 😊 E a Medicinal paga uma parte dele.',
    'O frete depende do endereço: você informa no link de pagamento e o valor aparece na hora. Uma parte a Medicinal paga 😊',
    'Você vê o valor do envio no próprio link, quando preenche o endereço. A Medicinal já cobre uma parte 😊',
    'Isso o link mostra certinho: é só colocar o endereço que o valor do frete aparece, já com a parte que a Medicinal paga.'],
  entrega: [
    'Entregamos sim 😊 No link de pagamento você escolhe entre entrega e retirada na loja.',
    'Fazemos entrega sim! Você escolhe essa opção no link de pagamento, junto com o endereço 😊',
    'Dá pra receber em casa sim. No link você marca a entrega e coloca o endereço.',
    'Enviamos sim 😊 A escolha entre entrega e retirada fica no link de pagamento.'],
  endereco: [
    'O endereço você informa no próprio link de pagamento, quando escolhe a entrega 😊',
    'Pode deixar pra colocar o endereço no link de pagamento: é lá que fica valendo o local da entrega 😊',
    'O local da entrega é preenchido no link, então dá pra conferir tudo antes de pagar 😊'],
  datas: [
    'As datas disponíveis aparecem no link de pagamento e você escolhe a melhor pra você 😊 Elas são aproximadas.',
    'Você vê as datas no link de pagamento e já escolhe por lá. São datas aproximadas, tá? 😊',
    'O link mostra as próximas datas pra você escolher 😊 Só lembrando que elas são aproximadas.',
    'Isso você escolhe no link: ele abre com as datas mais próximas, sempre aproximadas 😊'],
  retirada: [
    'Pode retirar na loja sim 😊 Você escolhe a retirada e o dia no link de pagamento, e a retirada é a partir das 16h do dia escolhido.',
    'Dá pra retirar na loja: no link você marca essa opção e o dia. A partir das 16h do dia escolhido 😊',
    'Claro! No link de pagamento tem a opção de retirada. É só escolher o dia, e a retirada começa às 16h 😊'],
  loja: [
    'A loja atende de segunda a sexta, das 8h às 19h, e aos sábados, das 8h às 12h 😊',
    'Nosso horário na loja é das 8h às 19h de segunda a sexta, e das 8h às 12h no sábado 😊',
    'De segunda a sexta a loja fica aberta das 8h às 19h. No sábado, das 8h às 12h 😊'],
  outra_pessoa: [
    'Pode sim 😊 É só a pessoa informar o número do pedido na retirada.',
    'Outra pessoa pode retirar, desde que leve o número do pedido 😊',
    'Sem problema! Quem for retirar só precisa do número do pedido 😊'],
  seguro: [
    'O link é o canal oficial de pagamento da Medicinal, pode usar com segurança 😊',
    'É seguro sim! O link de pagamento é o canal oficial da Medicinal 😊',
    'Pode confiar: é pelo link que a Medicinal recebe os pagamentos, é o nosso canal oficial 😊'],
  preco: [
    'O valor vai certinho no orçamento 😊',
    'O orçamento já vai com o valor 😊',
    'Você recebe o valor junto com o orçamento 😊'],
  robo: [
    'Sou a Mônica, assistente virtual da Medicinal 😊',
    'Aqui é a Mônica, a assistente virtual da Medicinal 😊',
    'Eu sou a assistente virtual da Medicinal, a Mônica 😊'],
  pressa: [
    'Entendi que você tem pressa 😊 No link de pagamento aparecem as datas mais próximas, sempre aproximadas.',
    'Entendi a sua urgência! As datas mais próximas aparecem no link de pagamento, e elas são aproximadas 😊',
    'Certo, vamos seguir então 😊 O link já abre com as datas mais próximas, que são aproximadas.'],
  espera: [
    'Claro! Fico no aguardo por aqui 😊',
    'Sem problema, eu espero 😊',
    'Tudo bem! Quando tiver, me manda por aqui 😊'],
  ja_paguei: [
    'Obrigada por avisar 😊 Assim que o pagamento for confirmado, a mensagem de confirmação chega por aqui.',
    'Que bom! A confirmação do pagamento chega aqui mesmo, assim que o sistema receber 😊',
    'Obrigada! Quando o pagamento entrar no sistema, você recebe a confirmação por aqui 😊'],
  pagar_depois: [
    'Sem problema 😊 Quando puder, é só abrir o link e concluir por lá.',
    'Tudo bem! O pagamento é feito pelo próprio link, quando ficar melhor pra você 😊',
    'Claro! Você conclui pelo link, e qualquer dúvida no pagamento eu te ajudo 😊']
};
// Volta ao ponto em que a conversa estava.
const VOLTA = {
  repete_pergunta: ['Você tem o número que fica no rótulo da fórmula? Se não tiver, me diz o nome de algum ativo.', 'Pra eu achar a sua fórmula: qual é o número do rótulo, ou o nome de algum ativo dela?'],
  repete_ativo: ['Me diz o nome de algum ativo da fórmula, que eu procuro por ele?', 'E a fórmula, qual ativo ela tem?'],
  repete_confirma: ['E a fórmula que eu te mostrei, é essa mesma?', 'Sobre a fórmula acima: é essa que você quer repetir?'],
  repete_escolhe: ['E das fórmulas que eu te mostrei, qual você quer repetir?', 'Qual das fórmulas acima você quer repetir?'],
  repete_opcoes: ['E das opções do orçamento, qual ficou melhor pra você?'],
  repete_escolha: ['Posso seguir com a opção que você escolheu?'],
  repete_outra: ['E a outra fórmula, qual é o número do rótulo ou algum ativo dela?'],
  neg_confere: ['E o orçamento, está tudo certo pra seguir com o link?', 'Você já conferiu o orçamento? Se estiver tudo certo, eu sigo com o link de pagamento.', 'Se o orçamento estiver certinho, me confirma que eu preparo o link 😊'],
  neg_cpf: [f => `E pra eu enviar o link: o seu CPF termina em *${f}*?`, f => `Só falta confirmar: os dois últimos números do seu CPF são *${f}*?`]
};

const DIA = '(hoje|amanha|segunda|terca|quarta|quinta|sexta|sabado|domingo|dia \\d{1,2}|natal|ano novo|fim de semana)';
// Assunto de pessoa. A ordem importa: saude vem antes de tudo.
const PESSOA = [
  ['saude', /gravid|gestante|amament|alergi|passando mal|passei mal|me fez mal|faz mal|reacao|efeitos?\b|colatera|enjoo|tontura|interacao|jejum|(como|posso|pode|devo|quantas?( vezes)?|junto) .{0,25}\b(tomar|tomo|usar|uso|aplicar)\b|tomar (junto )?com\b|para que serve/],
  ['reclamacao', /(veio|vieram|chegou|esta|estava|foi) .{0,15}(errad|faltando|vazad|quebrad|estragad|diferente do)|faltou|reclam|reembols|estorn|devolu|pessimo|absurdo|descaso|cade (o )?meu pedido/],
  ['pediu_pessoa', /\b(falar|fala|conversar|tratar) com (?!voce\b|vcs?\b|meu\b|minha\b)|\b(atendente|humano|gerente)\b|\bme (liga|ligue|ligar)\b|pode me ligar/],
  ['pergunta_se_esta_pronto', /\b(ja|ta|esta|ficou|ficaram|estao) .{0,12}pront[ao]s?\b/],
  ['frete_gratis', /(frete|entrega|envio) .{0,12}(gratis|gratuit|free|de graca|por conta)|sem frete|isen(cao|to) .{0,5}frete/],
  ['prazo_com_data_marcada', new RegExp(`\\b(ate|antes d[aeo]|para|pra|chega|pronto|entrega\\w*|consegue\\w*) .{0,22}\\b${DIA}\\b|\\bviaj(o|ar|amos|ando)\\b|\\bviagem\\b`)],
  ['outro_pagador', /cnpj|(outr[oa]|no) (cpf|nome d)|em nome d|(marid\w+|espos\w+|mae|pai|filh\w+) .{0,12}(paga|vai pagar)|dois (cartoes|pagamentos|links)|metade|dividir o pagamento/],
  ['nota_fiscal', /nota fiscal|\bnf\b|recibo/], ['receita', /receita/], ['validade', /validade|vence\b|vencimento/],
  ['debito', /\bdebito\b/]
];
const TEMAS = [
  ['robo', /\b(voce|vc|vcs|voces|isso|ai|e) (e|eh|sao)?\s*(um |uma )?(robo|bot|maquina|ia\b|inteligencia)|\be robo\b|\bqual (e )?(o )?seu nome\b|com quem (eu )?(falo|estou falando)/],
  ['outra_pessoa', /(marid\w+|espos\w+|mae|pai|filh\w+|irma\w*|irmao|amig\w+|alguem|outra pessoa|motoboy|terceiro|vizinh\w+) .{0,20}(retir|busc|peg)/],
  ['pagar_loja', /pag\w* .{0,30}\b(loja|retirad\w*|retirar|buscar|pegar|balcao|pessoalmente|na entrega|quando (chegar|receber))|\b(dinheiro|maquininha)\b/],
  ['parcelas', /parcel|\bvezes\b|\b\d{1,2} ?x\b|\bdivid(e|ir|em)\b/],
  ['seguro', /link .{0,20}(seguro|confiavel|verdadeiro|oficial|golpe)|\bgolpe\b|(e|eh) (seguro|confiavel)/],
  ['pix', /\bpix\b/],
  ['forma', /\bcartao\b|\bcartoes\b|\bcredito\b|\bboleto\b|forma\w* de pag|como (eu )?(pago|pagar|faco (pra|para) pagar|e o pagamento|funciona o pagamento)/],
  ['frete', /\bfrete\b|taxa (de|da)? ?(entrega|envio)|(quanto|valor|custo) .{0,20}(entrega\w*|envio|sedex|motoboy)/],
  ['loja', /(que horas|horario|ate que horas?|abre\w*|fecha\w*|funciona\w*|atende\w*) .{0,30}(loja|farmacia|voces|vcs|abre|fecha|sabado|atende|funciona)|(loja|farmacia|voces|vcs) .{0,15}(abre\w*|fecha\w*|abert[ao]|funciona\w*)/],
  ['retirada', /\b(retir(o|ar|ada)|buscar|pegar) .{0,20}(loja|ai|pessoalmente|voces|farmacia)|\b(posso|pode|da pra|prefiro|quero|vou) .{0,12}(retirar|buscar|pegar)\b|quando .{0,15}(retir|busc|peg)/],
  ['datas', /quando .{0,25}(pront|chega|fica|sai|entrega|recebo|receber)|\bprazo\b|quant\w+ (tempo|dias) .{0,25}(pront|chega|demora|leva|entreg|ficar|para|pra)|demora|(que|qual) dia .{0,20}(chega|fica|sai|entrega)|previsao/],
  ['entrega', /\b(entrega\w*|enviam|envia|sedex|correios?|motoboy|mandam)\b/],
  ['endereco', /\bendereco\b|\bcep\b/],
  ['pressa', /\burgen\w+|\bpressa\b|o quanto antes|mais rapido possivel/]
];
const SO_ANTES = [ // so antes do orcamento
  ['preco', /quanto (fica|ficaria|custa|sai|e|seria|vai ficar)\b|qual (o )?(valor|preco)/],
  ['espera', /^(so )?(um|1) (minuto|minutinho|momento|instante|segundo|min)\b|^(vou|deixa eu) (procurar|ver|olhar|achar|pegar|buscar)( (aqui|o rotulo|o pote|a embalagem|o numero|e ja .*|no pote|no rotulo))*$|^ja (te )?(falo|mando|envio|aviso|vejo)\b|^pera/]
];
const DESC = /descont|mais barat|\bcar[ao]\b|abaix|negoci|melhor(ar)? (o )?(preco|valor)|cupom|promoc/; // desconto tem regra propria em negocia.js
const PERGUNTA = /\?|^(e )?(qual|quais|quanto|quantos|quantas|quando|como|onde|em quantas|sera que|tem como|da pra|posso|voces|vcs|aceita|faz|fazem|parcela|entrega|queria saber|gostaria de saber|me diz)/;

function pedacos(bruto) {
  let t = dvNorm(bruto).replace(/\?+/g, '?|').replace(/[;\n!]+/g, '|').replace(/\.(?=\s|$)/g, '|').replace(/,(?!\d)/g, '|');
  t = t.replace(/\s(e|mas|so que|ai)\s(?=(quanto|quando|qual|em quantas|como|onde|voces|vcs|posso|tem|aceita|da pra|parcela|entrega|o frete|o prazo|o endereco|minha|meu|preciso|urgente|e urgente)\b)/g, '|');
  t = t.replace(/^((?:sim|isso|ok|certo|ta certo|esta certo|tudo certo|e essa|essa mesma|pode ser|perfeito)(?: sim| mesmo| por favor)?) (?=(quanto|quando|qual|em quantas|voces|vcs|aceita|tem como|da pra|parcela|entrega)\b)/, '$1|');
  return t.split('|').map(s => s.trim()).filter(Boolean);
}
// Devolve { temas, resto, pessoa }. resto = o que sobra para a etapa decidir.
function separa(bruto, etapa) {
  const antes = /^(inicio|repete_|$)/.test(etapa || ''), link = etapa === 'neg_link', temas = [], resto = []; let pessoa = null;
  for (const p of pedacos(bruto)) {
    const q = PERGUNTA.test(p);
    const h = PESSOA.find(([k, re]) => re.test(p) && !(k === 'receita' && !/precis|vale|serve|exig|nova|tem que/.test(p)) && !(k === 'prazo_com_data_marcada' && /^(vou|te|ja|so) /.test(p) && !q) && !(k === 'prazo_com_data_marcada' && /\b(pag(o|ar|amento)|receb[oe]|salario)\b/.test(p)) && !(k === 'prazo_com_data_marcada' && /horas?|abre|fecha|aberta/.test(p)));
    if (h && !(antes && h[0] === 'receita')) { if (!pessoa || h[0] === 'saude') pessoa = h[0]; continue; }
    if (h) { pessoa = pessoa || h[0]; continue; }
    if (DESC.test(p)) { resto.push(p); continue; }
    if (link) {
      if (/(link|pagina|site|qr|codigo|pix|cartao|pagamento|e-?mail).{0,40}(nao|erro|expir|venc|recus|trav|invalid|problema)|(nao|erro).{0,30}(link|abr(e|iu|ir)|carreg|finaliz|consegu\w*|codigo|cheg\w*|apareceu)|(novo|outro) link|reenvi/.test(p)) { pessoa = pessoa || 'problema_no_link'; continue; }
      if (/\b(ja )?(paguei|pago|fiz o (pix|pagamento)|pagamento (feito|efetuado|realizado))\b|comprovante/.test(p) && !/como|quando|vou/.test(p)) { temas.push('ja_paguei'); continue; }
      if (/\b(vou|irei|posso) (pagar|fazer)|\bpago (amanha|depois|mais tarde|dia|hoje)|mais tarde|(so )?recebo|depois (eu )?pago|amanha/.test(p)) { temas.push('pagar_depois'); continue; }
      if (/(troc|mud|alter)\w* .{0,30}(entrega|retirada|retirar)/.test(p)) { temas.push('entrega'); continue; }
    }
    if (antes) { const a = SO_ANTES.find(([k, re]) => re.test(p) && !(k === 'preco' && /\d/.test(p))); if (a) { if (!(a[0] === 'preco' && etapa === 'inicio')) temas.push(a[0]); continue; } }
    const a = TEMAS.find(([, re]) => re.test(p));
    // Afirmacao so vira tema quando o assunto e do link; "minha mae toma" ou "mudar o endereco" nao entram aqui.
    if (a && (q || /^(pressa|pagar_loja|pix|parcelas|endereco|entrega|retirada|forma|frete)$/.test(a[0]))) { if (a[0] === 'endereco' && /errad|mud(ar|ou|ei)|troc/.test(p) && !antes && etapa !== 'neg_confere') { pessoa = pessoa || 'endereco_errado'; continue; } temas.push(a[0]); continue; }
    resto.push(p);
  }
  let u = [...new Set(temas)];
  if (u.includes('frete')) u = u.filter(k => k !== 'entrega' && k !== 'endereco');
  if (u.includes('datas')) u = u.filter(k => k !== 'pressa' && k !== 'entrega');
  if (u.includes('pagar_loja')) u = u.filter(k => k !== 'forma' && k !== 'retirada');
  if (u.includes('ja_paguei')) u = u.filter(k => k !== 'pix' && k !== 'forma');
  return { temas: u, resto: resto.join(', '), pessoa };
}
const respostaDe = temas => temas.slice(0, 3).map(k => dvPick(RESPOSTAS[k])).join('\n\n');
const voltaDe = (etapa, finais) => { const v = VOLTA[etapa]; if (!v) return ''; const x = dvPick(v); return typeof x === 'function' ? x(finais) : x; };

// Repeticao (antes do orcamento). Devolve o que fazer ANTES do entende.js:
//  responder: manda resposta e fica na etapa | vendedor: passa com o motivo | seguir: entende.js le "texto_cliente" ja limpo e a resposta dele ganha "prefixo".
function duvidaNaRepeticao(c) {
  const et = c.etapa || 'inicio', d = separa(c.texto_cliente, et), ja = c.duvidas || [];
  if (d.pessoa) return { fazer: 'vendedor', motivo: d.pessoa };
  if (!d.temas.length) return { fazer: 'seguir', texto_cliente: c.texto_cliente, prefixo: null, duvidas: ja };
  if (d.temas.some(k => k !== 'espera' && ja.includes(k))) return { fazer: 'vendedor', motivo: 'repetiu_a_duvida' };
  const duvidas = [...ja, ...d.temas], urgente = d.temas.includes('pressa') || !!c.urgente;
  if (d.temas.includes('espera') && !d.resto) return { fazer: 'responder', resposta: respostaDe(['espera']), duvidas, urgente };
  if (!d.resto && et !== 'inicio') return { fazer: 'responder', resposta: respostaDe(d.temas) + '\n\n' + voltaDe(et), duvidas, urgente };
  return { fazer: 'seguir', texto_cliente: d.resto || 'quero repetir', prefixo: respostaDe(d.temas), duvidas, urgente };
}

// Negociacao: embrulha negocia(). So mexe em mensagem do cliente nas etapas neg_confere, neg_cpf e neg_link.
function negociaComDuvidas(c, negocia, T) {
  const et = c.etapa || '', ev = c.evento || 'mensagem';
  if (ev !== 'mensagem' || c.humano || !['neg_confere', 'neg_cpf', 'neg_link', 'neg_despedida'].includes(et)) return negocia(c);
  const v = c.vendedor || 'a nossa equipe', ja = c.duvidas || [];
  const base = o => ({ motivo: null, comando: null, resposta: null, etapa_depois: et, perguntou: c.perguntou || 0, duvidas: ja, ...o });
  const vend = motivo => base({ acao: 'vendedor', motivo, comando: { tipo: 'transferir_vendedor', motivo }, resposta: dvPick(T.vend.geral)(v), etapa_depois: 'fim' });
  if (et === 'neg_despedida') { // so o que o fluxo de hoje responde errado: "minha irma pode buscar?"
    const d = separa(c.texto_cliente, et);
    return !c.anexo && !d.pessoa && !d.resto && d.temas.join() === 'outra_pessoa' && !(c.respondeu_duvida >= 2) ? base({ acao: 'responder_duvida', resposta: respostaDe(d.temas), respondeu_duvida: (c.respondeu_duvida || 0) + 1 }) : negocia(c);
  }
  if (c.anexo) { // comprovante depois do link; nas outras etapas o arquivo segue como hoje
    if (et !== 'neg_link') return negocia(c);
    return ja.includes('ja_paguei') ? base({ acao: 'nada', motivo: 'espera_a_confirmacao' }) : base({ acao: 'responder_duvida', resposta: respostaDe(['ja_paguei']), duvidas: [...ja, 'ja_paguei'] });
  }
  const d = separa(c.texto_cliente, et);
  if (d.pessoa) return vend(d.pessoa);
  if (d.temas.some(k => ja.includes(k) && k !== 'pagar_depois')) return vend('repetiu_a_duvida');
  const duvidas = [...ja, ...d.temas], urgente = d.temas.includes('pressa') || !!c.urgente;
  if (et === 'neg_link') {
    const t = dvNorm(d.resto), pergunta = /\?/.test(t) || PERGUNTA.test(t);
    if (/\b(desist\w*|cancel\w*|nao (quero|vou querer) mais)\b/.test(t)) return vend('desistiu');
    if (DESC.test(t)) return vend('desconto_depois_do_link');
    if (t && pergunta) return vend('fora_do_escopo');
    if (d.temas.length) return base({ acao: 'responder_duvida', resposta: respostaDe(d.temas), duvidas, urgente });
    if (!t || /^(ok\w*|obrigad\w*|brigad\w*|valeu|certo|ta|bom|boa|beleza|blz|sim|isso|perfeito|recebi|chegou|dia|tarde|noite|muito|vou|ver|abrir|o|link|,|\s|[^a-z0-9])+$/.test(t)) return base({ acao: 'nada', motivo: 'so_agradeceu' });
    if ((c.perguntou_link || 0) >= 1) return vend('fora_do_escopo');
    return base({ acao: 'perguntar_de_novo', perguntou_link: 1, resposta: dvPick(['Me conta um pouco mais, pra eu conseguir te ajudar?', 'Não entendi bem 😊 Pode me explicar de outro jeito?']) });
  }
  if (!d.temas.length) return { ...negocia(c), duvidas: ja };
  if (!d.resto) return base({ acao: 'responder_duvida', resposta: respostaDe(d.temas) + '\n\n' + voltaDe(et, c.finais), duvidas, urgente });
  const r = negocia({ ...c, texto_cliente: d.resto });
  if (r.acao === 'vendedor' || r.acao === 'parar') return { ...r, duvidas };
  // nao entendeu o resto, mas a duvida ele entendeu: responde e volta a pergunta, sem gastar a tentativa
  return { ...r, resposta: r.resposta ? respostaDe(d.temas) + '\n\n' + r.resposta : respostaDe(d.temas), duvidas, urgente };
}
if (typeof module !== 'undefined') module.exports = { separa, duvidaNaRepeticao, negociaComDuvidas, RESPOSTAS, VOLTA };
