// Monta o mesmo corpo que o a8cS manda ao Sandbox (Conversas novas): ultima mensagem do cliente (bruto do Moby) + texto do pedido novo.
const ent = $('Entrada').first().json || {};
const c = $json || {};
let bruto = c.bruto; if (typeof bruto === 'string') { try { bruto = JSON.parse(bruto); } catch (e) { bruto = null; } }
if (!bruto || typeof bruto !== 'object') return [{ json: { erro: 'sem_mensagem_do_cliente_na_linha', rodizio: c.rodizio || {} } }];
const ev = Object.assign({}, bruto); delete ev.Anexos;
let anexos = ent.anexos; if (typeof anexos === 'string') { try { anexos = JSON.parse(anexos); } catch (e) { anexos = []; } }
Object.assign(ev, { Texto: String(ent.texto || ''), Anexos: Array.isArray(anexos) ? anexos : [], Sombra: true, AvaliaTudo: true, Desligar: 'troca_rota', MemoriaChave: 'repete_' + String(ent.nrpedido || '') + '_' + Date.now(), Time: Math.floor(Date.now() / 1000), AposRepeticao: true });
return [{ json: { evento: ev, rodizio: c.rodizio || {} } }];
