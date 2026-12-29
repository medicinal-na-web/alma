// Entrada: { passo: 'conferir' | 'passar', pedido, dono, vendedor_id, pago }. So o pedido de teste do Ricardo.
const PEDIDOS = [];
const PODE_PASSAR = false; // so vira true com o ok do Ricardo
const j = $input.first().json || {}, pedido = String(j.pedido || '').replace(/[^0-9]/g, ''), passo = String(j.passo || '');
const recusa = ['conferir', 'passar'].indexOf(passo) < 0 ? 'passo_desconhecido' : PEDIDOS.indexOf(pedido) < 0 ? 'so_pedido_de_teste' : '';
return [{ json: { passo, pedido, recusa, pode_passar: PODE_PASSAR, dono: String(j.dono || ''), vendedor_id: String(j.vendedor_id || ''), pago: j.pago === true, robos: ['ricardo', 'jose ricardo'] } }]; // robos: no teste o robo usa o login do Ricardo
