// Entrada da fila: outro fluxo deste n8n manda { pedido, modo, formulas: [{ requisicao, serie }] }. Entra tudo junto ou nada.
// So aceita modo ensaio. Excecao com o ok do Ricardo (26/12 10h40): enviar 1 formula no pedido de teste dele, so em 26/12.
const TESTE_ENVIAR = { pedido: '10718046', ate: '2026-12-27T03:00:00Z' };
const b = $('Quem chama').first().json || {};
const t = v => String(v ?? '').trim();
const nao = motivo => [{ json: { ok: false, motivo } }];
const formulas = Array.isArray(b.formulas) ? b.formulas : [];
const podeEnviar = t(b.modo) === 'enviar' && t(b.pedido) === TESTE_ENVIAR.pedido && formulas.length === 1 && Date.now() < Date.parse(TESTE_ENVIAR.ate);
if (t(b.modo) !== 'ensaio' && !podeEnviar) return nao('So aceito modo ensaio.');
if (!/^\d{6,10}$/.test(t(b.pedido))) return nao('Numero do pedido invalido.');
if (!formulas.length || formulas.length > 5) return nao('Mande de 1 a 5 formulas.');
if (formulas.some(f => !f || !/^\d{1,9}$/.test(t(f.requisicao)) || !/^\d$/.test(t(f.serie)))) return nao('Requisicao ou serie invalida.');
if (formulas.some(f => t(f.capsulas))) return nao('Quantidade diferente vai para o vendedor.');
const chaves = formulas.map(f => Number(t(f.requisicao)) + '-' + t(f.serie));
if (new Set(chaves).size !== chaves.length) return nao('A mesma formula veio duas vezes.');
const aberta = $input.all().map(i => i.json).find(l => l.id && t(l.pedido) === t(b.pedido) && ['NOVO', 'PRONTO', 'PEGO'].includes(l.status));
if (aberta) return nao('Este pedido ja esta na fila.');
return formulas.map(f => ({ json: { ok: true, pedido: t(b.pedido), requisicao: String(Number(t(f.requisicao))), serie: t(f.serie), modo: t(b.modo), status: 'NOVO' } }));
