// ----- no do n8n. Entra o contexto ou a volta de uma leitura (CPF, Pagamento 1, agenda). Os digitos do CPF nao vao para a tabela.
const x = $input.first().json || {}, c = $('Monta contexto').first().json.ctx;
let e = { ...c };
if (!x.ctx) {
  if (x.passo === 'ler_cpf') { const l = x.ok === true ? { finais: x.finais } : { erro: x.motivo || 'nao_leu' }; e = c.etapa === 'neg_cpf' ? (l.erro || !l.finais ? { ...c, ...l, evento: 'cpf_lido', etapa: 'neg_cpf_lendo' } : { ...c, ...l }) : { ...c, ...l, evento: 'cpf_lido', etapa: 'neg_cpf_lendo' }; }
  else if (x.passo === 'pagamento_1') e = { ...c, evento: 'status_mudou', etapa: 'neg_link', ok: x.ok === true };
  else if (c.evento === 'pago') e = { ...c, agenda: x.pedido ? x : { ok: false, motivo: 'nao_lida' } };
  else e = { ...c, evento: 'cpf_lido', etapa: 'neg_cpf_lendo', erro: 'subfluxo_falhou' };
}
if (e.evento === 'mensagem' && e.etapa === 'neg_cpf' && !e.finais) return [{ json: { ler: 'cpf', passo: 'ler_cpf', pedido: c.pedido } }];
if (e.evento === 'pago' && e.etapa === 'neg_link' && !e.agenda) return [{ json: { ler: 'agenda', pedido: c.pedido } }];
const r = negocia(e);
if (r.comando && r.comando.tipo === 'ler_cpf') return [{ json: { ler: 'cpf', passo: 'ler_cpf', pedido: c.pedido } }];
if (r.acao === 'nada') return [];
const f = String(e.finais || ''), tapa = s => f ? String(s || '').split('*' + f + '*').join('*§§*') : String(s || '');
const cmd = r.comando || {}, estado = { ultimo: c.ultimo, candidatos: [], fila_ate: c.fila_ate || 0, orcamentos: c.orcamentos || [], total: c.total || null, valor_mantido: c.valor_mantido || '', perguntou: r.perguntou || 0, pediu_desconto: r.pediu_desconto || c.pediu_desconto || 0, avisou_espera: r.avisou_espera || c.avisou_espera || false };
return [{ json: { ler: '', pedido: c.pedido, acao: r.acao, motivo: r.motivo || '', resposta: tapa(r.resposta), etapa: e.etapa || 'repete_opcoes', etapa_depois: r.etapa_depois, estado: JSON.stringify(estado),
  // Na etapa do CPF o texto do cliente pode trazer numeros: nao fica guardado.
  texto_cliente: c.evento === 'mensagem' ? (c.etapa === 'neg_cpf' ? String(c.texto_cliente).replace(/\d/g, '#') : c.texto_cliente) : '(' + e.evento + ')',
  comando: JSON.stringify({ tipo: cmd.tipo || '', retirada: cmd.retirada || '' }) } }];
