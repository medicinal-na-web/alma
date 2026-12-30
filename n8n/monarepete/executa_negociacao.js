// So chega aqui depois de a linha estar guardada na tabela. Uma acao por linha. (no "O que fazer")
const l = $input.first().json, cmd = JSON.parse(l.fila || '{}'), c = $('Monta contexto').first().json.ctx;
if (cmd.tipo === 'pagamento_1') return [{ json: { fazer: 'pagamento_1', passo: 'pagamento_1', pedido: c.pedido } }];
if (cmd.tipo === 'aprovar_orcamento') {
  const m = String(cmd.retirada).match(/^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)$/); if (!m) return [];
  const est = JSON.parse(l.candidatos_depois), feitas = $('Fila do pedido').all().map(i => i.json).filter(x => x.modo === 'enviar' && x.status === 'FEITO' && est.orcamentos.includes(x.orcamento));
  if (feitas.length !== est.orcamentos.length) return [];
  return feitas.map(x => ({ json: { fazer: 'aprovar', pedido: c.pedido, requisicao: x.requisicao, serie: x.serie, capsulas: x.capsulas || '', potes: x.potes || '', cliente: x.cliente, orcamento: x.orcamento, preco: x.preco, telefone: c.telefone.replace(/^55/, ''), retirada: `${m[3]}/${m[2]}/${m[1]} ${m[4]}` } }));
}
// Depois da finalizacao: troca o status ou passa ao Giliarde. Com mensagem, so depois de ela sair (vai em "depois").
const depois = /^(status_encerrado|status_finalizado|transferir_giliarde|pedido_mona1)$/.test(cmd.tipo) ? { passo: cmd.tipo, pedido: c.pedido, dono: JSON.parse(l.candidatos_depois || '{}').dono || '' } : null;
if (depois && (!l.resposta || !c.de)) return [{ json: { fazer: 'depois', ...depois } }];
// Passar ao vendedor: com mensagem, primeiro avisa o cliente e so transfere se ela saiu ("Avisou?"). Sem mensagem, transfere direto.
const passar = /^(transferir|avisar)_vendedor$/.test(cmd.tipo) ? { passo: 'passar', pedido: c.pedido, dono: JSON.parse(l.candidatos_depois || '{}').dono || '', vendedor_id: cmd.vendedor_id || '', pago: ['neg_link', 'neg_entrada', 'neg_final', 'neg_despedida', 'neg_encerrado'].includes(l.etapa) } : null;
if (!l.resposta || !c.de) return passar ? [{ json: { fazer: 'passar', ...passar } }] : [];
let texto = l.resposta;
if (texto.includes('§§')) { const f = String((($('CPF e Pagamento 1').first(0, 0) || {}).json || {}).finais || ''); if (!/^\d{2}$/.test(f)) return []; texto = texto.split('§§').join(f); }
// No Encerrado o envio e recusado: volta antes para Em Atendimento ("Reabriu?").
return [{ json: { fazer: l.etapa === 'neg_encerrado' ? 'reabrir' : 'enviar', passo: 'reabrir', dono: JSON.parse(l.candidatos_depois || '{}').dono || '', pedido: c.pedido, passar, depois, envio_id: 'monarepete-neg-' + l.id, nrpedido: c.pedido, mobi_corpo: { para: c.telefone, de: c.de, texto } } }];
