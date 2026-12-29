// Pergunta uma vez por mensagem nova. Se ela ja tem mais de 5 minutos (Formula Certa fora do ar), so tenta de 5 em 5.
const j = $input.first().json, idade = (Date.now() - new Date(j.ultimo).getTime()) / 60000;
return idade > 5 && new Date().getMinutes() % 5 ? [] : [{ json: { passo: 'conferir', pedido: j.pedido, dono: j.dono || '', pago: false } }];
