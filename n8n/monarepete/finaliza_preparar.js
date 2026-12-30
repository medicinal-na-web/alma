// Entrada: { passo, pedido, dono }. So o pedido de teste do Ricardo (ok dele de 30/12 11h08, so no 10719110).
const PEDIDOS = ['10719110'];
const PODE_MUDAR = false; // so vira true com o ok do Ricardo
const j = $input.first().json || {}, pedido = String(j.pedido || '').replace(/[^0-9]/g, ''), passo = String(j.passo || '');
const recusa = ['conferir', 'reabrir', 'status_encerrado', 'status_finalizado', 'transferir_giliarde'].indexOf(passo) < 0 ? 'passo_desconhecido' : PEDIDOS.indexOf(pedido) < 0 ? 'so_pedido_de_teste' : '';
return [{ json: { passo, pedido, recusa, pode_mudar: PODE_MUDAR, dono: String(j.dono || '') } }];
