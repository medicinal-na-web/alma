// Conversas simuladas, no cadastro de teste do Ricardo (pedido 10718046). Nada e enviado.
// O Firebird aceita ate 255 tabelas por consulta: rodar uma parte por vez (1 ou 2).
const PARTE = 1;
const P = '10718046', F = 'teste4544', a = 'repete_ativo', p = 'repete_pergunta', i = 'inicio';
const casos = [
 ['1_inicio', i, 'Oi, quero repetir minha fórmula'], ['2_numero', p, 'é a 224449-4'], ['3_sem_pote', p, 'não tenho mais o pote'], ['4_ativo', a, 'era a de rhodiola'],
 ['5_nao_lembra', a, 'não lembro'], ['6_confirma', 'repete_confirma', 'isso mesmo', [{ requisicao: 224449, serie: '4' }]], ['7_quer_mudar', 'repete_confirma', 'sim, mas quero 60 cápsulas', [{ requisicao: 224449, serie: '4' }]],
 ['8_preco', p, 'quanto fica?'], ['9_num_inexist', p, '999999-9'], ['10_controlado', 'repete_confirma', 'sim', [{ requisicao: 205627, serie: '0' }]],
 ['11_ini_ativo', i, 'Bom dia, gostaria de repetir minha fórmula de rhodiola em cápsulas'], ['12_ini_ultimo', i, 'quero repetir meu último pedido'], ['13_magnesio', a, 'magnésio'], ['14_mag_sache', a, 'era o sachê de magnésio'],
 ['15_mag_cap', a, 'magnésio em cápsulas'], ['16_so_creme', a, 'era um creme'], ['17_so_sache', a, 'era sachê'], ['18_vit_d', a, 'vitamina D'], ['19_whey', a, 'whey em sachê'],
 ['24_dois_potes', 'repete_confirma', 'sim, mas quero 2 potes', [{ requisicao: 224449, serie: '4' }]], ['25_sim_mudada', 'repete_confirma', 'sim', [{ requisicao: 224449, serie: '4', quantidade: 60, potes: 2 }]], ['26_un', 'repete_confirma', 'quero 60 cápsulas', [{ requisicao: 224449, serie: '0' }]], ['27_mais_forte', 'repete_confirma', 'sim, 60 cápsulas e mais forte', [{ requisicao: 224449, serie: '4' }]],
 ['20_qtd_igual', a, 'rhodiola 120 cápsulas'], ['21_qtd_outra', a, 'rhodiola 60 cápsulas'], ['22_ini_mudar', i, 'quero repetir a de rhodiola sem a naringenina'], ['23_nao_existe', a, 'era de abacaxizina'],
];
return casos.filter((_, n) => (n < 12) === (PARTE === 1)).map(([cenario, etapa, texto_cliente, candidatos]) => ({ json: { pedido: P, telefone: F, vendedor_ultimo_pedido: 'o Nathan', cenario, etapa, texto_cliente, candidatos } }));
