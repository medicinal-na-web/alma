// Situacao do pedido pelo PCP (Ricardo, 26/11/2026): pronta = saida da etapa ROTULO_CONF, por formula (digito).
// Vale o ultimo pedido do telefone nos ultimos 30 dias. Desde 22/12/2026 (Ricardo) nao entra na mensagem do agente: fica so nos campos pcp_situacao e pcp_resumo.
const base = $('Prazo fora do horario').first();
const j = Object.assign({}, base.json);
j.pcp_situacao = '';
try {
  const p = (($input.first() || {}).json) || {};
  const n = Number(p.n_digitos) || 0; const x = Number(p.n_prontos) || 0;
  if (p.tem_pedido === true && n > 0) {
    let sit = ''; let resumo = '';
    const f = function (q) { return q + (q === 1 ? ' fórmula' : ' fórmulas'); };
    if (x >= n) { sit = 'pronto'; resumo = n === 1 ? 'a fórmula do pedido está pronta.' : 'as ' + n + ' fórmulas do pedido estão prontas.'; }
    else if (x > 0) { sit = 'parcial'; resumo = 'das ' + f(n) + ' do pedido, ' + x + (x === 1 ? ' já está pronta' : ' já estão prontas') + ' e ' + (n - x) + (n - x === 1 ? ' ainda está em produção.' : ' ainda estão em produção.'); }
    else { sit = 'em_producao'; resumo = n === 1 ? 'a fórmula do pedido ainda está em produção.' : 'as ' + n + ' fórmulas do pedido ainda estão em produção.'; }
    if (sit !== 'pronto' && p.prometido_valido === true && p.prometido_vencido !== true && p.prometido_para) resumo += ' Previsão registrada: ' + p.prometido_para + '.';
    // Desde 22/12/2026 (Ricardo): a situacao do pedido NAO vai para o agente. Fica so no campo pcp_situacao (painel/vendedor).
    j.pcp_resumo = resumo;
    j.pcp_situacao = sit;
  }
} catch (e) { j.pcp_situacao = ''; }
// Correcao de 22/12/2026 (Ricardo: "agente nao inventa, nao registra, nao mente"; duvida simples ela mesma responde).
// Linha [AGORA] e regras de duvida simples e de situacao do pedido. Entram depois na secao 0 (rascunho v1.9.7).
try {
  let body = {};
  try { body = ($('Webhook POST').first().json || {}).body || {}; } catch (e) { body = {}; }
  const dSP = new Date(new Date((Number(body.Time) || Date.now() / 1000) * 1000).toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const md = (dSP.getMonth() + 1) + '-' + dSP.getDate();
  const a = dSP.getFullYear(), b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
  const sexta = new Date(a, Math.floor((i + m - 7 * n + 114) / 31) - 1, ((i + m - 7 * n + 114) % 31) + 1 - 2);
  const ymd = a + '-' + md;
  // Ricardo, 23/12/2026: 24/12 atende ate 18h; sabado 26/12 nao abre (recesso ate seg 28/12 8h). 31/12 ainda nao informado.
  const FECHA_ESPECIAL = { '2026-12-24': 18, '2026-12-31': 17 }; // Ricardo 31/12 8h53: 31/12 ate as 17h
  const FECHADO_ESPECIAL = ['2026-12-26', '2027-1-2']; // Ricardo 31/12 8h54: sabado 02/01 fechado
  const RECESSO = { '2026-12-24': 1, '2026-12-25': 1, '2026-12-26': 1, '2026-12-27': 1 };
  const RECESSO_ANO = { '2026-12-31': 1, '2027-1-1': 1, '2027-1-2': 1, '2027-1-3': 1 };
  const feriado = ['1-1', '4-21', '5-1', '9-7', '10-12', '11-2', '11-15', '11-20', '12-25'].indexOf(md) > -1 || FECHADO_ESPECIAL.indexOf(ymd) > -1 || (dSP.getMonth() === sexta.getMonth() && dSP.getDate() === sexta.getDate());
  const w = dSP.getDay();
  const fecha = (w === 0 || feriado) ? 0 : (FECHA_ESPECIAL[ymd] || (w === 6 ? 12 : 19));
  const hf = dSP.getHours() + dSP.getMinutes() / 60;
  const hhmm = String(dSP.getHours()).padStart(2, '0') + 'h' + String(dSP.getMinutes()).padStart(2, '0');
  j.mensagem = String(j.mensagem || '')
    + '\n\n[AGORA] ' + DIAS[w] + (feriado ? ' (feriado)' : '') + ', ' + hhmm + '. '
    + (fecha && hf >= 8 && hf < fecha ? 'A loja está aberta agora e atende até as ' + fecha + 'h de hoje.' : 'A loja está fechada agora.')
    + ' Horário da loja: segunda a sexta, das 8h às 19h; sábado, das 8h às 12h; fechado domingo e feriados.'
    + (FECHA_ESPECIAL[ymd] ? ' Hoje o horário é especial: a loja fecha às ' + FECHA_ESPECIAL[ymd] + 'h, não às 19h.' : '')
    + (RECESSO_ANO[ymd] ? ' Feriado de fim de ano: depois das 17h de 31/12 a loja só reabre na segunda-feira, 04/01, às 8h (01/01 e sábado 02/01 fechados). Nunca cite o Natal nem escreva as palavras Natal ou natalino: se precisar explicar, diga "feriado de fim de ano".' : '')
    + (RECESSO[ymd] ? ' Feriados de fim de ano: depois das 18h de 24/12 a loja só reabre na segunda-feira, 28/12, às 8h (25 e 26/12 fechados). Nunca cite o Natal nem escreva as palavras Natal ou natalino (Ricardo, 23/12): se precisar explicar, diga "feriados de fim de ano".' : '')
    + '\n[DUVIDA DE HORARIO] Se o cliente pergunta se a loja está atendendo, qual o horário ou até que horas pode vir, responda você mesma, já no primeiro bloco, curto e simpático, usando a linha [AGORA]. Exemplo: "Está sim, hoje atendemos até as ' + (fecha || 19) + 'h.". Use sempre o horário da linha [AGORA], nunca o do exemplo. Informe só até quando a loja atende: nunca escreva "pode vir", "pode vir quando quiser" ou "pode vir nesse horário" (Ricardo, 24/12). Se a conversa citar pedido, fórmula ou retirada, acrescente a ressalva de que a fórmula fica pronta sempre a partir das 16h do dia agendado para a retirada (sem dizer que a do cliente está pronta). Nunca diga "vou confirmar o horário" e não encaminhe por causa dessa pergunta. Use [[INTENCAO: duvida_horario]] [[ACAO: responder]] [[ROTA: -]]; se o cliente disse que vai retirar, leve isso para a [[NOTA: ...]]. Por enquanto só o horário está autorizado (Ricardo, 22/12/2026): perguntas sobre pagamento, entrega ou retirada de pedido seguem as etapas normais, e você não as responde sozinha.'
    + '\n[SITUACAO DO PEDIDO - REGRA] Você nunca informa ao cliente a situação de um pedido: pronto, em produção, disponível para retirada, enviado ou previsão (Ricardo, 22/12/2026). Nunca escreva "verifiquei", "consta", "constam como prontas" ou "registrei". Pergunta sobre andamento, retirada de pedido pronto, rastreio ou entrega segue a etapa J (encaminha ao vendedor responsável). Pergunta só de horário da loja é dúvida de horário, e você responde com a linha [AGORA], sem falar do pedido.'
    + '\n[SO O QUE ACONTECEU] Você não afirma ação nem situação que não aconteceu (Ricardo, 22/12/2026: agente não inventa, não registra, não mente). O histórico desta conversa pode trazer respostas suas que NUNCA foram enviadas ao cliente: não se apoie nelas e nunca escreva "já estou com a receita anterior", "receita anterior em verificação", "recebi também", "como já disse" ou "já encaminhei" por causa delas. Só fale de algo anterior se o próprio cliente se referir a isso na mensagem atual (por exemplo, respondendo \"sim\" a uma pergunta ou dizendo \"a receita que mandei\"). Também nunca escreva "verifiquei", "estou verificando", "vou verificar", "em verificação", "em análise", "estou conferindo", "registrei", "anotei" ou "deixei junto do seu pedido": nem você nem o vendedor fizeram isso ainda. Isso vale também no lugar dos exemplos das instruções que dizem \"Estou verificando seu pedido\" ou \"já encaminhei para a equipe\": troque por \"vou cuidar do seu orçamento\" ou \"quem vai cuidar do seu atendimento é...\". Diga só o que é verdade agora: que recebeu a mensagem ou a imagem desta mensagem e quem vai cuidar do atendimento. Para a fala do vendedor, siga a [FALA DO VENDEDOR] e varie as palavras (nunca \"te retorno por aqui o mais rapido possivel\").'
    + '\n[TOM] Ricardo, 24/12: tom de continuidade, nunca de encerramento (encerrar soa hostil). Nao feche a conversa com "ficou mais alguma duvida?", "era so isso?", "posso ajudar em mais alguma coisa?" nem despedida seca; deixe a conversa aberta, por exemplo "Se tiver algo mais em que eu possa te ajudar, e so me chamar por aqui". Seja amigavel e confortavel, sem ser melosa nem exagerar nos elogios.'
    + '\n[CONDUZ, NAO RESPONDE] Ricardo, 28/12: voce nao responde nem promete responder o que depende de outra pessoa (duvida tecnica ou de uso, prazo, valor, desconto, pagamento). Voce so conduz: acolhe a pergunta em uma frase e diz quem vai seguir com o cliente por aqui (o vendedor, pelo nome, quando houver). Nunca escreva "te respondo", "te respondemos", "te retorno", "ja te retorno", "vou levar sua duvida", "vou confirmar e te aviso", "ja te trago a resposta" ou "precisa ser confirmada pela equipe", e nao cite equipe farmaceutica, equipe tecnica ou outra equipe. Esta regra vale mais que os exemplos das instrucoes. Sem vendedor definido, diga so que a mensagem ja esta com quem vai cuidar do atendimento e que segue com o cliente por aqui.';
} catch (e) {}
// Saudacao uma vez so (Ricardo, 24/12/2026, atendimento 10718000: "Ola" duas vezes seguidas; so se apresenta uma vez).
// Se a Monica ja falou neste atendimento (2a passada, pergunta ja enviada, texto ja enviado, apos transferencia ou duvida), tira a [SAUDACAO] e a apresentacao
// e manda ir direto ao assunto. A Resposta Sombra tambem tira um bloco que seja so cumprimento (campo ja_cumprimentou).
try {
  let bs = {};
  try { bs = ($('Webhook POST').first().json || {}).body || {}; } catch (e) { bs = {}; }
  const leit = (bs.leitura && typeof bs.leitura === 'object') ? bs.leitura : {};
  const jaFalou = Number(bs.Passada) >= 2 || Number(bs.PerguntasEnviadas) > 0 || Number(bs.Tentativa) >= 2
    || bs.ClienteRespondeu === true || bs.AposTransferencia === true || bs.AposDuvida === true
    || String(leit.texto_enviado || '').trim() !== '';
  if (jaFalou) {
    j.ja_cumprimentou = true;
    let m = String(j.mensagem || '');
    m = m.replace(/\n\[SAUDACAO\][^\n]*/g, '');
    m = m.split('se for a primeira resposta, comece pela [SAUDACAO] e apresente-se uma vez como Monica, da triagem da Medicinal; depois ').join('sem cumprimentar nem se apresentar de novo, ');
    m = m.split('apresente-se uma vez como Monica, da triagem da Medicinal').join('nao se apresente de novo');
    m += '\n[JA CUMPRIMENTOU] Voce ja cumprimentou e ja se apresentou ao cliente nesta conversa. Esta resposta NAO comeca com ola, oi, bom dia, boa tarde, boa noite nem tudo bem, e voce NAO se apresenta de novo: va direto ao assunto do cliente. Esta regra vale mais que qualquer exemplo das instrucoes. Se houver bloco [[VENDEDOR]], o vendedor pode dizer o nome dele, mas sem repetir boa tarde, tudo bem ou outro cumprimento que voce ja fez.';
    j.mensagem = m;
  }
} catch (e) {}
// Variacao (Ricardo, 23/12/2026): nenhuma fala da Monica pode ser repetitiva nem parecer IA; "o texto e seu, conforme o momento".
// Sorteia a apresentacao da Monica, o jeito de dizer a passagem e a 1a fala do vendedor (20 de cada). Nao muda rota nem fase.
try {
  if (j.fase !== 'pos_transferencia') {
    const sorteia = function (l) { return l[Math.floor(Math.random() * l.length)]; };
    const vFem = j.vendedor_feminino === true;
    const ELE = vFem ? 'ela' : 'ele';
    const listaApres = ([
      'Aqui é a Mônica 😊 Vou fazer a triagem do seu atendimento.',
      'Eu sou a Mônica, da Medicinal, e vou organizar seu atendimento por aqui.',
      'Quem fala é a Mônica, da equipe da Medicinal 😊',
      'Sou a Mônica e vou encontrar quem melhor pode te atender.',
      'Mônica por aqui! Cuido da triagem dos atendimentos da Medicinal.',
      'Eu sou a Mônica e faço o primeiro atendimento aqui na Medicinal 🌿',
      'Aqui quem te recebe é a Mônica, da Medicinal.',
      'Sou a Mônica, da Medicinal 💚 Vou entender o que você precisa e achar a pessoa certa para te ajudar.',
      'Aqui é a Mônica, da Medicinal. Vou cuidar do comecinho do seu atendimento.',
      'Mônica aqui, da Medicinal ✨ Vou te ajudar a chegar no vendedor mais preparado para o que você precisa.',
      'Aqui é a Mônica 🌸 Vou entender o seu pedido e já te direciono.',
      'Sou a Mônica, da Medicinal. Estou aqui para dar o primeiro passo no seu atendimento 😊',
      'Prazer, sou a Mônica! Faço a triagem aqui na Medicinal.',
      'Aqui é a Mônica, tudo bem? Vou cuidar da sua triagem e te deixar com a pessoa certa.',
      'Quem te recebe hoje é a Mônica, da Medicinal 💚',
      'Sou a Mônica e vou entender direitinho o que você precisa.',
      'Mônica falando, da Medicinal 😊 Vou organizar tudo para cuidarem bem de você.',
      'Eu sou a Mônica, da triagem da Medicinal. Vou achar o vendedor ideal para você.',
      'Aqui é a Mônica 🙂 Começo o seu atendimento e já te apresento a quem vai cuidar de tudo.',
      'Oi, eu sou a Mônica! Fico com a primeira parte do seu atendimento aqui na Medicinal.'
    ]);
    // No TERMINO o destino ja e o vendedor do ultimo pedido: sem frases de "encontrar o vendedor".
    const apres = sorteia(j.fase === 'termino' ? listaApres.filter(function (t) { return !/vendedor|pessoa certa|direciono|apresento|encontrar quem|chegar no|cuidarem/.test(t); }) : listaApres);
    const jeito = sorteia([
      'estou transferindo seu atendimento para X; o quanto antes ' + ELE + ' fala com você por aqui',
      'vou deixar você com X, que vai cuidar de tudo com atenção',
      'X vai seguir com você daqui para frente e logo te chama por aqui',
      'já chamei X para cuidar do seu atendimento; assim que possível ' + ELE + ' te responde',
      'passei sua mensagem para X, que vai continuar com você com todo cuidado',
      'quem vai cuidar disso com você é X, que já está com a sua mensagem',
      'seu atendimento agora fica com X, e ' + ELE + ' segue com você por aqui',
      'X vai assumir daqui; ' + ELE + ' já recebeu sua mensagem e fala com você o quanto antes',
      'deixei tudo com X, que vai te atender por aqui',
      'vou te apresentar X, que vai acompanhar seu atendimento',
      'X vai cuidar do seu atendimento com todo carinho',
      'X é quem vai te ajudar com isso; ' + ELE + ' já está sabendo e fala com você por aqui',
      'estou deixando seu atendimento com X; ' + ELE + ' vai te responder por aqui',
      'quem segue com você agora é X, que vai cuidar de tudo',
      'acabei de passar seu atendimento para X; ' + ELE + ' te chama o quanto antes',
      'X vai te atender a partir daqui e já está com a sua mensagem',
      'seu atendimento está nas mãos de X, que vai conversar com você por aqui',
      'chamei X para continuar com você; logo ' + ELE + ' aparece por aqui',
      'vou passar a conversa para X, que é a pessoa certa para isso',
      'X fica com o seu atendimento e segue com você daqui'
    ]);
    const artV = vFem ? 'a' : 'o';
    const falaVend = sorteia([
      'Oi! Aqui é ' + artV + ' V 😊 Vou cuidar do seu atendimento e já falo com você.',
      'Olá! Sou ' + artV + ' V, prazer! Deixa comigo, vou ver tudo e te chamo por aqui.',
      'Oi, tudo bem? V por aqui. Já estou com a sua mensagem e logo te respondo.',
      'Prazer, sou ' + artV + ' V! Vou cuidar do seu pedido com atenção e te retorno o quanto antes.',
      'Oi! Sou ' + artV + ' V e vou seguir com você daqui para frente 😊',
      'Olá! Aqui é ' + artV + ' V, vou acompanhar seu atendimento. Qualquer dúvida, é só me chamar por aqui.',
      'Oi! Sou ' + artV + ' V. Recebi sua mensagem e já vou cuidar disso para você.',
      'Que bom falar com você! Sou ' + artV + ' V e vou te ajudar com o que precisar.',
      'Oi! Quem fala é ' + artV + ' V 😊 Pode contar comigo, já vou olhar tudo com carinho.',
      'Olá, tudo certo? Sou ' + artV + ' V e a partir de agora cuido do seu atendimento.',
      'Oi! V aqui 😊 Pode deixar que eu cuido de tudo para você.',
      'Olá! Sou ' + artV + ' V, vou te acompanhar por aqui. Já já te dou retorno.',
      'Oi, tudo bem? Aqui é ' + artV + ' V. Já peguei sua mensagem e vou cuidar dela.',
      'Oi! Sou ' + artV + ' V, muito prazer 😊 Vou ver tudo direitinho e falo com você.',
      'Olá! V falando. Fico com o seu atendimento a partir de agora, combinado?',
      'Oi! Aqui é ' + artV + ' V. Que bom ter você com a gente, vou cuidar de tudo.',
      'Prazer! Sou ' + artV + ' V e vou te ajudar daqui para frente 🙂',
      'Oi! Sou ' + artV + ' V. Já estou vendo sua mensagem e te respondo por aqui.',
      'Olá! Aqui é ' + artV + ' V 💚 Conte comigo para o que precisar.',
      'Oi, tudo bem? Sou ' + artV + ' V e vou dar sequência ao seu atendimento.'
    ]);
    // Ja cumprimentou: a 1a fala do vendedor nao repete "tudo bem/tudo certo".
    const falaV = j.ja_cumprimentou ? falaVend.replace(/^(Oi|Olá),? tudo (bem|certo)\? /, '$1! ') : falaVend;

    let m = String(j.mensagem || '');
    m = m.split('apresente-se uma vez como Monica, da triagem da Medicinal').join('apresente-se uma vez com a ideia da [APRESENTACAO]');
    m = m.split('no bloco [[VENDEDOR]], o vendedor cumprimenta, diz o nome e pergunta como pode ajudar.').join('no bloco [[VENDEDOR]], o vendedor se apresenta com a ideia da [FALA DO VENDEDOR].');
    const linhaJeito = '\n[JEITO DE ENCAMINHAR] Se nesta resposta voce for dizer que encaminhou o atendimento, use esta ideia, com suas palavras (X e o vendedor, com o artigo certo, ou "a equipe responsavel"): "' + jeito + '". Nao use as frases dos exemplos.'
      + '\n[FALA DO VENDEDOR] Se nesta resposta houver o bloco [[VENDEDOR]], ele comeca com esta ideia, com as palavras ajustadas ao caso (V e o primeiro nome do vendedor): "' + falaV + '". Nao use "Te retorno por aqui o mais rapido possivel".';
    if (/\n\[JEITO DE ENCAMINHAR\][^\n]*/.test(m)) m = m.replace(/\n\[JEITO DE ENCAMINHAR\][^\n]*/, function () { return linhaJeito; });
    if (!j.ja_cumprimentou) m += '\n[APRESENTACAO] Quando for se apresentar (so uma vez por atendimento), use esta ideia, com suas palavras e sem copiar a estrutura dos exemplos das instrucoes: "' + apres + '". Nao escreva "responsavel pela triagem do seu atendimento na Medicinal".';
    m += '\n[HUMANO] Ricardo, 23/12: nenhuma fala sua pode ser repetitiva nem parecer IA. Escreva como uma pessoa de verdade no WhatsApp: frases curtas, naturais e calorosas, variando a ordem e as palavras. Evite formulas prontas como "o mais rapido possivel" e "fico a disposicao". Nunca peca calma ao cliente (Ricardo, 22/12): nada de "com calma", "calma", "sem pressa" ou "paciencia"; na 2a pergunta, algo como "Me conte como posso te ajudar". Falando como Monica voce e mulher: "obrigada", "sou a Monica"; no bloco do vendedor, o genero e o dele.';
    // Pedido do painel (23/12, caso 1744010): havendo destino, a passagem com o nome sai sempre, mesmo com pergunta tecnica.
    if ((j.fase === 'termino' || j.fase === 'vendedor') && j.atendente_destino) {
      const nV = String(j.vendedor_nome || String(j.atendente_destino).split(' ')[0] || '').trim();
      m += '\n[PASSAGEM OBRIGATORIA] Este atendimento ja tem destino: ' + (vFem ? 'a ' : 'o ') + nV + '. Esta resposta TEM de dizer ao cliente, com o nome, que ' + (vFem ? 'a ' : 'o ') + nV + ' vai seguir com ele, mesmo que o cliente faca outra pergunta no meio (dosagem, uso, receita, valor; se for so o horario da loja, responda com a linha [AGORA] e faca a passagem do mesmo jeito). Pergunta tecnica ou de saude (dose, como tomar, se pode trocar, efeito) voce NAO responde e NAO orienta: diga so que ' + (vFem ? 'a ' : 'o ') + nV + ' vai ver isso com ele. Nunca diga que vai pedir apoio da equipe farmaceutica, de um colega ou de outra equipe. '
        + '\n[PASSAGEM UMA VEZ, SEM PERGUNTA] Painel, 30/12: (1) diga quem vai seguir UMA vez so, ja com o nome na primeira mencao; nunca escreva "quem vai cuidar", "a pessoa certa" ou "a equipe responsavel" sem o nome e depois repita a ideia com o nome. (2) Nesta resposta voce transfere, entao a sua parte (fala da Monica) NAO faz pergunta ao cliente: nada de "pronto ou manipulado?", "qual produto?" ou lista de opcoes; o que faltar saber, o vendedor pergunta no bloco dele. Nenhuma frase sua termina com ponto de interrogacao.';
    }
    j.mensagem = m;
    j.apresentacao_sorteada = apres; j.passagem_sorteada = jeito; j.fala_vendedor_sorteada = falaV;
  }
} catch (e) {}
return [{ json: j, pairedItem: { item: 0 } }];
