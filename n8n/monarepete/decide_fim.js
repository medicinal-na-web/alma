// ----- no do n8n. Entra o contexto ou a volta de uma leitura (CPF, Pagamento 1, agenda). Os digitos do CPF nao vao para a tabela.
let x = $input.first().json || {}, c = $('Monta contexto').first().json.ctx;
// Antes de agir: outra pessoa da equipe assumiu? Quem recebe, se precisar passar? Uma consulta por acao, nunca por minuto parado.
let eq = null; try { eq = $('Quem esta com o atendimento').first().json || null; } catch (err) {}
if (!eq && c.evento === 'mensagem' && Date.now() - new Date(c.ultimo).getTime() > 6e5 && new Date().getMinutes() % 5) return []; // Formula Certa fora ha mais de 10 min: tenta de 5 em 5
if (!eq) return negocia(c).acao === 'nada' ? [] : [{ json: { ler: 'equipe', passo: 'conferir', pedido: c.pedido, dono: c.dono || '', pago: ['neg_link', 'neg_entrada', 'neg_final', 'neg_despedida', 'neg_encerrado'].includes(c.etapa) } }];
if (eq.ok !== true) return []; // Formula Certa em pausa ou fora: tenta de novo no proximo minuto
if (x.passo === 'conferir') x = { ctx: c };
c = { ...c, humano: eq.humano === true, dono: c.dono || eq.dono || '', vendedor: eq.vendedor_mostra || c.vendedor };
let e = { ...c };
if (!x.ctx) {
  if (x.passo === 'ler_cpf') { const l = x.ok === true ? { finais: x.finais } : { erro: x.motivo || 'nao_leu' }; e = c.etapa === 'neg_cpf' ? (l.erro || !l.finais ? { ...c, ...l, evento: 'cpf_lido', etapa: 'neg_cpf_lendo' } : { ...c, ...l }) : { ...c, ...l, evento: 'cpf_lido', etapa: 'neg_cpf_lendo' }; }
  else if (x.passo === 'pagamento_1') e = { ...c, evento: 'status_mudou', etapa: 'neg_link', ok: x.ok === true };
  else if (c.evento === 'pago') e = { ...c, agenda: x.pedido ? x : { ok: false, motivo: 'nao_lida' } };
  else e = { ...c, evento: 'cpf_lido', etapa: 'neg_cpf_lendo', erro: 'subfluxo_falhou' };
}
if (e.evento === 'mensagem' && e.etapa === 'neg_cpf' && !e.finais) return [{ json: { ler: 'cpf', passo: 'ler_cpf', pedido: c.pedido } }];
if (e.evento === 'pago' && e.etapa === 'neg_link' && !e.agenda) return [{ json: { ler: 'agenda', pedido: c.pedido } }];
const diaEscrito = d => { const x = new Date(d + 'T12:00:00Z'); return ['no domingo', 'na segunda-feira', 'na terça-feira', 'na quarta-feira', 'na quinta-feira', 'na sexta-feira', 'no sábado'][x.getUTCDay()] + ', ' + d.slice(8, 10) + '/' + d.slice(5, 7); };
const r = negocia(e);
if (r.comando && r.comando.tipo === 'ler_cpf') return [{ json: { ler: 'cpf', passo: 'ler_cpf', pedido: c.pedido } }];
if (r.acao === 'nada') return [];
const f = String(e.finais || ''), tapa = s => f ? String(s || '').split('*' + f + '*').join('*§§*') : String(s || '');
const cmd = r.comando || {}, estado = { dono: c.dono, ultimo: c.ultimo, candidatos: [], fila_ate: c.fila_ate || 0, orcamentos: c.orcamentos || [], total: c.total || null, valor_mantido: c.valor_mantido || '', perguntou: r.perguntou || 0, pediu_desconto: r.pediu_desconto || c.pediu_desconto || 0, avisou_espera: r.avisou_espera || c.avisou_espera || false, respondeu_duvida: r.respondeu_duvida || c.respondeu_duvida || 0,
  // Dia da retirada em loja, para responder depois. Nas entregas a data do robo e interna: nao guarda.
  retirada_dia: c.retirada_dia || (r.acao === 'dar_entrada' && (e.agenda || {}).tipo === 'retirada' ? diaEscrito(e.agenda.data) : '') };
return [{ json: { ler: '', pedido: c.pedido, acao: r.acao, motivo: r.motivo === 'vendedor_assumiu' ? eq.motivo || r.motivo : r.motivo || '', resposta: tapa(r.resposta), etapa: e.etapa || 'repete_opcoes', etapa_depois: r.etapa_depois, estado: JSON.stringify(estado),
  // Na etapa do CPF o texto do cliente pode trazer numeros: nao fica guardado.
  texto_cliente: c.evento === 'mensagem' ? (c.etapa === 'neg_cpf' ? String(c.texto_cliente).replace(/\d/g, '#') : c.texto_cliente) : '(' + e.evento + ')',
  comando: JSON.stringify({ tipo: cmd.tipo || '', retirada: cmd.retirada || '', vendedor_id: /vendedor$/.test(cmd.tipo || '') ? eq.vendedor_id || '' : '', vendedor: /vendedor$/.test(cmd.tipo || '') ? eq.vendedor_nome || '' : '' }) } }];
