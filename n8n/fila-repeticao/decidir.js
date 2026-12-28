// Diz se cada linha pode ir ao robo. Na duvida, vai para o vendedor, com o motivo. Um pedido so segue inteiro.
const CLIENTES_LIBERADOS = ['53']; // em teste: so o cadastro do Ricardo. Mudar aqui e no config.txt do robo.
// Atendimento novo leva de 5 a 20 minutos para chegar a copia do banco: ate la a linha continua NOVO e e conferida de novo.
const ESPERA_MS = 30 * 60000, ESPERANDO = 'Esperando o pedido, com o cliente, chegar a copia do banco.';
const linhas = $('Linhas novas').all().map(i => i.json);
const achado = {};
for (const i of $input.all()) if (i.json.ID) achado[String(i.json.ID)] = i.json;
const t = v => String(v ?? '').trim();
// Retrato travado da requisicao: UNIDADE/VOLUME/CONTEM/POTES. O robo so mexe se a tela mostrar exatamente isto.
const original = a => { const o = [t(a.UNIVOL).toUpperCase(), ...[a.VOLUME, a.QTCONT, a.QTFOR].map(v => t(v) === '' ? '' : String(Number(v)))].join('/'); return /^[A-Z]{1,4}(\/\d{1,4}(\.\d+)?){2}\/[1-9]\d?$/.test(o) ? o : ''; };
// UN: a quantidade e o "contem" e so vale com volume 1.
const daParaMudar = o => { const [u, v, c] = o.split('/'); return ['CAP', 'CP', 'ENV'].includes(u) || (u === 'UN' && (v === '1' || c === '0')); };
// Ricardo, 26/12: repetir o desconto da ultima compra. % inteiro sobre o preco cheio; acima do limite vai ao vendedor. Acrescimo nao e repetido.
const DESCONTO_MAXIMO = 40; // mudar aqui e no config.txt do robo
const desconto = a => Number(a.PRCOBR) > 0 ? Math.round(Number(a.VRDSC || 0) * 100 / Number(a.PRCOBR)) : 0;
// Preco cheio de antes, proporcional ao que vai ser feito agora. Vazio = sem referencia: o robo grava e nao envia.
// Ricardo, 28/12: o cliente paga o mesmo valor da ultima compra. Pago = cheio menos desconto (conferido no caixa em 28/12; o acrescimo nao entra).
const precoPago = (a, l) => { const cheio = precoAntes(a, l); return cheio === '' ? '' : (Number(cheio) * (Number(a.PRCOBR) - Number(a.VRDSC || 0)) / Number(a.PRCOBR)).toFixed(2); };
const precoAntes = (a, l) => {
  const o = original(a); if (!(Number(a.PRCOBR) > 0) || !o) return '';
  const [u, v, c, p] = o.split('/'); const base = Number(u === 'UN' && c !== '0' ? c : v);
  const k = (t(l.capsulas) && base > 0 ? Number(t(l.capsulas)) / base : 1) * (t(l.potes) ? Number(t(l.potes)) / Number(p) : 1);
  return (Number(a.PRCOBR) * k).toFixed(2);
};
// O que vai ser feito, para achar repetidas: a mesma formula so pode vir de novo em outra quantidade ou numero de potes.
const quanto = (a, l) => { const o = original(a); if (!o) return ''; const [u, v, c, p] = o.split('/'); const peloContem = u === 'UN' && c !== '0'; const q = t(l.capsulas); return [q && !peloContem ? q : v, q && peloContem ? q : c, t(l.potes) || p].map(Number).join('/'); };
const saida = linhas.map(l => {
  const a = achado[String(l.id)]; let motivo = '';
  const fone = t(a && a.TELEFONE).replace(/\D/g, '').replace(/^0+/, '');
  if (!a) motivo = 'Nao achei a requisicao (ou numero invalido na fila).';
  else if (!['ensaio', 'gravar', 'enviar'].includes(t(l.modo))) motivo = 'Modo invalido na fila.';
  else if (t(a.CLIENTE_PEDIDO) === '' && Date.now() - new Date(l.createdAt).getTime() < ESPERA_MS) motivo = ESPERANDO;
  else if (t(a.CLIENTE) === '' || t(a.CLIENTE) !== t(a.CLIENTE_PEDIDO)) motivo = 'O cliente da requisicao nao e o cliente do pedido.';
  else if (!CLIENTES_LIBERADOS.includes(t(a.CLIENTE))) motivo = 'Cliente fora da lista liberada para teste.';
  else if (Number(a.CONTROLADOS) !== 0) motivo = 'Tem item controlado.';
  else if (Number(a.SEM_CADASTRO) !== 0) motivo = 'Tem item sem cadastro: nao da para saber se e controlado.';
  else if (!['S', 'N'].includes(t(a.QSP))) motivo = 'Q.S.P. da requisicao original nao esta claro.';
  else if (t(l.capsulas) !== '' && !/^[1-9]\d{0,2}$/.test(t(l.capsulas))) motivo = 'Quantidade de capsulas invalida.';
  else if (t(l.potes) !== '' && !/^[1-9]\d?$/.test(t(l.potes))) motivo = 'Numero de potes invalido.';
  else if ((t(l.capsulas) !== '' || t(l.potes) !== '') && !original(a)) motivo = 'Nao sei ler a quantidade da requisicao original.';
  else if (t(l.capsulas) !== '' && !daParaMudar(original(a))) motivo = 'Quantidade em gramas ou ml nao e mudada pelo robo.';
  else if (desconto(a) > DESCONTO_MAXIMO) motivo = 'Desconto da ultima compra acima de ' + DESCONTO_MAXIMO + '%.';
  else if (!/^\d{10,11}$/.test(fone)) motivo = 'Pedido sem telefone valido.';
  return { id: l.id, pedido: t(l.pedido), chave: t(l.requisicao) + '-' + t(l.serie), quanto: a ? quanto(a, l) : '', modo: t(l.modo), motivo, cliente: a ? t(a.CLIENTE) : '', qsp: a ? t(a.QSP) : '', original: a ? original(a) : '', desconto: a ? String(desconto(a)) : '', precoantes: a ? precoAntes(a, l) : '', precopago: a ? precoPago(a, l) : '', telefone: fone };
});
for (const s of saida) {
  const mesmas = saida.filter(x => x.pedido === s.pedido);
  if (!s.motivo && mesmas.some(x => x.id !== s.id && x.chave === s.chave && (x.quanto === s.quanto || !x.quanto || !s.quanto))) s.motivo = 'A mesma formula esta duas vezes na fila deste pedido, com a mesma quantidade.';
  if (!s.motivo && mesmas.some(x => x.modo !== s.modo)) s.motivo = 'O pedido tem linhas com modos diferentes.';
}
return saida.map(s => {
  if (saida.some(x => x.pedido === s.pedido && x.motivo === ESPERANDO) && !saida.some(x => x.pedido === s.pedido && x.motivo && x.motivo !== ESPERANDO)) return { json: { id: s.id, status: 'NOVO', motivo: ESPERANDO, cliente: '', qsp: '', original: '', desconto: '', precoantes: '', precopago: '', telefone: '' } };
  const outra = saida.find(x => x.pedido === s.pedido && x.motivo);
  const motivo = s.motivo || (outra ? 'Outra formula do mesmo pedido precisa do vendedor.' : '');
  return { json: { id: s.id, status: motivo ? 'VENDEDOR' : 'PRONTO', motivo, cliente: s.cliente, qsp: s.qsp, original: s.original, desconto: s.desconto, precoantes: s.precoantes, precopago: s.precopago, telefone: motivo ? '' : s.telefone } };
});
