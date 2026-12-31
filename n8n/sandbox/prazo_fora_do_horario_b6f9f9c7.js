// Prazo do orcamento fora do horario (Ricardo, 26/11/2026).
// 17:00-17:29: provavel que seja enviado no proximo dia.
// 17:30-17:59: quase certeza de que sera enviado nas primeiras horas do proximo dia.
// 18:00 em diante: sera encaminhado nas primeiras horas do proximo dia.
// A faixa e calculada pela hora em que a mensagem do cliente chegou (America/Sao_Paulo). Antes das 17h nada muda.
const entrada = $input.first();
const j = Object.assign({}, entrada.json);
try {
  let body = {};
  try { body = ($('Webhook POST').first().json || {}).body || {}; } catch (e) { body = {}; }
  const d = new Date((Number(body.Time) || Date.now() / 1000) * 1000);
  const s = d.toLocaleString('en-GB', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  const m = s.match(/([A-Za-z]{3}).*?(\d{2}):(\d{2})/);
  if (m) {
    const dia = m[1];
    const hh = parseInt(m[2], 10) % 24;
    const mm = parseInt(m[3], 10);
    const minutos = hh * 60 + mm;
    const diaUtilSeguinte = ['Mon', 'Tue', 'Wed', 'Thu'].indexOf(dia) > -1;
    let quando = diaUtilSeguinte ? 'amanhã, nas primeiras horas do dia' : 'no próximo dia de atendimento, nas primeiras horas do dia';
    // 31/12/2026 (Ricardo 8h53-8h54): loja fecha as 17h e so reabre seg 04/01. As faixas andam 2 h (15h = 17h de um dia comum).
    const ymdP = d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    let minAj = minutos;
    if (ymdP === '2026-12-31') { minAj = minutos + 120; quando = 'na segunda-feira, 04/01, nas primeiras horas do dia'; }
    let faixa = '';
    let conteudo = '';
    if (minAj >= 1080) { faixa = '18h_em_diante'; conteudo = 'O orçamento será encaminhado ' + quando + '. Não diga que pode sair hoje.'; }
    else if (minAj >= 1050) { faixa = '17h30_18h'; conteudo = 'O orçamento já está sendo solicitado e é quase certo que será enviado ' + quando + '.'; }
    else if (minAj >= 1020) { faixa = '17h_17h30'; conteudo = 'O orçamento já está sendo solicitado. Pode ser que seja enviado ainda hoje, mas é provável que chegue ' + quando + '.'; }
    if (faixa) {
      j.mensagem = String(j.mensagem || '')
        + '\n\n[PRAZO FORA DO HORARIO] A mensagem do cliente chegou às ' + m[2] + ':' + m[3] + '. Se nesta resposta você disser que o orçamento (ou o orçamento atualizado) vem, informe o prazo com este conteúdo, com as suas palavras: "' + conteudo + '" Esta regra vale no lugar de "o mais rápido possível" e é a única exceção à proibição de prometer horário. Se a resposta não fala de orçamento, ignore esta linha.';
    }
    j.prazo_faixa = faixa;
  }
} catch (e) {
  j.prazo_faixa = '';
}
return [{ json: j, pairedItem: { item: 0 } }];