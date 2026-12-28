// O atendimento novo leva de 5 a 20 minutos (em 28/12 a noite passou de 20) para chegar a copia do banco. Antes disso nao da para saber de quem e a formula:
// em 28/12 a formula do proprio cliente foi tratada como de outro. Entao espera (o fluxo volta em 1 minuto, com a mesma mensagem).
// Passa direto quem so pediu para repetir, sem dizer qual (a pergunta nao usa o banco), e quem ja espera ha 90 minutos (vai ao vendedor).
const j = $('Junta mensagens novas').first().json, chegou = Number(($input.first().json || {}).N) > 0;
const resto = String(j.texto_cliente || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\b(oi|ola|bom|boa|dia|tarde|noite|tudo|bem|por|favor|eu|quero|queria|gostaria|preciso|de|repetir|repeticao|uma?|a|o|as|os|minhas?|meus?|formulas?|orcamentos?|pedidos?|receitas?|medicament[oa]s?)\b/g, '').replace(/[^a-z0-9]/g, '');
const soPediu = j.etapa === 'inicio' && !(j.fotos || []).length && !resto;
const cansou = Date.now() - new Date(j.ultimo).getTime() > 90 * 60000;
return chegou || soPediu || cansou ? [{ json: j }] : [];
