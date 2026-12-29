// TESTE do Ricardo (26/12): so o numero de teste dele, na linha 2303 (cliente 53). O pedido de teste fica so na consulta "Mensagens do teste".
// Junta as mensagens novas dele (25 s sem escrever) e manda ao motor com a etapa guardada na tabela "ALMA monarepete conversas".
// O static data nao ficou guardado entre execucoes neste n8n (26/12 10h45: a mesma pergunta saiu 5 vezes).
const LIGADO = true;
const INICIO = '2026-12-29T11:58:00Z'; // so mensagens depois disto
const rows = $('Mensagens do teste').all().map(i => i.json).filter(r => r && r.em);
if (!LIGADO || !rows.length) return [];
const ultima = $input.all().map(i => i.json).filter(l => l && l.id && l.conversa_id === 'ciclo-4544-d').sort((a, b) => b.id - a.id)[0];
let est = {}; if (ultima) est = JSON.parse(ultima.candidatos_depois); // ilegivel = erro e para, nunca recomeca sozinho
const novas = rows.filter(r => new Date(r.em) > new Date(est.ultimo || INICIO));
if (!novas.length || !novas.every(r => r.assentou === true)) return []; // nada novo, ou ainda escrevendo
let texto = novas.map(r => String(r.texto || '').trim()).filter(Boolean).join('\n');
// Todas as fotos das mensagens novas (ate 8; as que passarem disso contam como nao lidas). A leitura e no "Le a foto (Claude)".
const fotos = novas.flatMap(r => { let f = r.fotos || []; if (typeof f === 'string') f = JSON.parse(f); return f; }).filter(u => /^https:\/\//.test(u || ''));
if (!texto && !fotos.length) return [];
let etapa = (ultima && ultima.etapa_depois) || 'inicio';
if (/^neg_/.test(etapa)) return []; // conferencia, CPF, link e entrada: quem cuida e o ramo da negociacao
if (etapa === 'repete_opcoes' && /repet/i.test(texto)) etapa = 'inicio';
// Enquanto os orcamentos nao chegam, "obrigado" ou "ok" nao pedem resposta.
if (etapa === 'repete_opcoes' && !fotos.length && !texto.toLowerCase().replace(/\b(ok|obrigad[oa]|brigad[oa]|valeu|certo|perfeito|beleza|blz|combinado|muito|aguardo|t[aá] bom|sim)\b/g, '').replace(/[^a-z0-9]/g, '')) return [];
if (etapa === 'fim') { if (/repet/i.test(texto)) etapa = 'inicio'; else return []; }
// Mandou outra foto em vez de confirmar: procura de novo, sem esquecer a formula ja mostrada (pode ser outro lado do mesmo pote, ou um segundo produto).
const antes = etapa, refez = fotos.length > 0 && ['repete_confirma', 'repete_escolhe', 'repete_outra'].includes(etapa); if (refez) etapa = 'repete_pergunta';
const anteriores = refez && (antes === 'repete_outra' || (antes === 'repete_confirma' && !/\bn[aã]o\b/i.test(texto))) ? est.candidatos || [] : [];
// Mandou o numero junto com o pedido, ou corrigiu o numero: vale o ultimo.
if (['inicio', 'repete_pergunta', 'repete_ativo'].includes(etapa)) {
  const nums = texto.match(/(?<!\d)\d{5,7}\s*[-\/. ]\s*\d{1,2}(?!\d)/g) || [];
  if (nums.length) { nums.slice(0, -1).forEach(n => { texto = texto.replace(n, ' '); }); if (etapa === 'inicio') etapa = 'repete_pergunta'; }
}
return [{ json: { cenario: 't1', pedido: String(rows[0].pedido), telefone: '554484014544', de: String(novas[0].de).replace(/\D/g, ''), etapa, texto_cliente: texto.slice(0, 500), dono: est.dono || '', candidatos: refez ? [] : est.candidatos || [], anteriores, segunda: antes === 'repete_outra', fotos: fotos.slice(0, 8), fotos_total: fotos.length, ultimo: novas[novas.length - 1].em, vendedor_ultimo_pedido: 'a nossa equipe' } }];
