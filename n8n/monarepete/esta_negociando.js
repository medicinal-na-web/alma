// So deixa seguir quando ha o que fazer na negociacao. Fora disso nao consulta mais nada.
const linhas = $('Etapa da negociacao').all().map(i => i.json).filter(l => l.id).sort((a, b) => b.id - a.id), ult = linhas[0];
if (!ult) return [];
const etapa = ult.etapa_depois || '';
if (/^neg_/.test(etapa)) return [{ json: { etapa } }];
// Esperando o robo: pediu opcoes de quantidade (repete_opcoes) ou confirmou uma formula so (pronto_para_fila, que guarda a etapa como fim).
if (etapa !== 'repete_opcoes' && ult.acao !== 'pronto_para_fila') return [];
// O robo terminou de mandar o orcamento? So contam as linhas que ainda nao passaram por uma negociacao.
const ja = Math.max(0, ...linhas.map(l => { try { return JSON.parse(l.candidatos_depois).fila_ate || 0; } catch (e) { return 0; } }));
const minhas = $('Fila do pedido').all().map(i => i.json).filter(l => l.id > ja && l.modo === 'enviar');
return minhas.length && minhas.every(l => ['FEITO', 'PAROU', 'VENDEDOR'].includes(l.status)) ? [{ json: { etapa, ja } }] : [];
