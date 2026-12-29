// TESTE: so a conversa t1 (numero de teste do Ricardo). Monta 1 mensagem para o HmnD e a linha que guarda a etapa.
let ent = null; try { ent = $('Junta mensagens novas').first().json; } catch (e) { return []; }
const r = $input.all().map(i => i.json).filter(j => j.cenario === 't1' && j.liberado && j.resposta)[0];
if (!ent || !r || ent.telefone !== '554484014544') return [];
let liv = {}; try { liv = $('Segue se ninguem assumiu').first().json; } catch (e) {}
const fim = /^transferir_/.test(String(r.etapa_depois || ''));
const etapa = fim ? 'fim' : (r.etapa_depois || 'inicio');
const candidatos = fim ? [] : (r.candidatos && r.candidatos.length ? r.candidatos.map(c => ({ requisicao: c.requisicao, serie: c.serie, quantidade: c.quantidade || null, potes: c.potes || null, unidade: c.unidade || null, opcoes: c.opcoes || null, escolhida: c.escolhida || null, perguntou: c.perguntou || false, duvida: c.duvida || false })) : ent.candidatos);
return [{ json: { envio_id: 'monarepete-' + Date.now(), nrpedido: ent.pedido, mobi_corpo: { para: ent.telefone, de: ent.de, texto: r.resposta }, _acao: r.acao, _motivo: r.motivo, _antes: ent.etapa, _etapa: etapa, _texto: ent.texto_cliente, _estado: JSON.stringify({ ultimo: ent.ultimo, candidatos, dono: liv.dono || ent.dono || '' }), _passar: r.etapa_depois === 'transferir_vendedor_ultimo_pedido' ? { passo: 'passar', pedido: ent.pedido, dono: liv.dono || '', vendedor_id: liv.vendedor_id || '', pago: false } : null, _escolha: r.escolha || null, _fila: (r.fila || []).map(f => ({ requisicao: f.requisicao, serie: f.serie, editaveis: f.editaveis })) } }];
