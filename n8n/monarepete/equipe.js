// MONAREPETE - quem esta com o atendimento (passo conferir) e passagem real ao vendedor (passo passar). NAO envia mensagem.
// conferir: se outra pessoa da equipe assumiu, ou se o atendimento foi finalizado ou mudou de status, humano = true e a Monica para (regra do Ricardo de 22/12 12h49).
// passar: transfere e deixa Em Atendimento. So com PODE_PASSAR (no Preparar). Antes confere de novo, para nunca tirar o atendimento de quem ja assumiu.
// Vendedor = quem atendeu por ultimo e esta na lista de quem recebe; ferias = substituto; ninguem = rodizio. Mesmas listas do a8cS (a9d442fd, 29/12): manter iguais.
const limpa = n => String(n || '').replace(/\uFFFD/g, 'a').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
const RECEBE = ['matheus franco', 'thais santiago', 'joao couto', 'camila camurci', 'angel silva', 'nathan branco', 'maria amelia', 'raphael neto', 'guilherme', 'maria carolina', 'nicole betiati', 'luana macelino', 'ariadine figueiredo', 'arilton goncalves', 'junior gonsalves'];
const PAUSA = ['thais santiago', 'ariadine figueiredo']; // fora do historico e do rodizio (Ricardo 22/12 15h46)
const FERIAS = { 'maria carolina': 'camila camurci', 'nicole betiati': 'matheus franco', 'luana macelino': 'angel silva', 'ariadine figueiredo': 'thais santiago', 'junior gonsalves': 'joao couto' }; // ate 12/01
const RODIZIO = ['nathan branco', 'maria amelia', 'raphael neto'];
const APELIDO = n => /^arilton( |$)/.test(n) ? 'junior gonsalves' : n;
const contem = (nome, curto) => { const t = limpa(nome).split(' '), y = curto.split(' '); return y[0] === t[0] && y.every(w => t.includes(w)); }; // o ERP traz o nome do meio, o FC nao
function escolhe(historico, operadores, contagem) { // historico: nomes do ERP, do mais recente ao mais antigo
  const op = curto => { const a = operadores.filter(o => contem(o.nome, curto)); if (a.length === 1) return a[0]; const e = a.filter(o => limpa(o.nome) === curto); return e.length === 1 ? e[0] : null; };
  const pronto = (o, regra) => { const p = String(o.nome).trim().split(/\s+/), rep = operadores.filter(x => limpa(x.nome).split(' ')[0] === limpa(p[0])).length > 1; return { id: o.id, nome: o.nome, mostra: p.slice(0, rep && p[1] ? 2 : 1).join(' '), regra }; };
  for (const h of historico) {
    let c = RECEBE.find(x => contem(h, x)); if (!c || PAUSA.includes(c)) continue;
    c = APELIDO(c); const o = op(FERIAS[c] || c); if (o) return pronto(o, FERIAS[c] ? 'historico_ferias' : 'historico');
  }
  const n = c => Object.keys(contagem || {}).reduce((s, k) => s + (contem(k, c) ? Number(contagem[k]) || 0 : 0), 0);
  for (const c of [...RODIZIO].sort((a, b) => n(a) - n(b))) { const o = op(c); if (o) return pronto(o, 'rodizio'); }
  return null;
}
// Status em que a Monica pode seguir: Novo (1), Em Atendimento (2), Aguardando Confirmacao (4) e os personalizados Triagem e Pagamento 1. Depois de pago o status pode mudar sozinho: nao conta.
const statusOk = (tipo, nome, pago) => pago || [1, 2, 4].includes(tipo) || /^(triagem|pagamento ?\d|aguardando confirma)/i.test(nome || '');
function dequem(at, statusNome, m) { // m.dono: quem estava com o atendimento quando a Monica comecou. m.robos: nomes que contam como o proprio robo
  const nome = limpa(at.atendenteNome), robo = !at.atendenteId || /^or.?amentista/.test(nome) || (m.robos || []).some(r => contem(nome, r));
  if (!robo && String(at.atendenteId) !== String(m.dono || '')) return 'outra_pessoa_assumiu';
  if (Number(at.status) === 3 && !m.pago) return 'atendimento_finalizado';
  return statusOk(Number(at.status), statusNome, m.pago) ? '' : 'status_mudou';
}
if (typeof module !== 'undefined') module.exports = { escolhe, dequem };
