// Entrada da fila. Outro fluxo deste n8n manda o payload { pedido, modo, formulas: [{ requisicao, serie, editaveis: { quantidade, potes } }] }. Entra tudo junto ou nada.
// Editavel: so quantidade e potes (vazio = igual; Ricardo, 26/12). Todo o resto e travado: cliente, doses, forma e Q.S.P. vem do banco.
// Qualquer outro campo no payload recusa o pedido inteiro.
// Modo ensaio para qualquer pedido. Modo enviar so para os pedidos desta lista, que so entram aqui com o ok do Ricardo (teste no numero dele).
const PODE_ENVIAR = [];
const b = $('Quem chama').first().json || {};
const t = v => String(v ?? '').trim();
const nao = motivo => [{ json: { ok: false, motivo } }];
const formulas = Array.isArray(b.formulas) ? b.formulas : [];
const modo = t(b.modo);
if (modo !== 'ensaio' && !(modo === 'enviar' && PODE_ENVIAR.includes(t(b.pedido)))) return nao('Este pedido so pode entrar em modo ensaio.');
if (!/^\d{6,10}$/.test(t(b.pedido))) return nao('Numero do pedido invalido.');
if (!formulas.length || formulas.length > 5) return nao('Mande de 1 a 5 formulas.');
if (formulas.some(f => !f || !/^\d{1,9}$/.test(t(f.requisicao)) || !/^\d$/.test(t(f.serie)))) return nao('Requisicao ou serie invalida.');
const so = (o, pode) => Object.keys(o).every(k => pode.includes(k));
if (!so(b, ['pedido', 'modo', 'formulas']) || formulas.some(f => !so(f, ['requisicao', 'serie', 'editaveis']))) return nao('Veio um campo travado. So quantidade e potes podem mudar.');
const ed = f => f.editaveis === undefined ? {} : f.editaveis;
if (formulas.some(f => !ed(f) || typeof ed(f) !== 'object' || !so(ed(f), ['quantidade', 'potes']))) return nao('So quantidade e potes podem mudar.');
if (formulas.some(f => !/^([1-9]\d{0,2})?$/.test(t(ed(f).quantidade)) || !/^([1-9]\d?)?$/.test(t(ed(f).potes)))) return nao('Quantidade ou potes invalidos.');
const chaves = formulas.map(f => Number(t(f.requisicao)) + '-' + t(f.serie) + '-' + t(ed(f).quantidade) + '-' + t(ed(f).potes)); // quantidades diferentes = opcoes para o cliente escolher
if (new Set(chaves).size !== chaves.length) return nao('A mesma formula veio duas vezes, com a mesma quantidade.');
const aberta = $input.all().map(i => i.json).find(l => l.id && t(l.pedido) === t(b.pedido) && ['NOVO', 'PRONTO', 'PEGO'].includes(l.status));
if (aberta) return nao('Este pedido ja esta na fila.');
return formulas.map(f => ({ json: { ok: true, pedido: t(b.pedido), requisicao: String(Number(t(f.requisicao))), serie: t(f.serie), capsulas: t(ed(f).quantidade), potes: t(ed(f).potes), modo, status: 'NOVO' } }));
