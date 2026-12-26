const fs=require('fs');const run=(f,inp,refs={})=>new Function('$input','$',fs.readFileSync(f,'utf8'))({all:()=>inp.map(json=>({json}))},n=>({all:()=>refs[n].map(json=>({json})),first:()=>({json:refs[n][0]})})).map(x=>x.json);
const assert=require('assert');
const L=(id,o={})=>({id,pedido:'10718046',requisicao:String(100+id),serie:'0',modo:'ensaio',status:'NOVO',capsulas:null,...o});
const A=(id,o={})=>({ID:id,CLIENTE:53,CLIENTE_PEDIDO:53,TELEFONE:'004499999999',CONTROLADOS:0,SEM_CADASTRO:0,QSP:'S',UNIVOL:'CAP',VOLUME:120,QTCONT:3,QTFOR:1,...o});
let q=run('montar.js',[L(1),L(2,{requisicao:"1 OR 1=1"}),L(3,{serie:"0'"})])[0].sql; assert(!q.includes('OR 1=1')&&!q.includes("0''")&&!q.includes('UNION')); 
const d=(ls,as)=>run('decidir.js',as.length?as:[{}],{'Linhas novas':ls}).map(x=>x.status+':'+x.motivo);
assert.deepEqual(d([L(1),L(2)],[A(1),A(2,{QSP:'N'})]),['PRONTO:','PRONTO:']);
for(const [o,l,re] of [[{CONTROLADOS:1},{},/controlado/],[{SEM_CADASTRO:1},{},/sem cadastro/],[{CLIENTE:9,CLIENTE_PEDIDO:9},{},/liberada/],[{CLIENTE_PEDIDO:null},{},/cliente do pedido/],[{QSP:'?'},{},/Q.S.P/],[{TELEFONE:''},{},/telefone/],[{},{modo:'x'},/Modo/],[{},{capsulas:'6x'},/capsulas/],[{},{potes:'0'},/potes/],[{UNIVOL:'G  '},{capsulas:'60'},/gramas/],[{UNIVOL:'UN ',VOLUME:2,QTCONT:90},{capsulas:'60'},/gramas/],[{VOLUME:null},{potes:'2'},/original/]]){const r=d([L(1,l),L(2)],[A(1,o),A(2)]);assert(re.test(r[0])&&/^VENDEDOR:Outra/.test(r[1])||/modos dif/.test(r[1]),r.join())}
assert(/^VENDEDOR:Nao achei/.test(d([L(1)],[])[0])); assert(/duas vezes/.test(d([L(1),L(2,{requisicao:'101'})],[A(1),A(2)])[0])); assert(/modos/.test(d([L(1),L(2,{modo:'enviar'})],[A(1),A(2)])[0]));
const at=(body,ls)=>run('atender.js',ls.length?ls:[{}],{'Robo chama':[{body}]}); const P=(id,o)=>L(id,{status:'PRONTO',telefone:'44999999999',cliente:'53',qsp:'S',...o});
let r=at({acao:'pegar'},[P(5,{pedido:'20000000'}),P(1),P(2)]); assert(r.length==2&&r[0].status=='PEGO'&&r[0].resposta.formulas.length==2&&r[0].resposta.telefone=='44999999999');
assert(!at({acao:'pegar'},[])[0].resposta.tem); assert(/nao terminou/.test(at({acao:'pegar'},[P(1),P(9,{status:'PEGO'})])[0].resposta.motivo)); assert(!at({acao:'pegar'},[P(1),L(2)])[0].resposta.tem);
r=at({acao:'resultado',pedido:'10718046',resultado:'FEITO',orcamentos:[{requisicao:'101',serie:'0',orcamento:'246'}]},[P(1,{status:'PEGO'}),P(2)]); assert(r.length==1&&r[0].status=='FEITO'&&r[0].orcamento=='246'&&r[0].telefone==='');
assert(at({acao:'resultado',pedido:'1',resultado:'FEITO'},[P(1,{status:'PEGO'})])[0].resposta.ok===false); assert(at({},[P(1)])[0].atualizar===false); assert(at({acao:'resultado',pedido:'10718046',resultado:'x'},[P(1,{status:'PEGO'})])[0].atualizar===false);
console.log('ok');
const en=(b,ls=[])=>run('entrar.js',ls.length?ls:[{}],{'Quem chama':[b]}); const B={pedido:'10718046',modo:'ensaio',formulas:[{requisicao:'909040',serie:'0'},{requisicao:224449,serie:0}]};
r=en(B); assert(r.length==2&&r.every(x=>x.ok&&x.status=='NOVO'&&x.modo=='ensaio')); assert(en(B,[L(1,{status:'FEITO'})]).length==2);
for(const [b,ls] of [[{...B,modo:'enviar'}],[{...B,modo:'gravar'}],[{...B,pedido:'1 OR 1=1'}],[{...B,formulas:[]}],[{...B,formulas:'x'}],[{...B,formulas:[{requisicao:"1'",serie:'0'}]}],[{...B,formulas:[{requisicao:'1',serie:'0'},{requisicao:'01',serie:'0'}]}],[{...B,formulas:[{requisicao:'1',serie:'0',capsulas:'60'}]}],...[{dose:'5'},{quantidade:'0'},{quantidade:'1000'},{potes:'x'},{quantidade:60,dose:1},null,'60'].map(e=>[{...B,formulas:[{requisicao:'1',serie:'0',editaveis:e}]}]),[{...B,cliente:'53'}],[B,[L(1)]],[B,[P(1)]],[B,[L(1,{status:'PEGO'})]],[{}]]){const x=en(b,ls);assert(x.length==1&&x[0].ok===false&&x[0].motivo,JSON.stringify(b))}
r=en({...B,formulas:[{requisicao:'1',serie:'0',editaveis:{quantidade:60,potes:''}},{requisicao:'2',serie:'0',editaveis:{potes:2}}]}); assert.deepEqual(r.map(x=>[x.capsulas,x.potes]),[['60',''],['','2']]);
console.log('entrada ok');
const dj=(ls,as)=>run('decidir.js',as,{'Linhas novas':ls}); r=dj([L(1,{capsulas:'60',potes:'2'})],[A(1)]); assert(r[0].status=='PRONTO'&&r[0].original=='CAP/120/3/1');
r=dj([L(1,{capsulas:'60'}),L(2,{potes:'2'})],[A(1,{UNIVOL:'UN ',VOLUME:1,QTCONT:90}),A(2,{UNIVOL:'G  ',VOLUME:30,QTCONT:30})]); assert(r.every(x=>x.status=='PRONTO'));
r=at({acao:'pegar'},[P(1,{capsulas:'60',potes:'2',original:'CAP/120/3/1'})]); assert(r[0].resposta.formulas[0].potes=='2'&&r[0].resposta.formulas[0].original=='CAP/120/3/1');
const agora=new Date().toISOString(), velha=new Date(Date.now()-31*60000).toISOString(), SP={CLIENTE_PEDIDO:null,TELEFONE:null};
assert(d([L(1,{createdAt:agora}),L(2,{createdAt:agora})],[A(1,SP),A(2,SP)]).every(x=>/^NOVO:Esperando/.test(x)));
assert(/^VENDEDOR:.*cliente do pedido/.test(d([L(1,{createdAt:velha})],[A(1,SP)])[0]));
assert(d([L(1,{createdAt:agora}),L(2,{createdAt:agora})],[A(1,SP)]).every(x=>/^VENDEDOR:/.test(x)));
assert(d([L(1,{createdAt:agora}),L(2,{pedido:'20000000',createdAt:agora})],[A(1,SP),A(2)]).join().match(/^NOVO.*PRONTO/));
console.log('espera ok');
