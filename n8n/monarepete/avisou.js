// So transfere depois que a mensagem com o nome do vendedor saiu (200). Nunca transferir sem avisar o cliente.
if (($input.first().json || {}).statusCode !== 200) return [];
let p = null; for (let k = 4; k >= 0 && !p; k--) { try { p = ($('O que fazer').all(0, k)[0] || { json: {} }).json.passar || null; } catch (e) {} }
return p ? [{ json: p }] : [];
