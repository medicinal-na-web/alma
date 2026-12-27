// Resposta da IA -> so os dados das formulas. Erro ou texto fora do formato = foto nao lida: a Monica pergunta o numero.
const { corpo, ...j } = $('Baixa a foto').first().json, r = $input.first().json || {};
let foto = { erro: 'nao_lida', formulas: [] };
try {
  const t = r.content.filter(p => p.type === 'text').map(p => p.text).join(''), l = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  foto = { formulas: (l.formulas || []).slice(0, 9).map(f => ({ requisicao: String(f.requisicao || '').slice(0, 14), completos: f.ativos_completos !== false, ativos: (f.ativos || []).slice(0, 30).map(a => ({ nome: String(a.nome || '').slice(0, 60), dose: String(a.dose || '').slice(0, 20) })) })) };
} catch (e) { /* fica nao_lida */ }
return [{ json: { ...j, foto } }];
