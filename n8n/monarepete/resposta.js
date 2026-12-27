// MONAREPETE - Junta o resultado da consulta e escreve a resposta. Nao envia nada.
const ENVIAR = false; // trava: este fluxo so simula
const linhas = $('Busca no ERP (so leitura)').all().map(x => x.json);
const pick = a => a[Math.floor(Math.random() * a.length)];
const UNI = { CAP: ['cápsula', 'cápsulas'], CP: ['comprimido', 'comprimidos'], ENV: ['sachê', 'sachês'], ML: ['ml', 'ml'], G: ['g', 'g'], KG: ['kg', 'kg'], UN: ['unidade', 'unidades'], DOSE: ['dose', 'doses'] };
const LIG = new Set(['de','da','do','das','dos','e','com','em']);
const nomeAtivo = s => String(s || '').toLowerCase().split(/\s+/).map(w => LIG.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const dose = (q, u) => { const n = Number(q); const v = Number.isInteger(n) ? String(n) : String(n).replace('.', ','); const un = String(u || '').trim().toLowerCase(); if (un === 'un') return `${v} ${n === 1 ? 'unidade' : 'unidades'}`; return `${v}${un === '%' ? '%' : ' ' + un}`.trim(); };
const data = d => { const m = String(d || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}` : ''; };
const qtd = (v, u) => { const k = String(u || '').trim().toUpperCase(); const n = Number(v); const w = UNI[k] || [k.toLowerCase(), k.toLowerCase()]; return k === 'KG' || k === 'G' || k === 'ML' ? `${n} ${w[1]}` : `${n} ${n === 1 ? w[0] : w[1]}`; };

function agrupa(rows) {
  const m = new Map();
  for (const l of rows) {
    if (l.NRRQU == null) continue;
    const k = `${l.NRRQU}-${String(l.SERIER).trim()}`;
    if (!m.has(k)) m.set(k, { requisicao: l.NRRQU, serie: String(l.SERIER).trim(), cliente: l.CDCLI, cliente_pedido: l.CLIPED, volume: l.VOLUME, univol: l.UNIVOL, contem: Number(l.QTCONT) || 0, potes: Number(l.QTFOR) || 1, especie: String(l.ESPECIE || '').trim(), nomes: '', retirada: l.DTRET, entrada: l.DTENTR, controlado: Number(l.CTRL) > 0, sem_cadastro: Number(l.SEMCAD) > 0, itens: [] });
    if (l.COMP) m.get(k).nomes += ' | ' + String(l.COMP).toUpperCase();
    if (l.COMP && !/^(COPO|AGUA|BASE|SACHE|EMBALAG|FRASCO|POTE|TAMPA)/i.test(String(l.COMP).trim())) m.get(k).itens.push({ id: l.ITEMID, nome: nomeAtivo(l.COMP), dose: dose(l.QUANT, l.UNIDA) });
  }
  // So tinha base (ex.: BASE SHAMPOO): mostra ela, para a formula nao aparecer sem nome.
  for (const f of m.values()) if (!f.itens.length) f.itens = f.nomes.split(' | ').filter(Boolean).map((n, k) => ({ id: k, nome: nomeAtivo(n), dose: '' }));
  return [...m.values()].map(f => ({ ...f, itens: f.itens.sort((a, b) => (a.id || 0) - (b.id || 0)) }));
}
// Tipo dito pelo cliente. Especies 5 e 6 se misturam com as outras: so saem quando a unidade e claramente outra (Ricardo, 26/12).
const casaTipo = (f, g) => { const u = String(f.univol || '').trim().toUpperCase(); if (g.esp.includes(f.especie)) return true; return ['5', '6'].includes(f.especie) && (!g.uni || g.uni.includes(u)) && (!g.naoUni || !g.naoUni.includes(u)); };
const quantosTermos = (f, ts) => ts.filter(a => a.some(n => (f.nomes + ' ').includes(n))).length;
const uni = f => String(f.univol || '').trim().toUpperCase();
// Em UN (volume 1) a quantidade e o "contem"; nas outras, o volume. Em capsula, "contem" e quantas capsulas ha em cada dose.
const quanto = f => uni(f) === 'UN' && Number(f.volume) === 1 && f.contem > 0 ? f.contem : Number(f.volume);
// Varias capsulas por dose: diz as doses e o total, para o cliente nao confundir.
const emDoses = f => uni(f) === 'CAP' && f.contem > 1;
const medida = f => emDoses(f) ? `${quanto(f)} doses de ${f.contem} cápsulas (${quanto(f) * f.contem} cápsulas)` : qtd(quanto(f), f.univol);
const tamanho = f => `${f.potes > 1 ? `${f.potes} potes de ` : ''}${medida(f)}`;
const descreve = f => `${tamanho(f)}: ${f.itens.slice(0, 6).map(i => `${i.nome} ${i.dose}`.trim()).join(' + ')}${f.itens.length > 6 ? ` e mais ${f.itens.length - 6} componentes` : ''}${f.retirada ? `, retirada em ${data(f.retirada)}` : ''}`;
const curta = f => `${f.itens.slice(0, 3).map(i => i.nome).join(' + ')}${f.itens.length > 3 ? ' e outros' : ''} (${tamanho(f)})${f.retirada ? `, retirada em ${data(f.retirada)}` : ''}`;

// Aplica so o que e editavel. Devolve null quando nada muda, ou o motivo quando nao pode ir ao robo.
function mudanca(f, e) {
  const q = e.quantidade && e.quantidade !== quanto(f) && !(uni(f) === 'CAP' && f.contem > 1 && e.quantidade === quanto(f) * f.contem) ? e.quantidade : null;
  const p = e.potes && e.potes !== f.potes ? e.potes : null;
  if (e.quantidade && e.unidade && (e.unidade === 'sache' ? uni(f) !== 'ENV' : !['CAP', 'CP', 'UN'].includes(uni(f)))) return { motivo: 'quer_outro_formato' };
  if (q && (!['CAP', 'CP', 'ENV', 'UN'].includes(uni(f)) || (uni(f) === 'UN' && f.contem > 0 && Number(f.volume) !== 1))) return { motivo: 'quantidade_nao_suportada' };
  return q || p ? { quantidade: q, potes: p } : null;
}
const mudada = (f, m) => ({ ...f, retirada: null, volume: m.quantidade && !(uni(f) === 'UN' && f.contem > 0) ? m.quantidade : f.volume, contem: m.quantidade && uni(f) === 'UN' && f.contem > 0 ? m.quantidade : f.contem, potes: m.potes || f.potes });
const oQueMuda = (f, m) => [m.quantidade ? `${medida(mudada(f, m))} em vez de ${emDoses(f) ? medida(f) : quanto(f)}` : '', m.potes ? `${m.potes} ${m.potes === 1 ? 'pote' : 'potes'} em vez de ${f.potes}` : ''].filter(Boolean).join(' e ');

// O Formula Certa refaz as capsulas por dose no orcamento novo (3 viraram 2 em 26/12): nao prometer o numero.
const aviso = f => emDoses(f) ? ' No orçamento novo, o número de cápsulas em cada dose pode variar, mas a dose é a mesma.' : '';

// Mais de uma quantidade: tira as repetidas e guarda a quantidade de verdade de cada opcao, para entender a escolha depois.
function montaOpcoes(f, ops, unidade) {
  const l = [];
  for (const o of ops) {
    const m = mudanca(f, { ...o, unidade }) || {}; if (m.motivo) return m;
    const g = mudada(f, m), v = { quantidade: m.quantidade || null, potes: m.potes || null, q: quanto(g), p: g.potes, t: emDoses(g) ? quanto(g) * g.contem : null, nome: tamanho(g) };
    if (!l.some(x => x.nome === v.nome)) l.push(v);
  }
  return { opcoes: l };
}
const numeradas = ops => ops.map((o, k) => `${k + 1}. ${o.nome}`).join('\n');
const ativos = f => descreve({ ...f, retirada: null }).slice(tamanho(f).length + 2);

const T = {
  opcoes: [(f, l) => `Posso preparar estas opções pra você comparar:\n${l}\nA fórmula é a mesma em todas: ${ativos(f)}.${aviso(f)} Confirma pra mim?`, (f, l) => `Então ficam estas opções:\n${l}\nOs ativos e as doses são os mesmos: ${ativos(f)}.${aviso(f)} Posso preparar assim?`],
  filaOpcoes: ['Perfeito! Vou preparar um orçamento de cada opção e te envio por aqui, pra você comparar e escolher 😊', 'Combinado! Preparo os orçamentos das opções e te mando aqui mesmo. Aí é só me dizer qual você prefere 😊'],
  qualOpcao: [l => `Só pra eu não errar, qual destas opções você prefere?\n${l}`, l => `Me confirma qual delas você quer?\n${l}`],
  escolheu: [n => `Então é a opção de ${n}, certo? Deixo só ela no seu pedido.`, n => `Anotado, a opção de ${n}. Posso deixar só ela no seu pedido?`],
  escolheuVarias: [n => `Então ficam as opções de ${n}, certo?`, n => `Anotado, as opções de ${n}. Posso deixar assim no seu pedido?`],
  escolhida: ['Perfeito! Vou deixar o pedido do jeito que você escolheu e te envio o orçamento atualizado por aqui 😊', 'Combinado! Atualizo o seu pedido com a sua escolha e te mando o orçamento aqui mesmo 😊'],
  mudou: [(f, m) => `Fica assim: ${descreve(mudada(f, m))}. Ou seja, ${oQueMuda(f, m)}, com os mesmos ativos e as mesmas doses.${aviso(f)} Posso preparar desse jeito?`, (f, m) => `Então fica com ${oQueMuda(f, m)}: ${descreve(mudada(f, m))}. Os ativos e as doses continuam iguais.${aviso(f)} Confirma pra mim?`],
  pergunta: [
    'Claro! Qual fórmula você quer repetir? Se tiver a embalagem aí, me passa o número que vem no rótulo, algo como 123456-0.',
    'Com certeza! Me conta qual fórmula você quer repetir. Se estiver com o pote aí, o número do rótulo (tipo 123456-0) já me ajuda a achar rapidinho.',
    'Vamos lá! Qual fórmula você quer repetir? O jeito mais rápido é pelo número que vem no rótulo da embalagem, no formato 123456-0.'
  ],
  ativo: [
    'Sem problema! Me fala o nome de um dos ativos da fórmula e se ela era em cápsula, creme ou sachê, que eu procuro aqui.',
    'Tudo bem! Lembra de algum ativo que tinha nela? Se souber se era cápsula, sachê ou creme, também me ajuda a encontrar.',
    'Sem problema 😊 Me diz o nome de algum componente e se era cápsula, creme ou sachê, e eu procuro pra você.'
  ],
  achou: [f => `Achei! ${descreve(f)}.${aviso(f)} É essa, do mesmo jeito?`, f => `Encontrei aqui: ${descreve(f)}.${aviso(f)} É essa que você quer repetir, igualzinha?`, f => `Achei a sua fórmula: ${descreve(f)}.${aviso(f)} Confirma que é essa, sem mudar nada?`],
  // O tipo que o cliente disse nao apareceu: fala isso, nao apresenta como se fosse a certa.
  outroTipo: [(t, d) => `${t} eu não encontrei, mas achei esta: ${d}. Será que é ela que você quer repetir?`, (t, d) => `Olha, ${t.toLowerCase()} não apareceu aqui. Encontrei esta: ${d}. É essa que você quer?`],
  lista: [l => `Encontrei estas fórmulas suas:\n${l}\nQual delas você quer repetir? Pode ser mais de uma.`, l => `Achei mais de uma por aqui:\n${l}\nMe diz qual você quer repetir (pode ser mais de uma).`],
  // Ricardo 26/12 11h06: aqui nunca convidar o cliente a tratar de outro assunto (nada de "se precisar de algo mais"). So confirma e envia.
  fila: ['Perfeito! Vou preparar o seu orçamento e te envio por aqui 😊', 'Combinado! Estou preparando o seu orçamento e te mando por aqui assim que ficar pronto 😊', 'Ótimo! Vou preparar o orçamento dessa fórmula e te envio aqui mesmo.', 'Maravilha! Já vou cuidar do seu orçamento e te mando por aqui 😊'],
  vendedor: ['Para essa fórmula, quem vai preparar o seu orçamento é {V}, que cuidou do seu último pedido. Segue com você por aqui 😊', 'Vou passar para {V}, que cuidou do seu último pedido, preparar o seu orçamento. Segue com você por aqui!']
};

const NOME_TIPO = { capsula: 'Em cápsula', sache: 'Em sachê', dermato: 'Em creme, gel ou loção', diferenciada: 'Nesse formato' };

const out = [];
for (const it of $('Entende a mensagem').all()) {
  const c = it.json;
  const rows = linhas.filter(l => String(l.CEN || '').trim() === c.cen && l.NRRQU != null);
  let forms = agrupa(rows);
  const r = { cenario: c.cenario, entrada: c.texto_cliente, etapa_antes: c.etapa || 'inicio', acao: c.acao, motivo: c.motivo || null, resposta: null, etapa_depois: null, candidatos: [], fila: [], enviar: ENVIAR, liberado: c.liberado };
  const vend = c.vendedor_ultimo_pedido || 'o vendedor';
  const paraVendedor = m => { r.acao = 'vendedor'; r.motivo = m; r.resposta = pick(T.vendedor).replace('{V}', vend); r.etapa_depois = 'transferir_vendedor_ultimo_pedido'; };

  if (c.acao === 'perguntar_numero') { r.resposta = pick(T.pergunta); r.etapa_depois = 'repete_pergunta'; }
  else if (c.acao === 'perguntar_ativo') { r.resposta = pick(T.ativo); r.etapa_depois = 'repete_ativo'; }
  else if (c.acao === 'vendedor') paraVendedor(c.motivo);
  else if (['perguntar_escolha', 'confirmar_escolha', 'escolha_confirmada'].includes(c.acao)) {
    const cd = c.escolhidas[0], ops = cd.opcoes;
    r.candidatos = [{ requisicao: cd.requisicao, serie: cd.serie, opcoes: ops, perguntou: cd.perguntou || false }];
    const nome = (c.indices || []).map(k => ops[k].nome).join(' e de ');
    if (forms.length !== 1 || forms[0].cliente !== forms[0].cliente_pedido) { r.candidatos = []; paraVendedor('formula_nao_encontrada_na_conferencia'); }
    else if (c.acao === 'perguntar_escolha' && cd.perguntou) { r.candidatos = []; paraVendedor('escolha_nao_entendida'); } // pergunta uma vez so
    else if (c.acao === 'perguntar_escolha') { r.candidatos[0].perguntou = true; r.resposta = pick(T.qualOpcao)(numeradas(ops)); r.etapa_depois = 'repete_opcoes'; }
    else if (c.acao === 'confirmar_escolha') { r.candidatos[0].escolhida = c.indices; r.resposta = pick(c.indices.length > 1 ? T.escolheuVarias : T.escolheu)(nome); r.etapa_depois = 'repete_escolha'; }
    else {
      r.resposta = pick(T.escolhida); r.etapa_depois = 'transferir_usuario_robo_em_atendimento';
      const ed = k => ({ quantidade: ops[k].quantidade || '', potes: ops[k].potes || '' }), sai = ops.map((_, k) => k).filter(k => !c.indices.includes(k));
      // Para a tarefa "escolher" do robo (escolher.ps1). Por enquanto so fica anotado: a fila ainda nao recebe.
      r.escolha = { pedido: c.pedido, requisicao: String(cd.requisicao), serie: cd.serie, ficam: c.indices.map(ed), saem: sai.map(ed) };
    }
  }
  else if (c.acao === 'busca_numero' || ['busca_ativo', 'busca_lista', 'busca_ultimo', 'busca_tipo'].includes(c.acao)) {
    const outro = forms.filter(f => f.cliente !== f.cliente_pedido);
    forms = forms.filter(f => f.cliente === f.cliente_pedido);
    const b = c.busca || {};
    if (c.acao === 'busca_ativo') {
      // quem tem mais dos ativos ditos fica; o tipo so filtra se sobrar alguma
      const mx = Math.max(0, ...forms.map(f => quantosTermos(f, b.termos)));
      forms = forms.filter(f => quantosTermos(f, b.termos) === mx);
      if (b.regra) { const s = forms.filter(f => casaTipo(f, b.regra)); r.tipo_usado = s.length > 0; if (s.length) forms = s; }
    }
    // sem composicao no cadastro nao da para o cliente conferir
    const semNome = forms.length; forms = forms.filter(f => f.itens.length); const escondeu = semNome > forms.length;
    // disse a quantidade: fica a formula com ela; se nenhuma tem, e mudanca de quantidade, que o robo faz (Ricardo, 26/12). Em g ou ml vai ao vendedor
    if (b.quantidade && forms.length) { const s = forms.filter(f => quanto(f) === b.quantidade); if (s.length) forms = s; }
    const outraQtd = b.gml && forms.length && forms.every(f => ['G', 'ML'].includes(uni(f))) && !forms.some(f => Number(f.volume) === b.gml || f.contem === b.gml);
    if (escondeu && (!forms.length || c.acao === 'busca_ultimo')) paraVendedor('formula_sem_composicao');
    else if (outraQtd) paraVendedor('quer_outra_quantidade');
    else if (c.acao === 'busca_numero' && outro.length && !forms.length) paraVendedor('requisicao_de_outro_cliente');
    else if (!forms.length) {
      if ((c.etapa || 'inicio') === 'inicio' && c.acao !== 'busca_numero') { r.acao = 'perguntar_numero'; r.motivo = 'nao_achou_no_inicio'; r.resposta = pick(T.pergunta); r.etapa_depois = 'repete_pergunta'; }
      else if (c.etapa === 'repete_pergunta') { r.acao = 'perguntar_ativo'; r.motivo = 'nao_achou_numero'; r.resposta = c.acao === 'busca_numero' ? pick(['Não encontrei esse número por aqui. Me diz o nome de algum ativo da fórmula que eu procuro por ele.', 'Esse número não apareceu aqui. Lembra o nome de algum ativo da fórmula? Com ele eu procuro.']) : pick(T.ativo); r.etapa_depois = 'repete_ativo'; }
      else paraVendedor('nao_achou_formula');
    } else {
      // so formulas diferentes, mais recentes primeiro, ate 4
      const vistos = new Set();
      forms = forms.sort((a, b) => new Date(b.entrada) - new Date(a.entrada)).filter(f => { const k = f.itens.map(i => i.nome + i.dose).join('|') + tamanho(f); if (vistos.has(k)) return false; vistos.add(k); return true; });
      // disse so o tipo: primeiro as especies que batem, depois as 5 e 6 que podem ser
      if (c.acao === 'busca_tipo' && b.regra) forms = [...forms.filter(f => b.regra.esp.includes(f.especie)), ...forms.filter(f => !b.regra.esp.includes(f.especie))];
      r.achadas = forms.length; forms = forms.slice(0, c.acao === 'busca_ultimo' ? 9 : 4); // o ultimo pedido aparece inteiro
      r.candidatos = forms.map(f => ({ requisicao: f.requisicao, serie: f.serie, descricao: descreve(f), controlado: f.controlado, sem_cadastro: f.sem_cadastro, opcoes: b.opcoes || null, quantidade: b.quantidade || null, potes: b.potes || null, unidade: b.unidade || null }));
      const op1 = forms.length === 1 && b.opcoes ? montaOpcoes(forms[0], b.opcoes, b.unidade) : null;
      const m1 = forms.length === 1 ? (op1 && op1.opcoes && op1.opcoes.length === 1 ? mudanca(forms[0], op1.opcoes[0]) : op1 && op1.motivo ? op1 : mudanca(forms[0], b)) : null;
      if (op1) r.candidatos[0] = { ...r.candidatos[0], opcoes: op1.opcoes && op1.opcoes.length > 1 ? op1.opcoes : null, ...(m1 && !m1.motivo ? m1 : {}) };
      if (op1 && op1.opcoes && op1.opcoes.length > 1 && r.tipo_usado !== false) { r.resposta = `Achei a sua fórmula! ${pick(T.opcoes)(forms[0], numeradas(op1.opcoes))}`; r.etapa_depois = 'repete_confirma'; }
      else if (op1 && r.tipo_usado === false) { r.candidatos = []; paraVendedor('quer_outro_formato'); }
      else if (m1 && m1.motivo) { r.candidatos = []; paraVendedor(m1.motivo); }
      else if (m1 && r.tipo_usado !== false) { r.resposta = `Achei a sua fórmula! ${pick(T.mudou)(forms[0], m1)}`; r.etapa_depois = 'repete_confirma'; }
      else if (m1) { r.candidatos = []; paraVendedor('quer_outro_formato'); }
      else
      if (forms.length === 1) { r.resposta = r.tipo_usado === false ? pick(T.outroTipo)(NOME_TIPO[b.tipo], descreve(forms[0])) : pick(T.achou)(forms[0]); r.etapa_depois = 'repete_confirma'; }
      else { r.resposta = (r.tipo_usado === false ? `${NOME_TIPO[b.tipo]} eu não encontrei. ` : '') + pick(T.lista)(forms.map((f, k) => `${k + 1}. ${curta(f)}`).join('\n')); r.etapa_depois = 'repete_escolhe'; }
    }
  } else if (c.acao === 'pronto_para_fila' || c.acao === 'confirmar_mudanca') {
    const esc = agrupa(rows); const pedido = f => (c.escolhidas || []).find(e => String(e.requisicao) === String(f.requisicao) && String(e.serie).trim() === f.serie) || {};
    const comOpcoes = esc.length === 1 && pedido(esc[0]).opcoes ? montaOpcoes(esc[0], pedido(esc[0]).opcoes, pedido(esc[0]).unidade) : null;
    const varias = comOpcoes && comOpcoes.opcoes && comOpcoes.opcoes.length > 1 ? comOpcoes.opcoes : null;
    const mud = esc.map(f => comOpcoes ? (comOpcoes.motivo ? comOpcoes : mudanca(f, comOpcoes.opcoes[0])) : mudanca(f, pedido(f)));
    if (!esc.length || esc.length < (c.escolhidas || []).length) paraVendedor('formula_nao_encontrada_na_conferencia');
    else if (esc.some(f => f.controlado)) paraVendedor('tem_controlado');
    else if (esc.some(f => f.sem_cadastro)) paraVendedor('item_sem_cadastro');
    else if (esc.some(f => f.cliente !== f.cliente_pedido)) paraVendedor('requisicao_de_outro_cliente');
    else if (mud.some(m => m && m.motivo)) paraVendedor(mud.find(m => m && m.motivo).motivo);
    else if (varias) {
      r.candidatos = [{ requisicao: esc[0].requisicao, serie: esc[0].serie, opcoes: varias }];
      if (c.acao === 'confirmar_mudanca') { r.resposta = pick(T.opcoes)(esc[0], numeradas(varias)); r.etapa_depois = 'repete_confirma'; }
      else {
        r.resposta = pick(T.filaOpcoes); r.etapa_depois = 'repete_opcoes'; // continua com a Monica: ela espera a escolha
        r.fila = varias.map(o => ({ pedido: c.pedido, requisicao: String(esc[0].requisicao), serie: esc[0].serie, editaveis: { quantidade: o.quantidade || '', potes: o.potes || '' }, modo: 'ensaio', status: 'NOVO' }));
      }
    }
    else if (c.acao === 'confirmar_mudanca') {
      r.candidatos = esc.map((f, k) => ({ requisicao: f.requisicao, serie: f.serie, quantidade: mud[k] ? mud[k].quantidade : null, potes: mud[k] ? mud[k].potes : null }));
      r.resposta = mud[0] ? `${pick(['Certo!', 'Combinado!'])} ${pick(T.mudou)(esc[0], mud[0])}` : pick(T.achou)(esc[0]); r.etapa_depois = 'repete_confirma';
    }
    else {
      r.resposta = pick(T.fila); r.etapa_depois = 'transferir_usuario_robo_em_atendimento';
      // Payload do robo: so "editaveis" muda. O resto (cliente, doses, forma, Q.S.P.) a fila le no banco, nao vem da conversa.
      r.fila = esc.map((f, k) => ({ pedido: c.pedido, requisicao: String(f.requisicao), serie: f.serie, editaveis: { quantidade: (mud[k] && mud[k].quantidade) || '', potes: (mud[k] && mud[k].potes) || '' }, modo: 'ensaio', status: 'NOVO' }));
    }
  }
  out.push({ json: r });
}
return out;
