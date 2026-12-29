// Antes de responder na repeticao: se alguem da equipe assumiu, para e anota (sem mensagem ao cliente). Se o Formula Certa nao respondeu, tenta no proximo minuto.
const j = $('Espera o pedido chegar').first().json, q = $input.first().json || {};
if (q.ok !== true) return [];
if (q.humano) return [{ json: { parou: true, nrpedido: j.pedido, _acao: 'parar', _motivo: q.motivo, _antes: j.etapa, _etapa: 'fim', _texto: j.texto_cliente, _estado: JSON.stringify({ ultimo: j.ultimo, candidatos: [], dono: j.dono || '' }), mobi_corpo: { texto: '' } } }];
return [{ json: { ...j, parou: false, dono: j.dono || q.dono || '', vendedor_ultimo_pedido: q.vendedor_mostra || 'a nossa equipe', vendedor_id: q.vendedor_id || '', vendedor_regra: q.vendedor_regra || '' } }];
