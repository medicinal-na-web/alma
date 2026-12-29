// So chega aqui depois de a etapa estar guardada na tabela. Se a gravacao falhar, nada e enviado. Se alguem da equipe assumiu, tambem nao.
if (($input.first().json || {}).acao === 'parar') return [];
return [{ json: $('Prepara envio').first().json }];
