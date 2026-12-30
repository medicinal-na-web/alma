// "Reabriu?": no Encerrado o envio recusa. Volta para Em Atendimento e so entao fala.
return ($input.first().json || {}).ok === true ? [{ json: { ...$('O que fazer').first().json, fazer: 'enviar' } }] : [];
