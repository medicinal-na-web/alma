// "Saiu?": o status e a passagem so mudam depois de a mensagem sair (200). O 😊 e enfeite: se nao sair, encerra do mesmo jeito.
const r = $input.first().json || {}, d = ($('O que fazer').first().json || {}).depois;
return d && (r.statusCode === 200 || d.passo === 'status_encerrado') ? [{ json: d }] : [];
