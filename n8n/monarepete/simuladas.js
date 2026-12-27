// Conversas simuladas, no cadastro de teste do Ricardo (pedido 10718046). Nada e enviado.
// O Firebird aceita ate 255 tabelas por consulta: rodar uma parte por vez (1, 2 ou 3).
const PARTE = 2;
const P = '10718046', F = 'teste4544', a = 'repete_ativo', p = 'repete_pergunta', i = 'inicio', c = 'repete_confirma';
const R4 = { requisicao: 224449, serie: '4' }, OPS = [{ quantidade: 60, potes: null, q: 60, p: 1, t: 180, nome: '60 doses de 3 cápsulas (180 cápsulas)' }, { quantidade: 90, potes: null, q: 90, p: 1, t: 270, nome: '90 doses de 3 cápsulas (270 cápsulas)' }];
const casos = [
 ['1_inicio', i, 'Oi, quero repetir minha fórmula'], ['2_numero', p, 'é a 224449-4'], ['3_sem_pote', p, 'não tenho mais o pote'], ['4_ativo', a, 'era a de rhodiola'],
 ['5_nao_lembra', a, 'não lembro'], ['6_confirma', c, 'isso mesmo', [R4]], ['7_quer_mudar', c, 'sim, mas quero 60 cápsulas', [R4]],
 ['8_preco', p, 'quanto fica?'], ['9_num_inexist', p, '999999-9'], ['10_controlado', c, 'sim', [{ requisicao: 205627, serie: '0' }]],
 ['11_ini_ativo', i, 'Bom dia, gostaria de repetir minha fórmula de rhodiola em cápsulas'], ['12_ini_ultimo', i, 'quero repetir meu último pedido'], ['13_magnesio', a, 'magnésio'], ['14_mag_sache', a, 'era o sachê de magnésio'],
 ['15_mag_cap', a, 'magnésio em cápsulas'], ['16_so_creme', a, 'era um creme'], ['17_so_sache', a, 'era sachê'], ['18_vit_d', a, 'vitamina D'], ['19_whey', a, 'whey em sachê'],
 ['24_dois_potes', c, 'sim, mas quero 2 potes', [R4]], ['25_sim_mudada', c, 'sim', [{ ...R4, quantidade: 60, potes: 2 }]], ['26_un', c, 'quero 60 cápsulas', [{ requisicao: 224449, serie: '0' }]], ['27_mais_forte', c, 'sim, 60 cápsulas e mais forte', [R4]],
 ['20_qtd_igual', a, 'rhodiola 120 cápsulas'], ['21_qtd_outra', a, 'rhodiola 60 cápsulas'], ['22_ini_mudar', i, 'quero repetir a de rhodiola sem a naringenina'], ['23_nao_existe', a, 'era de abacaxizina'],
 ['30_duas', c, 'quero ver de 60 e de 90 cápsulas', [R4]], ['31_duas_sim', c, 'sim', [{ ...R4, opcoes: OPS }]], ['32_ini_duas', i, 'quero repetir a de rhodiola com 60 e 90 cápsulas'], ['33_duas_potes', c, '1 ou 2 potes', [{ requisicao: 909040, serie: '0' }]],
 ['34_escolhe', 'repete_opcoes', 'quero a de 60', [{ ...R4, opcoes: OPS }]], ['35_escolhe_sim', 'repete_escolha', 'isso', [{ ...R4, opcoes: OPS, escolhida: [0] }]], ['36_nao_diz_qual', 'repete_opcoes', 'pode ser', [{ ...R4, opcoes: OPS }]], ['37_desconto', 'repete_opcoes', 'a de 90 tem desconto?', [{ ...R4, opcoes: OPS }]],
];
return casos.filter((_, n) => (n < 12 ? 1 : n < 27 ? 2 : 3) === PARTE).map(([cenario, etapa, texto_cliente, candidatos]) => ({ json: { pedido: P, telefone: F, vendedor_ultimo_pedido: 'o Nathan', cenario, etapa, texto_cliente, candidatos } }));
