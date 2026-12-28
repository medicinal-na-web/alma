const fs=require('fs'),assert=require('assert');
const run=(f,inp,nos)=>new Function('$input','$',fs.readFileSync(__dirname+'/'+f,'utf8'))({all:()=>inp.map(json=>({json})),first:()=>({json:inp[0]})},n=>{if(!(n in nos))throw Error(n);return{all:()=>nos[n].map(json=>({json})),first:()=>({json:nos[n][0]})}});
const m=(em,texto,assentou=true)=>({pedido:'10718046',de:'554484012303',em:'2026-12-30 '+em+'-03',texto,assentou});
const M=[m('10:44:29','Quero repetir minha fórmula'),m('10:47:28','2244449-4'),m('10:47:47','224449-4'),m('10:47:53','Essa última'),m('10:48:41','224449-4')];
const J=(ms,est=[{}])=>run('junta.js',est,{'Mensagens do teste':ms});
let id=0; const passo=(j,r)=>{const p=run('prepara.js',[{cenario:'t1',liberado:true,resposta:'x',...r}],{'Junta mensagens novas':[j]})[0].json;return{id:++id,conversa_id:'ciclo-4544-c',etapa_depois:p._etapa,candidatos_depois:p._estado}};
let a=J(M.slice(0,1))[0].json; assert.equal(a.etapa,'inicio');
let e1=passo(a,{etapa_depois:'repete_pergunta'}); assert.deepEqual(J(M.slice(0,1),[e1]),[]); // nao repete
a=J(M)[0].json; assert.equal(a.etapa,'repete_pergunta'); assert.equal(a.texto_cliente.match(/\d{5,7}-\d/g).join(),'224449-4');
let e2=passo(a,{etapa_depois:'repete_confirma',candidatos:[{requisicao:224449,serie:'4'}]}); assert.deepEqual(J(M,[e1,e2]),[]);
let s=[...M,m('10:55:00','sim')]; a=J(s,[e2,e1])[0].json; assert.equal(a.etapa,'repete_confirma'); assert.equal(a.texto_cliente,'sim'); assert.equal(a.candidatos[0].requisicao,224449);
let e3=passo(a,{etapa_depois:'transferir_usuario_robo_em_atendimento',fila:[]}); assert.equal(e3.etapa_depois,'fim'); assert.deepEqual(J(s,[e1,e2,e3]),[]);
assert.deepEqual(J([...s,m('10:56:00','obrigado')],[e3]),[]); assert.deepEqual(J([m('10:50:00','oi',false)]),[]);
assert.throws(()=>J(s,[{...e2,candidatos_depois:'x'}]));
let o1=passo(a,{etapa_depois:'repete_opcoes',candidatos:[{requisicao:224449,serie:'4',opcoes:[{q:60},{q:90}]}],fila:[{requisicao:'1',serie:'0',editaveis:{}}]}); assert.equal(o1.etapa_depois,'repete_opcoes');
assert.deepEqual(J([...s,m('10:56:00','Obrigado!')],[o1]),[]); a=J([...s,m('10:56:00','a de 60')],[o1])[0].json; assert.equal(a.etapa,'repete_opcoes'); assert.equal(a.candidatos[0].opcoes.length,2); assert.equal(J([...s,m('10:56:00','quero repetir outra')],[o1])[0].json.etapa,'inicio');
console.log('ok');
// Espera o pedido chegar a copia do banco (28/12)
{ const agora=new Date().toISOString(), velho=new Date(Date.now()-91*60000).toISOString();
  const w=(N,o)=>run('espera_pedido.js',[N===null?{}:{N}],{'Junta mensagens novas':[{etapa:'repete_pergunta',texto_cliente:'909040-0',fotos:[],ultimo:agora,...o}]}).length;
  assert.equal(w(1),1); assert.equal(w(0),0); assert.equal(w(null),0); assert.equal(w(0,{ultimo:velho}),1);  assert.equal(w(0,{ultimo:new Date(Date.now()-25*60000).toISOString()}),0);
  assert.equal(w(0,{etapa:'inicio',texto_cliente:'Bom dia! Quero repetir uma fórmula'}),1); assert.equal(w(0,{etapa:'inicio',texto_cliente:'quero repetir a de rhodiola'}),0); assert.equal(w(0,{etapa:'inicio',texto_cliente:'quero repetir',fotos:['x']}),0);
  console.log('espera ok'); }
