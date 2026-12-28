// MONAREPETE 2 - depois que o robo entrega o orcamento: conferencia, CPF, Pagamento 1, link pago e entrada da formula.
// So decide e escreve o texto. Nao envia, nao muda status e nao aprova: devolve "comando" para quem executa.
// Regras do Ricardo de 28/12 16h24-16h25: conferir o orcamento em detalhe -> 2 ultimos digitos do CPF -> Pagamento 1 (dispara o link) -> pago = entrada na formula.
// CPF que nao confere ou nao cadastrado = vendedor. Desconto, mudanca, duvida = vendedor.
// Etapas: neg_confere -> neg_cpf_lendo -> neg_cpf -> neg_link -> neg_entrada -> fim
const pick = a => a[Math.floor(Math.random() * a.length)];
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const cent = v => Math.round(Number(v) * 100);
const T = {
  confere: [
    'O seu orçamento já está aqui em cima 😊 Dá uma conferida em cada detalhe: os ativos, as doses, a quantidade e o valor.\n\nEstá tudo certo pra seguir com o pagamento?',
    'Prontinho, te enviei o orçamento! Confere pra mim, por favor, a fórmula, as doses, a quantidade e o valor.\n\nSe estiver tudo certinho, me avisa que eu sigo com o link de pagamento 😊',
    'Seu orçamento chegou aí 😊 Antes de seguir, olha com atenção os ativos, as doses, a quantidade e o valor.\n\nPosso preparar o link de pagamento?'],
  deNovo: ['Só pra eu ter certeza: você conferiu e o orçamento está certo? Com o seu sim, eu sigo com o link de pagamento.', 'Me confirma, por favor: a fórmula, a quantidade e o valor estão certos? Se sim, já sigo com o link de pagamento.'],
  espera: ['Claro! Quando você conferir, me avisa por aqui que eu sigo com o link de pagamento 😊', 'Sem problema! Assim que olhar, me fala por aqui e eu preparo o link de pagamento 😊'],
  cpf: [f => `Que bom! Pra enviar o link com segurança, só preciso confirmar o seu cadastro: o CPF termina em *${f}*?`, f => `Perfeito! Antes do link, uma confirmação de segurança: os dois últimos números do seu CPF são *${f}*?`],
  cpfDeNovo: [f => `É só pra confirmar que o link vai no cadastro certo 😊 Os dois últimos números do seu CPF são *${f}*?`],
  link: ['Obrigada! Já estou preparando o seu link de pagamento e ele chega por aqui 😊', 'Tudo certo, obrigada! O seu link de pagamento chega aqui mesmo, em alguns minutos 😊'],
  vend: { // sempre diz o nome de quem segue; nunca diz que o CPF esta errado
    cpf: [v => `Obrigada por me avisar! Quem segue com você agora é ${v}, pra acertar o seu cadastro e te enviar o link 😊`],
    semCpf: [v => `Que bom que está tudo certo! Quem segue com você agora é ${v}, pra completar o seu cadastro e te enviar o link de pagamento 😊`],
    preco: [v => `Entendi! Quem cuida dos valores é ${v}, que segue com você por aqui 😊`],
    muda: [v => `Entendi! Quem ajusta isso no seu orçamento é ${v}, que segue com você por aqui 😊`],
    geral: [v => `Entendi! Quem segue com você agora é ${v} 😊`, v => `Certo! Vou passar pra ${v}, que segue com você por aqui 😊`]
  }
};
const PRECO = /\b(descont\w*|car[ao]s?|carinh[ao]|salgad[ao]|abaix\w*|negoci\w*|melhor(ar)? (o )?(preco|valor)|menor (preco|valor)|parcel\w*|vezes|pix|boleto|cartao|dinheiro|valor (alto|diferente|errado)|mais barato|preco|cupom|promocao|frete)\b/;
const MUDA = /\b(mud(ar|a|ei)|troc(ar|a)|alter(ar|a)|aument\w*|diminu\w*|tir(ar|a)|acrescent\w*|inclu\w*|adicion\w*|corrig\w*|errad[ao]s?|errou|faltou|faltando|falta|diferente|em vez|ao inves|menos|mais (um|uma|capsula|pote|dose)|outra (dose|quantidade|formula)|so (um|uma|dois|duas|o|a) |dose|mg|\d+ (capsulas?|potes?|doses?|saches?|frascos?|unidades?))\b/;
const DEPOIS = /\b(depois|mais tarde|amanha|ja (vejo|olho|confiro|te (falo|aviso|respondo))|vou (ver|olhar|conferir|verificar|analisar|pensar)|um (minuto|momento|minutinho|instante)|deixa eu (ver|olhar)|daqui a pouco)\b/;
const DESISTE = /\b(desist\w*|cancel\w*|nao (quero|vou querer|preciso) mais|nao vou (querer|fazer|comprar)|deixa pra la|deixa quieto)\b/;
const NAO = /\b(nao|n|negativo|incorreto)\b/;
const SIM = /\b(sim|s|isso|exato|exatamente|correto|corretissimo|certo|certinho|confirm\w*|confere|conferi|conferido|pode|perfeito|ok|okay|blz|beleza|positivo|fechado|aprovad[ao]|aprovo|manda|envia|quero|vamos|bora|claro|show|otimo|uhum|aham|de acordo)\b/;
// So estas palavras podem acompanhar o sim. Sobrou outra coisa = nao e um sim limpo.
const LIVRES = new Set('sim s isso mesmo exato exatamente correto corretissimo certo certa certinho certinha confirmo confirmado confirmada confirma confirmar confere conferi conferido conferida pode perfeito perfeita ok okay blz beleza positivo fechado aprovado aprovada aprovo manda mandar envia enviar quero vamos bora claro show otimo uhum aham acordo de do da o a os as e eu esta estao ta tudo ja ser sendo seguir prosseguir continuar fazer gerar preparar link pagamento pagar por favor pfv pra para mim me meu minha orcamento formula valor doses dose quantidade com que esse essa este obrigado obrigada brigada bom boa dia tarde noite oi ola termina terminam final finais em sao os dois ultimos numeros digitos cpf nesse valeu ai la aqui'.split(' '));
const emoji = s => /^[\s👍👌✅🙏😊🙂😀😃😄❤️♥️🏻🏼🏽🏾🏿!.]*(👍|👌|✅)[\s👍👌✅🙏😊🙂😀😃😄❤️♥️🏻🏼🏽🏾🏿!.]*$/u.test(s);
const palavras = t => t.replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
const simLimpo = (bruto, t, soltos = []) => emoji(bruto) || (SIM.test(t) && !NAO.test(t) && !/\?/.test(t) && palavras(t).every(w => LIVRES.has(w) || soltos.includes(w)));

