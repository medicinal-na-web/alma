// MONAREPETE 2 - depois que o robo entrega o orcamento: conferencia, CPF, Pagamento 1, link pago e entrada da formula.
// So decide e escreve o texto. Nao envia, nao muda status e nao aprova: devolve "comando" para quem executa.
// Regras do Ricardo de 28/12 16h24-16h25: conferir o orcamento em detalhe -> 2 ultimos digitos do CPF -> Pagamento 1 (dispara o link) -> pago = entrada na formula.
// CPF que nao confere ou nao cadastrado = vendedor. Mudanca, duvida, forma de pagamento = vendedor.
// Valor (28/12 16h58): a Monica avisa que manteve o valor do ultimo pedido. 1o pedido de desconto = diz que ja esta mantendo; insistiu = vendedor.
// c.valor_mantido: 'igual' | 'proporcional' (mudou a quantidade) | 'menor' | vazio (nao da para afirmar: nao fala e desconto vai ao vendedor).
// Etapas: neg_confere -> neg_cpf_lendo -> neg_cpf -> neg_link -> neg_entrada -> fim
const pick = a => a[Math.floor(Math.random() * a.length)];
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const cent = v => Math.round(Number(v) * 100);
const T = {
  confere: [
    'O seu orçamento já está aqui em cima 😊 Dá uma conferida em cada detalhe: os ativos, as doses, a quantidade e o valor.\n\nEstá tudo certo pra seguir com o pagamento?',
    'Prontinho, te enviei o orçamento! Confere pra mim, por favor, a fórmula, as doses, a quantidade e o valor.\n\nSe estiver tudo certinho, me avisa que eu sigo com o link de pagamento 😊',
    'Seu orçamento chegou aí 😊 Antes de seguir, olha com atenção os ativos, as doses, a quantidade e o valor.\n\nPosso preparar o link de pagamento?'],
  valor: { // so sai quando e verdade
    igual: ['Mantive pra você o mesmo valor do seu último pedido.', 'O valor ficou o mesmo do seu último pedido, mantive pra você.'],
    proporcional: ['Mantive pra você as mesmas condições de valor do seu último pedido, já na quantidade nova.'],
    menor: ['O valor ficou até um pouco menor que o do seu último pedido.'] },
  mantem: {
    igual: ['Entendo! Esse já é o mesmo valor da sua última negociação, que eu mantive pra você 😊'],
    proporcional: ['Entendo! Esse valor já segue as mesmas condições da sua última negociação, que eu mantive pra você 😊'],
    menor: ['Entendo! Esse valor já ficou menor que o da sua última negociação 😊'] },
  deNovo: ['Só pra eu ter certeza: você conferiu e o orçamento está certo? Com o seu sim, eu sigo com o link de pagamento.', 'Me confirma, por favor: a fórmula, a quantidade e o valor estão certos? Se sim, já sigo com o link de pagamento.'],
  segue: ['Posso seguir com o link de pagamento?', 'Posso preparar o seu link de pagamento?'],
  espera: ['Claro! Quando você conferir, me avisa por aqui que eu sigo com o link de pagamento 😊', 'Sem problema! Assim que olhar, me fala por aqui e eu preparo o link de pagamento 😊'],
  cpf: [f => `Que bom! Pra enviar o link com segurança, só preciso confirmar o seu cadastro: o CPF termina em *${f}*?`, f => `Perfeito! Antes do link, uma confirmação de segurança: os dois últimos números do seu CPF são *${f}*?`],
  cpfDeNovo: [f => `É só pra confirmar que o link vai no cadastro certo 😊 Os dois últimos números do seu CPF são *${f}*?`],
  link: ['Obrigada! Já estou preparando o seu link de pagamento e ele chega por aqui 😊', 'Tudo certo, obrigada! O seu link de pagamento chega aqui mesmo, em alguns minutos 😊'],
  // Finalizacao (Ricardo, 30/12 10h27 e 10h44): agradece, encerra e fica a disposicao. A confirmacao do pagamento ja disse valor, entrega e data: nao repete. Nunca diz pronta.
  final: [
    'Prontinho! A sua fórmula já está registrada aqui com a gente. Muito obrigada pela confiança 😊\n\nO seu atendimento fica concluído por aqui. Precisando de qualquer coisa, estou à disposição!',
    'Tudo certo: a sua fórmula já foi registrada. Obrigada por escolher a Medicinal 😊\n\nEncerro o seu atendimento por aqui e sigo à disposição sempre que precisar!',
    'A sua fórmula já está registrada com a gente. Foi um prazer te atender, muito obrigada 😊\n\nPor aqui está tudo concluído. Se precisar de algo, é só me chamar!'],
  retirada: [d => `A retirada é ${d}, a partir das 16h 😊`, d => `Você pode retirar ${d}, a partir das 16h 😊`],
  loja: ['A loja atende de segunda a sexta, das 8h às 19h, e aos sábados, das 8h às 12h 😊'],
  giliarde: [v => `Claro! Quem segue com você agora é ${v} 😊`, v => `Certo! Vou passar pra ${v}, que segue com você por aqui 😊`],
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
// Pedido de preco menor. Parcelar, pix e valor errado nao entram: seguem para o vendedor.
const DESCONTO = /\b(((so )?mais )?(um |algum )?descont\w*|car[ao]s?|carinh[ao]|salgad[ao]|abaix\w*|negoci\w*|melhor(ar)?( o| um)? (preco|valor)|menor (preco|valor)|(preco|valor) (melhor|menor|alto)|mais (barato|em conta)|cupom|promocao|(por|pouco|pouquinho) menos|menos um pouc\w*|diminu\w* (o )?(preco|valor))\b/g;
const FORMA = /\b(parcel\w*|vezes|pix|boleto|cartao|dinheiro|frete|(valor|preco) (diferente|errado))\b/;
const DEPOIS = /\b(depois|mais tarde|amanha|ja (vejo|olho|confiro|te (falo|aviso|respondo))|vou (ver|olhar|conferir|verificar|analisar|pensar)|um (minuto|momento|minutinho|instante)|deixa eu (ver|olhar)|daqui a pouco)\b/;
const DESISTE = /\b(desist\w*|cancel\w*|nao (quero|vou querer|preciso) mais|nao vou (querer|fazer|comprar)|deixa pra la|deixa quieto)\b/;
const NAO = /\b(nao|n|negativo|incorreto)\b/;
const SIM = /\b(sim|s|isso|exato|exatamente|correto|corretissimo|certo|certinho|confirm\w*|confere|conferi|conferido|pode|perfeito|ok|okay|blz|beleza|positivo|fechado|aprovad[ao]|aprovo|manda|envia|quero|vamos|bora|claro|show|otimo|uhum|aham|de acordo)\b/;
// So estas palavras podem acompanhar o sim. Sobrou outra coisa = nao e um sim limpo.
const LIVRES = new Set('sim s isso mesmo exato exatamente correto corretissimo certo certa certinho certinha confirmo confirmado confirmada confirma confirmar confere conferi conferido conferida pode perfeito perfeita ok okay blz beleza positivo fechado aprovado aprovada aprovo manda mandar envia enviar quero vamos bora claro show otimo uhum aham acordo de do da o a os as e eu esta estao ta tudo ja ser sendo seguir prosseguir continuar fazer gerar preparar link pagamento pagar por favor pfv pra para mim me meu minha orcamento formula valor doses dose quantidade com que esse essa este obrigado obrigada brigada bom boa dia tarde noite oi ola termina terminam final finais em sao os dois ultimos numeros digitos cpf nesse valeu ai la aqui bem entao entendi joia ne'.split(' '));
const PEDIDO_NOVO = /\b(orcamento\w*|orcar|receita\w*|repet\w*|(outr[ao]|nov[ao]|mais uma) (formula|pedido|manipulad[ao]|receita)|encomend\w*|quero (comprar|pedir|fazer)|manipular|quanto (custa|fica|sai))\b/;
const GRATO = new Set('obrigado obrigada obg obgd brigado brigada valeu vlw grato grata gratidao agradeco muito muita mt mto voce vc voces vcs por pela pelo tudo atencao ajuda monica bom boa dia tarde noite ate mais tchau abraco abracos beijo beijos maravilha legal feliz ano novo a e o'.split(' '));
const emoji = s => /^[\s👍👌✅🙏😊🙂😀😃😄❤️♥️🏻🏼🏽🏾🏿!.]*(👍|👌|✅)[\s👍👌✅🙏😊🙂😀😃😄❤️♥️🏻🏼🏽🏾🏿!.]*$/u.test(s);
const palavras = t => t.replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
const simLimpo = (bruto, t, soltos = []) => emoji(bruto) || (SIM.test(t) && !NAO.test(t) && !/\?/.test(t) && palavras(t).every(w => LIVRES.has(w) || soltos.includes(w)));

// "Ok, obrigada" agradece, nao aprova; "pode mandar" nao confirma os numeros do CPF. Nos dois casos ela pergunta de novo.
const APROVA = /\b(sim|s|isso|exato|exatamente|correto|corretissimo|certo|certa|certinho|certinha|confirm\w*|confere|conferi|conferid[ao]|aprov\w*|fechado|pode|perfeito|perfeita|positivo|manda|envia|bora|acordo)\b/;
const CONFIRMA_CPF = /\b(sim|s|isso|exato|exatamente|correto|corretissimo|certo|certinho|confirm\w*|confere|positivo|uhum|aham|ok|okay|perfeito|esse|mesmo|claro)\b/;
const so_agradece = t => /\b(obrigad[ao]|brigad[ao]|valeu)\b/.test(t) && !APROVA.test(t);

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
    if (c.varias_opcoes) return vend('varias_opcoes'); // o link soma o pedido inteiro: antes e preciso cancelar o que ele nao escolheu
    return r('pedir_conferencia', { resposta: c.valor_mantido ? pick(T.confere).replace('\n\n', '\n\n' + pick(T.valor[c.valor_mantido]) + '\n\n') : pick(T.confere), etapa_depois: 'neg_confere', perguntou: 0 });
  }
  if (ev === 'orcamento_nao_saiu') return avisa(c.motivo_fila || 'robo_nao_entregou_o_orcamento');
  if (ev === 'cpf_lido') {
    if (et !== 'neg_cpf_lendo') return calado('evento_fora_de_hora');
    if (c.erro) return vend('cadastro_nao_lido');
    if (!/^\d{2}$/.test(String(c.finais || ''))) return vend('cpf_nao_cadastrado', 'semCpf');
    return r('perguntar_cpf', { resposta: pick(T.cpf)(c.finais), etapa_depois: 'neg_cpf', perguntou: 0 });
  }
  if (ev === 'status_mudou') return et !== 'neg_link' ? calado('evento_fora_de_hora') : c.ok ? r('avisar_link', { resposta: pick(T.link) }) : vend('pagamento_1_falhou');
  if (ev === 'link_nao_saiu') return et === 'neg_link' ? avisa('link_nao_saiu_em_30_min') : calado('evento_fora_de_hora');
  if (ev === 'pago') {
    if (et !== 'neg_link') return calado('evento_fora_de_hora'); // aviso repetido nunca aprova duas vezes
    if (!c.orcamentos || !c.orcamentos.length) return avisa('pago_sem_orcamento_guardado');
    if (cent(c.valor_produtos) !== cent(c.total)) return avisa('valor_pago_diferente_do_orcamento');
    if (!c.agenda || !c.agenda.ok) return avisa('agenda_' + ((c.agenda || {}).motivo || 'nao_lida'));
    return r('dar_entrada', { comando: { tipo: 'aprovar_orcamento', pedido: c.pedido, orcamentos: c.orcamentos, valor: c.total, retirada: c.agenda.data + ' ' + c.agenda.hora }, etapa_depois: 'neg_entrada' });
  }
  if (ev === 'entrada_feita') return et !== 'neg_entrada' ? calado('evento_fora_de_hora') : c.ok ? r('terminou', { etapa_depois: c.finaliza ? 'neg_final' : 'fim' }) : avisa('robo_nao_deu_entrada');
  // neg_final: espera a requisicao no banco. neg_despedida: a mensagem saiu, espera o cliente. neg_encerrado: ele agradeceu, status Encerrado. 22 h sem falar: Finalizado.
  if (ev === 'requisicao_no_banco') return et !== 'neg_final' ? calado('evento_fora_de_hora') : c.janela_fechada ? r('finalizado', { motivo: 'janela_de_24h_fechada', comando: { tipo: 'status_finalizado' }, etapa_depois: 'fim' }) : r('despedir', { resposta: pick(T.final), etapa_depois: 'neg_despedida', perguntou: 0 });
  if (ev === 'requisicao_nao_apareceu') return et === 'neg_final' ? avisa('requisicao_nao_apareceu_no_banco') : calado('evento_fora_de_hora');
  if (ev === 'sem_resposta') return et === 'neg_despedida' || et === 'neg_encerrado' ? r('finalizado', { motivo: 'sem_nova_mensagem', comando: { tipo: 'status_finalizado' }, etapa_depois: 'fim' }) : calado('evento_fora_de_hora');
  if (ev !== 'mensagem') return calado('evento_desconhecido');

  if (et === 'neg_final') return calado('espera_a_requisicao'); // o que ele escrever aqui e lido depois da finalizacao
  if (et === 'neg_despedida' || et === 'neg_encerrado') {
    // Agradecimento, emoji, figurinha ou curtida. O CRM nao tem como curtir a mensagem: o mais perto e um 😊 sozinho, uma vez, e nada quando ele so curtiu.
    const so = c.so_figura === true || /^[^\p{L}\p{N}?]+$/u.test(bruto) || (!!t && !/\?/.test(t) && !NAO.test(t) && palavras(t).every(w => LIVRES.has(w) || GRATO.has(w)));
    if (!c.anexo && so) return et === 'neg_encerrado' ? r('continua_encerrado') : r('curtir', { resposta: c.so_curtida ? null : '😊', comando: { tipo: 'status_encerrado' }, etapa_depois: 'neg_encerrado' });
    // Ricardo, 30/12 10h46: pedido vai ao vendedor pela MONA 1, sem apresentacao; duvida que ela sabe, responde; o resto, Giliarde.
    // Outra repeticao tambem e pedido: o link soma o atendimento inteiro, e este ja tem uma formula paga.
    if (c.anexo || PEDIDO_NOVO.test(t)) return r('pedido_novo', { motivo: 'pedido_novo', comando: { tipo: 'pedido_mona1' }, etapa_depois: 'fim' });
    const pergunta = /\?/.test(t) || /\b(que horas?|horario|quando|que dia|qual dia)\b/.test(t), estranho = /\b(pront[ao]|antes|outr[ao]|adiantar|mudar|trocar|entrega\w*|motoboy|correio\w*|sedex|alguem|marido|esposa|filh[ao]|feriado|natal|ano novo|hoje|amanha|domingo)\b/.test(t);
    if (pergunta && !estranho && !(c.respondeu_duvida >= 2)) {
      if (c.retirada_dia && /\b(retir\w*|busc\w*|peg(ar|o))\b/.test(t)) return r('responder_duvida', { resposta: pick(T.retirada)(c.retirada_dia), respondeu_duvida: (c.respondeu_duvida || 0) + 1, etapa_depois: 'neg_despedida' });
      if (/\b(loja|farmacia|voces|vcs)\b/.test(t) && /\b(abre\w*|fecha\w*|atende\w*|funciona\w*|horario|abert[ao])\b/.test(t)) return r('responder_duvida', { resposta: pick(T.loja), respondeu_duvida: (c.respondeu_duvida || 0) + 1, etapa_depois: 'neg_despedida' });
    }
    return r('giliarde', { motivo: 'cliente_voltou_a_falar', comando: { tipo: 'transferir_giliarde' }, resposta: pick(T.giliarde)('o Giliarde'), etapa_depois: 'fim' });
  }
  if (et === 'neg_link' || et === 'neg_entrada') return calado('responde_em_pagamento_cuida'); // ja existe o fluxo que responde na fase Pagamento
  if (et === 'neg_cpf_lendo') return calado('lendo_cadastro');
  if (c.anexo) return vend('mandou_arquivo');
  if (!t) return calado('sem_texto');

  if (DESISTE.test(t)) return vend('desistiu');
  const semDesconto = t.replace(DESCONTO, ' ');
  if (semDesconto !== t && !FORMA.test(t) && !MUDA.test(semDesconto)) {
    if (!T.mantem[c.valor_mantido]) return vend('desconto_sem_valor_anterior', 'preco');
    if (c.pediu_desconto >= 1) return vend('insistiu_no_desconto', 'preco');
    return r('manter_valor', { pediu_desconto: 1, resposta: pick(T.mantem[c.valor_mantido]) + '\n\n' + (et === 'neg_cpf' ? pick(T.cpfDeNovo)(c.finais) : pick(T.segue)) });
  }
  if (et === 'neg_confere') {
    if (PRECO.test(t)) return vend('preco_ou_forma_de_pagamento', 'preco');
    if (simLimpo(bruto, t) && !so_agradece(t)) return r('ler_cpf', { comando: { tipo: 'ler_cpf', pedido: c.pedido }, etapa_depois: 'neg_cpf_lendo' });
    if (MUDA.test(t)) return vend('quer_mudar_o_orcamento', 'muda');
    if (/\?/.test(t)) return vend('duvida_sobre_o_orcamento');
    const naoViu = /\b(ainda nao|nao) (abri|vi|olhei|conferi|li)\b/.test(t);
    if (NAO.test(t) && !naoViu) return vend('disse_que_nao_esta_certo', 'muda');
    if (naoViu || DEPOIS.test(t)) return r('esperar', { resposta: c.avisou_espera ? null : pick(T.espera), avisou_espera: true });
    if ((c.perguntou || 0) >= 1) return vend('resposta_nao_entendida');
    return r('perguntar_de_novo', { resposta: pick(T.deNovo), perguntou: 1 });
  }
  if (et === 'neg_cpf') {
    const f = String(c.finais || ''), dig = t.replace(/\D/g, '');
    // Escreveu os numeros: valem so os 2 ultimos. O texto do CPF nunca sai daqui.
    if (dig.length === 2 && dig !== f) return vend('cpf_nao_confere', 'cpf');
    if (dig.length > 2) return dig.length === 11 && dig.slice(-2) === f && !NAO.test(t) ? r('mudar_para_pagamento_1', { comando: { tipo: 'pagamento_1', pedido: c.pedido }, etapa_depois: 'neg_link' }) : vend('cpf_nao_confere', 'cpf');
    if ((dig === f && !NAO.test(t) && palavras(t).every(w => w === f || LIVRES.has(w))) || (simLimpo(bruto, t, [f]) && (emoji(bruto) || CONFIRMA_CPF.test(t)))) return r('mudar_para_pagamento_1', { comando: { tipo: 'pagamento_1', pedido: c.pedido }, etapa_depois: 'neg_link' });
    if (/\b(por ?que|pq|pra que|para que|seguro|golpe|golpista)\b/.test(t) && !(c.perguntou >= 1)) return r('explicar_cpf', { resposta: pick(T.cpfDeNovo)(f), perguntou: 1 });
    if (NAO.test(t) || /\b(errad[ao]|outro|diferente|mudou)\b/.test(t)) return vend('cpf_nao_confere', 'cpf');
    if (PRECO.test(t)) return vend('preco_ou_forma_de_pagamento', 'preco');
    if (MUDA.test(t)) return vend('quer_mudar_o_orcamento', 'muda');
    if (/\?/.test(t) || c.perguntou >= 1) return vend('resposta_nao_entendida');
    return r('perguntar_de_novo', { resposta: pick(T.cpfDeNovo)(f), perguntou: 1 });
  }
  return calado('etapa_desconhecida');
}
if (typeof module !== 'undefined') module.exports = { negocia, T };
