// Guarda se a passagem deu certo, na mesma tabela da conversa. Nao guarda o nome de ninguem alem do vendedor.
const r = $input.first().json || {}, linhas = $('Le ultima linha').all().map(i => i.json).filter(l => l.id).sort((a, b) => b.id - a.id), u = linhas[0] || {};
return [{ json: { pedido: String(r.pedido || u.pedido || ''), acao: r.ok ? 'passou_ao_vendedor' : 'PASSAGEM_FALHOU', motivo: [r.motivo, r.vendedor_nome, r.vendedor_regra].filter(Boolean).join(' | '), etapa: u.etapa_depois || '', etapa_depois: 'fim', estado: u.candidatos_depois || '{}' } }];