function negocia(c) {
  const v = c.vendedor || 'a nossa equipe', bruto = String(c.texto_cliente || ''), t = norm(bruto), ev = c.evento || 'mensagem', et = c.etapa || '';
  const r = (acao, o = {}) => ({ acao, motivo: null, comando: null, resposta: null, etapa_depois: et, perguntou: c.perguntou || 0, ...o });
  const vend = (motivo, tipo = 'geral') => r('vendedor', { motivo, comando: { tipo: 'transferir_vendedor', motivo }, resposta: pick(T.vend[tipo])(v), etapa_depois: 'fim' });
  const calado = motivo => r('nada', { motivo });
  // Problema depois do link: o cliente nao precisa de mensagem (a confirmacao do pagamento ja sai sozinha); quem precisa saber e o vendedor.
  const avisa = motivo => r('avisar_vendedor', { motivo, comando: { tipo: 'avisar_vendedor', motivo }, etapa_depois: 'fim' });
  if (et === 'fim') return calado('ja_terminou');
  if (c.humano) return r('parar', { motivo: 'vendedor_assumiu', etapa_depois: 'fim' }); // vendedor escreveu ou assumiu: a Monica para

  if (ev === 'orcamento_entregue') {
    if (et && et !== 'neg_confere') return calado('evento_fora_de_hora');
    if (!(cent(c.total) > 0)) return avisa('orcamento_sem_valor');
    return r('pedir_conferencia', { resposta: pick(T.confere), etapa_depois: 'neg_confere', perguntou: 0 });
  }
  if (ev === 'cpf_lido') {
    if (et !== 'neg_cpf_lendo') return calado('evento_fora_de_hora');
    if (c.erro) return vend('cadastro_nao_lido');
    if (!/^\d{2}$/.test(String(c.finais || ''))) return vend('cpf_nao_cadastrado', 'semCpf');
    return r('perguntar_cpf', { resposta: pick(T.cpf)(c.finais), etapa_depois: 'neg_cpf', perguntou: 0 });
  }
  if (ev === 'status_mudou') return et !== 'neg_link' ? calado('evento_fora_de_hora') : c.ok ? calado('esperando_o_link') : avisa('pagamento_1_falhou');
  if (ev === 'link_nao_saiu') return et === 'neg_link' ? avisa('link_nao_saiu_em_15_min') : calado('evento_fora_de_hora');
  if (ev === 'pago') {
    if (et !== 'neg_link') return calado('evento_fora_de_hora'); // aviso repetido nunca aprova duas vezes
    if (!c.orcamentos || !c.orcamentos.length) return avisa('pago_sem_orcamento_guardado');
    if (cent(c.valor_produtos) !== cent(c.total)) return avisa('valor_pago_diferente_do_orcamento');
    if (!c.agenda || !c.agenda.ok) return avisa('agenda_' + ((c.agenda || {}).motivo || 'nao_lida'));
    return r('dar_entrada', { comando: { tipo: 'aprovar_orcamento', pedido: c.pedido, orcamentos: c.orcamentos, valor: c.total, retirada: c.agenda.data + ' ' + c.agenda.hora }, etapa_depois: 'neg_entrada' });
  }
  if (ev === 'entrada_feita') return et !== 'neg_entrada' ? calado('evento_fora_de_hora') : c.ok ? r('terminou', { etapa_depois: 'fim' }) : avisa('robo_nao_deu_entrada');
  if (ev !== 'mensagem') return calado('evento_desconhecido');

  if (et === 'neg_link' || et === 'neg_entrada') return calado('responde_em_pagamento_cuida'); // ja existe o fluxo que responde na fase Pagamento
  if (et === 'neg_cpf_lendo') return calado('lendo_cadastro');
  if (c.anexo) return vend('mandou_arquivo');
  if (!t) return calado('sem_texto');

  if (et === 'neg_confere') {
    if (DESISTE.test(t)) return vend('desistiu');
    if (PRECO.test(t)) return vend('preco_desconto_ou_forma_de_pagamento', 'preco');
    if (simLimpo(bruto, t)) return r('ler_cpf', { comando: { tipo: 'ler_cpf', pedido: c.pedido }, etapa_depois: 'neg_cpf_lendo' });
    if (MUDA.test(t)) return vend('quer_mudar_o_orcamento', 'muda');
    if (/\?/.test(t)) return vend('duvida_sobre_o_orcamento');
    if (NAO.test(t)) return vend('disse_que_nao_esta_certo', 'muda');
    if (DEPOIS.test(t)) return r('esperar', { resposta: c.avisou_espera ? null : pick(T.espera), avisou_espera: true });
    if ((c.perguntou || 0) >= 1) return vend('resposta_nao_entendida');
    return r('perguntar_de_novo', { resposta: pick(T.deNovo), perguntou: 1 });
  }
  if (et === 'neg_cpf') {
    const f = String(c.finais || ''), dig = t.replace(/\D/g, '');
    // Escreveu os numeros: valem so os 2 ultimos. O texto do CPF nunca sai daqui.
    if (dig.length === 2 && dig !== f) return vend('cpf_nao_confere', 'cpf');
    if (dig.length > 2) return dig.length === 11 && dig.slice(-2) === f && !NAO.test(t) ? r('mudar_para_pagamento_1', { comando: { tipo: 'pagamento_1', pedido: c.pedido }, resposta: pick(T.link), etapa_depois: 'neg_link' }) : vend('cpf_nao_confere', 'cpf');
    if ((dig === f && !NAO.test(t) && palavras(t).every(w => w === f || LIVRES.has(w))) || simLimpo(bruto, t, [f])) return r('mudar_para_pagamento_1', { comando: { tipo: 'pagamento_1', pedido: c.pedido }, resposta: pick(T.link), etapa_depois: 'neg_link' });
    if (/\b(por ?que|pq|pra que|para que|seguro|golpe|golpista)\b/.test(t) && !(c.perguntou >= 1)) return r('explicar_cpf', { resposta: pick(T.cpfDeNovo)(f), perguntou: 1 });
    if (NAO.test(t) || /\b(errad[ao]|outro|diferente|mudou)\b/.test(t)) return vend('cpf_nao_confere', 'cpf');
    if (PRECO.test(t)) return vend('preco_desconto_ou_forma_de_pagamento', 'preco');
    if (MUDA.test(t)) return vend('quer_mudar_o_orcamento', 'muda');
    if (/\?/.test(t) || c.perguntou >= 1) return vend('resposta_nao_entendida');
    return r('perguntar_de_novo', { resposta: pick(T.cpfDeNovo)(f), perguntou: 1 });
  }
  return calado('etapa_desconhecida');
}
if (typeof module !== 'undefined') module.exports = { negocia, T };
