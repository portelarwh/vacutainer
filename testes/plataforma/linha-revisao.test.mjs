import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import helpers from '../../scripts/html.cjs';

const app=helpers.load(),op=app.text('celular/meu-turno'),man=app.text('celular/manutencao'),linha=app.text('celular/linha');
const equip=app.text('motor/equip'),prod=app.text('motor/oee');
const trecho=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a+' até '+b);return s.slice(i,j)+'\n'};
const rodar=(codigo,ctx={})=>vm.runInNewContext(codigo,ctx);
function memoria(){
 const dados=new Map();
 return {getItem:k=>dados.get(k)??null,setItem:(k,v)=>dados.set(k,v)};
}

test('Madrugada, sábado, grade e OEE anterior à mudança de cadastro',()=>{
 const CFG={turnos:[{c:'T1',i:'06:00',f:'14:30'},{c:'T2',i:'14:30',f:'23:00'},{c:'T3',i:'23:00',f:'30:00'}],cats:[{c:'C',meta:1,pph:1000}]};
 const f=rodar(trecho(op,'const pad=n','const VERSAO=')+trecho(op,'const cat=c=>','function aplicaVig')+trecho(op,'const turnoDe=c','/* ===')+trecho(op,'const fotoCat=c','const corAder=')+'({turnoAgora,intervalos,novoTurno,diaDe,tempoTurno})',{CFG,LS:{get:()=>''}});
 const t=f.novoTurno('T2','2026-12-11');
 t.ant={T1:{boa:4.25,t:CFG.turnos[0],cat:'C',snap:CFG.cats[0]}};
 t.slots.forEach(s=>s.real=s.min/60);
 assert.equal(f.diaDe(t).oee,.75);
 const portal=app.text('motor/portal');
 const D={turnos:[{codigo:'T1',vigencias:[{dias:[1,2,3,4,5],inicio:'06:00',fim:'14:30'},{dias:[6],inicio:'06:00',fim:'13:30'}]},{codigo:'T3',vigencias:[{dias:[5],inicio:'23:00',fim:'30:00'}]}]};
 CFG.jornadas=rodar(trecho(portal,'const junta=D.parametros?.producao','const cats=')+'jornadas',{D,d:'2026-12-12',at:()=>true});
 assert.equal(f.turnoAgora(new Date('2026-12-12T02:00')).data,'2026-12-11');
 assert.equal(f.turnoAgora(new Date('2026-12-12T02:00')).t,'T3');
 assert.equal(f.novoTurno('T1','2026-12-12').tSnap.f,'13:30');
 CFG.turnos.shift();assert.equal(f.diaDe(t).oee,.75);
 assert.equal(f.intervalos({i:'06:00',f:'14:40',junta:30}).length,9);
 assert.equal(f.intervalos({grade:[['06:00','08:30']]})[0].min,150);
 assert.equal(f.tempoTurno({i:'06:00',f:'14:00',p:[{i:'10:00',f:'10:30'},{i:'10:15',f:'10:45'}]}),435);
});

test('Pausa que não desconta preserva o impacto cadastrado',()=>{
 const day={events:[]},code={id:1,affectsA:true,deductsPlanned:true};
 rodar(trecho(prod,'function impactOf(', 'const bucketOf')+trecho(prod,'for (const b of (v.breaks || []))','// abono padrão'),{v:{breaks:[{deducts:false,minutes:30}]},day,db:{},byId:()=>code,ps:{id:1},Model:{meta:()=>({})},U:{uid:()=>1},by:'teste'});
 assert.equal(day.events[0].impact.deducts,false);assert.equal(day.events[0].impact.a,true);
});

/* a ordem das versões é a da caixa de entrada, a de verdade */
const ordemCel=rodar('({'+trecho(app.text('comum/interface'),'  tempo: v => Math.max(','  /* x (com a hora hx)')+trecho(app.text('comum/interface'),'  num: v => ','  /* quantos tubos vale')+'item:()=>null})');

test('Uma OS criada pendente recebe o fim, peças e ação uma única vez',()=>{
 const data={os:[],eventos:[]};
 const apply=rodar(trecho(equip,'function applyOp(D,op)','/* ---------- Store:')+'applyOp',{clone:structuredClone,vacCelCaixa:ordemCel});
 const Store={data,commit:op=>apply(data,{...op,id:Math.random()})};
 const eq=rodar(trecho(equip,'const EqImp={','/* 3.2.66 · ROT-01')+'};EqImp',{Store,eqs:()=>[{codigo:'E'}],vacCelCaixa:{...ordemCel,exigeValidacao:()=>false},vacMarcas:rodar(app.text('comum/marcas')+'\n;vacMarcas'),novoId:()=>1,celTipoOS:()=>'',celPrio:()=>'',brh:String,user:()=>'',vacPessoa:{eu:()=>({id:1})},CEL_TIPO:{},CEL_COND:{}});
 const a={a:'manutencao',id:'Z',tec:'Ana',eq:'E',ini:'2026-12-12T11:00',sit:'pendente',motivoPend:'peca',tipo:'corretiva',mf:'R',cond:'linha'};
 eq.gravar(a);
 const b={...a,sit:'concluida',acao:'Feito',pecas:['P']};
 assert.throws(()=>eq.gravar(b),/fim/);
 b.fim='2026-12-12T12:00';eq.gravar(b);eq.gravar(b);
 assert.equal(data.os.length,1);
 const o=data.os[0];assert.equal(o.status,'concluída');assert.equal(o.origem.dados.duracaoMin,60);assert.equal(o.origem.dados.pecas[0],'P');assert.equal(o.apontamentos.length,1);
 data.os.length=0;
 eq.gravar({...b,editadoEm:'2026-12-12T12:00Z'});
 const corrigida={...b,editadoEm:'2026-12-12T13:00Z',fim:'2026-12-12T12:30',acao:'Ajuste',pecas:['B']};
 eq.gravar(corrigida);eq.gravar(corrigida);
 assert.equal(data.os[0].origem.dados.duracaoMin,90);assert.equal(data.os[0].origem.dados.pecas[0],'B');
 assert.match(data.os[0].apontamentos[0].txt,/Ajuste/);assert.equal(data.os[0].apontamentos.length,1);
 assert.throws(()=>eq.gravar({...corrigida,acao:'Outra'}),/divergente/);
 data.os[0].atualizadaEm='2026-12-12T14:00Z';
 assert.throws(()=>eq.gravar({...corrigida,acao:'Outra',editadoEm:'2026-12-12T15:00Z'}),/alterada/);
 // A visita pode terminar e a ordem continuar pendente de peça.
 data.os.length=0;
 eq.gravar({...a,fim:'2026-12-12T11:15',acao:'Aguardando material'});
 eq.gravar(b);eq.gravar(b);
 assert.equal(data.os.length,1);assert.equal(data.os[0].status,'concluída');
 assert.equal(data.os[0].origem.dados.duracaoMin,60);assert.equal(data.os[0].apontamentos.length,1);
});

test('Reenvio atualiza somente a origem, distingue máquinas e recusa horas sem destino',()=>{
 const ps={id:1,snap:{code:'T1'},initialCatalogId:1,intervals:[{id:1,start:360,end:420}]};
 const day={lineId:'A',date:'2026-12-12',id:1,shifts:[ps],events:[{id:'local',minutes:2,intervalId:1}]};
 const d={productionDays:[day],shifts:[{code:'T1'}],catalogs:[{code:'C',id:1}],downtimeCodes:[{code:'R',id:1,allowsManualDuration:true}],machines:[{id:1,code:'M1'},{id:2,code:'M2'}]};
 const ctx={confirm:()=>false,fq:String,App:{sel:{lineId:'A'}},db:()=>d,Store:{S:{},mutate:fn=>fn(d,()=>{})},Model:{meta:()=>({})},by:()=>'',dayById:()=>day,assertEditable(){},assertHoras(){},touch(){},startEditing(){},conferirProducao(){},conferirScrapTurno(){},Engine:{byId:(a,id)=>a.find(x=>x.id===id)},U:{toMin:x=>Number(x.slice(0,2))*60,fmt:String,between:()=>true,sum:(a,f)=>a.reduce((n,v)=>n+f(v),0)},uid:()=>day.events.length+1,vacPessoa:{achar:()=>({nome:'Homônimo'})}};
 ctx.vacCelCaixa=rodar(trecho(app.text('comum/interface'),'const vacCelCaixa =','/* 1.8.48 · CAD-CONS')+'vacCelCaixa',{localStorage:memoria()});
 ctx.toMin=ctx.U.toMin;ctx.vacPessoa={achar:id=>id==='02'?{codigo:'02',nome:'Cadastrado'}:null};
 const imp=rodar(trecho(prod,'function impactSnap(code)','function saveEvent(')+trecho(prod,'function importarTurno(','function setGoods(')+'const Actions={importarTurno};'+trecho(prod,'const CelImp = {','/* 3.2.40 · IMP-CEL')+'};CelImp',ctx);
 const pacote={a:'meu-turno',id:'X',d:day.date,u:'un',t:'T1',c:'C',opId:'02',op:'Homônimo',s:[['06:00','07:00',12]],st:3,n:'original'};
 const evento=(min,maq='M1')=>['06:00',min,'R','R',maq];
 const aplicar=(p,extra={})=>{const r=imp.aplicar({...pacote,p,...extra});assert.equal(r.erros.length,0,r.erros.join())};
 ps.scrap=17;ps.responsibleId='local';
 const recusa=imp.aplicar({...pacote,p:[],s:[['06:00','07:00',null]]},false);
 assert.match(recusa.erros.join(),/scrap.*responsável/);assert.equal(ps.scrap,17);assert.equal(ps.responsibleId,'local');
 delete ps.scrap;delete ps.responsibleId;
 aplicar([evento(10)]);aplicar([evento(15),evento(15,'M2')]);
 assert.equal(day.events.filter(e=>!e.deleted&&e.turnoCel).reduce((a,e)=>a+e.minutes,0),30);
 assert.equal(ps.responsibleId,'02');
 aplicar([],{s:[['06:00','07:00',null]],st:null,n:'ajuste'});
 assert.equal(day.events.filter(e=>!e.deleted).length,1);assert.equal(ps.intervals[0].good,null);assert.equal(ps.scrap,null);assert.match(ps.note,/ajuste/);
 assert.match(imp.aplicar({...pacote,p:[],s:[['07:00','08:00',8]]}).erros.join(),/Grade/);
 // máquina fora do cadastro: bloqueia até escolher na prévia; "Gravar sem máquina" grava sem equipamento e guarda o nome na observação
 const P2={...pacote,opId:'99',s:[['06:00','07:00',null]],st:null,p:[['06:00',5,'R','R','M9','Máquina nova']]};
 assert.match(imp.aplicar(P2).erros.join(),/não está no cadastro/);
 assert.ok(imp.plano(P2).av.some(a=>/M[áa]quina nova|ID 99/.test(a)));
 imp.escolhas.X={[imp.plano(P2).paradas[0].chave]:'__sem'};
 assert.equal(imp.aplicar(P2).erros.length,0);
 const ev=day.events.find(e=>!e.deleted&&e.turnoCel==='X');
 assert.equal(ev.equipmentId,null);assert.match(ev.note,/Máquina nova/);
 imp.escolhas.X={[imp.plano(P2).paradas[0].chave]:2};
 assert.equal(imp.aplicar(P2).erros.length,0);
 assert.equal(day.events.find(e=>!e.deleted&&e.turnoCel==='X').equipmentId,2);
 // ID do operador fora do cadastro não é gravado
 assert.equal(ps.responsibleId,null);
 const mudou={...P2,p:[['06:00',5,'R','R','M8','Outra','','B']]};
 assert.equal(imp.plano(mudou).paradas[0].faltaMaq,true);
 const rev={...pacote,p:[],editadoEm:'2026-12-13T15:00Z'};
 assert.equal(imp.aplicar(rev).erros.length,0);
 assert.match(imp.aplicar({...rev,st:44}).erros.join(),/Revisão igual/);
 assert.match(imp.aplicar({...rev,editadoEm:'2026-12-13T16:00Z',s:[['06:00','08:00',null]],p:[evento(2)]}).erros.join(),/Grade/);
});

test('Caixa preserva a revisão nova e QR não confirma uma edição posterior',()=>{
 const localStorage=memoria();
 const caixa=rodar(trecho(app.text('comum/interface'),'const vacCelCaixa =','/* 1.8.48 · CAD-CONS')+'vacCelCaixa',{localStorage});
 const item={a:'meu-turno',id:1,d:'2026-12-12',u:'mil',editadoEm:'2026-12-12',n:'novo'};
 caixa.receber(item);
 // versão antiga é pulada e vira aviso; o resto do pacote entra
 const r=caixa.receber({a:'linha-plataforma',mt:[{...item,editadoEm:'2026-12-11',n:'antigo'},{a:'meu-turno',id:2,d:'2026-12-11',u:'mil',editadoEm:'2026-12-11',n:'outro'}],mm:[]});
 assert.equal(r.conflitos,1);assert.equal(r.novos,1);
 assert.equal(caixa.lista().find(i=>i.k==='meu-turno:1').p.n,'novo');
 assert.ok(caixa.lista().some(i=>i.k==='meu-turno:2'));
 const av=caixa.avisos();assert.equal(av.length,1);assert.equal(av[0].tipo,'conflito');
 assert.equal(caixa.receber({...item,editadoEm:'2026-12-11',n:'antigo'}).conflitos,0,'o mesmo conflito não duplica o aviso');
 const marcar=rodar(trecho(linha,'function envMarcar(','function enviado(')+'envMarcar',{localStorage});
 localStorage.setItem('mm.atend','[{"id":1,"acao":"nova"}]');
 assert.throws(()=>marcar({mm:[{id:1,acao:'velha'}]}),/alterados/);
 assert.equal(JSON.parse(localStorage.getItem('mm.atend'))[0].enviado,undefined);
});

test('Receptor conserva o anterior se o Drive não aceitar o PDF novo',()=>{
 const gs=fs.readFileSync('CELULAR/receptor-drive.gs','utf8');
 let lixo=false,n=1;
 const pasta={getFilesByName:()=>({hasNext:()=>n>0,next(){n--;return{isTrashed:()=>lixo,setTrashed:()=>lixo=true}}}),createFile(){throw Error('quota')}};
 const post=rodar(trecho(gs,'function doPost(','function limpa(')+'doPost',{LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},PropertiesService:{getScriptProperties:()=>({getProperties:()=>({TOKEN:'teste',PASTA_ID:'teste'})})},chkReservado:()=>false,chkObj:o=>!!o&&typeof o==='object'&&!Array.isArray(o),avTem:(o,k)=>Object.prototype.hasOwnProperty.call(o,k),limpa:s=>s,saida:o=>o,subpasta:()=>pasta,DriveApp:{getFolderById:()=>({isTrashed:()=>false})},MAX_BYTES:100,Utilities:{newBlob(){},base64Decode(){}}});
 const r=post({postData:{contents:JSON.stringify({nome:'a.pdf',token:'teste',conteudo:'abc',b64:true})}});assert.equal(r.ok,false);assert.match(r.erro,/quota/);
 assert.equal(lixo,false);
});

test('PDF novo sobrevive à confirmação antiga e 26 pendências sobrevivem sem sinal',async()=>{
 const itens=new Map(),BKP={},navigator={onLine:true};
 let destino='A',durante=null;
 const filaOp=async(_,cb)=>{
  const q=cb({get(k){return {result:itens.get(k)}},delete(k){itens.delete(k)}});
  q.onsuccess();
 };
 const f=rodar(trecho(linha,'const bkPessoa=', 'const bkHash=')+trecho(linha,'const bkSubDe=', 'async function verFila(')+trecho(linha,'function bkPdfNome(','/* 2.28.0 · envio na hora')+'({bkPdf,bkFilaEsvaziar})',{
  BKP,BK_LOTE:25,navigator,bkAtivo:()=>true,bkCfg:()=>({url:destino,arq:true}),bkCap:async()=>({sub:true}),
  filaTodos:async()=>[...itens.values()],filaPut:async x=>itens.set(x.k,x),filaOp,blobB64:async b=>b.text(),setTimeout(){},
  bkPost:async(o,t,u)=>{assert.equal(u,destino);if(durante)await durante();return {ok:true}}
 });
 const enviar=(n,id='1')=>f.bkPdf(new Blob([String(n)]),'turno.pdf',{app:'manutencao',pessoa:'Nome',pessoaId:id});
 durante=()=>enviar(2);await enviar(1);durante=null;
 assert.equal(itens.size,1);assert.equal(await [...itens.values()][0].blob.text(),'2');
 navigator.onLine=false;
 for(let i=2;i<=26;i++)await enviar(i,String(i));
 assert.equal(itens.size,26);destino='B';navigator.onLine=true;await f.bkFilaEsvaziar();assert.equal(itens.size,26);
 destino='A';await f.bkFilaEsvaziar();assert.equal(itens.size,1);await f.bkFilaEsvaziar();assert.equal(itens.size,0);
});

test('Falha de gravação preserva a foto e o fim é obrigatório para concluir',()=>{
 const a={id:'a',fotos:[{id:1}],sit:'concluida',acao:'teste'};
 const f=rodar(trecho(man,'function contratoManutencao()','/* MANUTENCAO_CONTRATO */')+trecho(man,'let REM=null','function desfazerRemover')+'({removerFoto,mm:contratoManutencao()})',{salvar:()=>false});
 assert.ok(f.mm.faltas(a).includes('fim do atendimento'));
 assert.equal(f.removerFoto(a,1),false);assert.equal(a.fotos.length,1);
});

test('Falhas consecutivas preservam a hora do primeiro aviso',async()=>{
 const localStorage=memoria();let n=0;
 const auto=rodar(trecho(linha,'async function bkAuto()','let bkUltTick=')+'bkAuto',{BKS:{},bkAutoDevido:()=>true,localStorage,lerLS:k=>JSON.parse(localStorage.getItem(k)),bkToast:()=>n++,bkEnviar:async()=>({ok:false}),bkStatus(){},BK_TRY_MIN:15});
 await auto();await auto();assert.equal(n,1);
});

function telaArquivo(){
 const seletores=new Map();
 const $=k=>{if(!seletores.has(k))seletores.set(k,{});return seletores.get(k)};
 const ctx={$,document:{createElement:()=>({click(){}})},URL:{createObjectURL:b=>{ctx.copia=b;return 'blob:teste'}},Blob,
   confirm:()=>true,setTimeout(){},mostra(){},todayISO:()=> '2026-12-13',bkModal:()=>({querySelector:$}),bkFecha(){},
   abrir:(id,arquivo)=>$(id).onchange({target:{files:[arquivo]}})};
 return ctx;
}

test('Arquivo da caixa exige cópia idêntica e preserva pendências, edições e avisos abertos',async()=>{
 const ctx=telaArquivo(),item={st:'gravado',recebidoEm:'2020-01-01',p:{}};
 /* a função arquivar de verdade (vacCelCaixa), com os registros em memória no lugar do IndexedDB */
 const C=rodar(trecho(app.text('comum/interface'),'const vacCelCaixa =','/* 1.8.48 · CAD-CONS')+'vacCelCaixa',{localStorage:memoria(),vacCelArq:{apagar:async()=>{}}});
 const I=new Map([{...item,k:'a'},{...item,k:'b'},{...item,k:'c',st:'pendente'},{...item,k:'d',em:'2099-01-01'}].map((i,o)=>[i.k,{k:i.k,o,i}])),A=new Map([['v',{k:'v',visto:false,recebidoEm:'2020-01-01'}]]);
 C.mem=()=>({itens:I,avisos:A,meta:{}});C.pronto=async()=>true;C.mexe=f=>{const r=f(C.vista(I,A,{}));return{r,gravou:Promise.resolve(r)}};
 Object.assign(ctx,{App:{render(){}},ImpCel:{},ImpLote:{pinta(){},parou(){}},C,esc:String});
 rodar(trecho(app.text('motor/portal'),"$('#icLimpar').onclick","$('#icVolta').onclick"),ctx);
 await ctx.$('#icLimpar').onclick();
 await ctx.abrir('#icConfere',new Blob(['outra']));assert.equal(C.ler().itens.length,4);
 I.get('b').i.p={n:'alteração'};
 await ctx.abrir('#icConfere',ctx.copia);
 assert.deepEqual(Array.from(C.ler().itens,x=>x.k),['b','c','d']);assert.equal(C.ler().avisos.length,1);
});

test('Arquivo do aparelho só libera histórico conferido, sem fotos, pendências ou edição recente',async()=>{
 const ctx=telaArquivo(),localStorage=memoria(),item={data:'2020-01-01',fechado:true,enviadoEm:'2020-01-01'};
 const itens=[{...item,id:1},{...item,id:2},{...item,id:3,foto:'f'},{...item,id:4,fechado:false}];
 const grava=()=>localStorage.setItem('mt.turnos',JSON.stringify(itens));
 grava();
 Object.assign(ctx,{localStorage,lerLS:k=>JSON.parse(localStorage.getItem(k)||'[]'),altDepois:()=>false,hojeISO:ctx.todayISO,addDias:()=> '2026-11-13'});
 rodar(trecho(linha,'function arquivoLocal()','function dadosEnvio()')+'arquivoLocal()',ctx);
 ctx.$('#arqBaixar').onclick();
 await ctx.abrir('#arqLer',new Blob(['outra']));assert.equal(ctx.lerLS('mt.turnos').length,4);
 itens[1].obs='nova edição';grava();
 await ctx.abrir('#arqLer',ctx.copia);
 assert.deepEqual(ctx.lerLS('mt.turnos').map(x=>x.id),[2,3,4]);
});

test('Scrap aceita só inteiros não negativos e gel aceita vírgula',()=>{
 const numero=rodar(trecho(op,'const numero=(el,inteiro,grava)',"numero($('#scT')")+'numero',{rr(){}});
 const el={setCustomValidity(s){this.msg=s},reportValidity(){}};
 let dado=3;
 for(const inteiro of [true,false]){
  numero(el,inteiro,v=>dado=v);el.value='-1';el.onchange();assert.ok(el.msg);assert.equal(dado,3);
  el.value='1,5';el.onchange();assert.equal(dado,inteiro?3:1.5);assert.equal(!!el.msg,inteiro);
 }
});

test('Falha parcial no QR indica o grupo já gravado e deixa o restante pendente',()=>{
 const localStorage=memoria(),mt=[{id:'t'}],mm=[{id:'m'}];
 localStorage.setItem('mt.turnos',JSON.stringify(mt));localStorage.setItem('mm.atend',JSON.stringify(mm));
 const set=localStorage.setItem;
 localStorage.setItem=(k,v)=>{if(k==='mm.atend')throw Error('quota');set(k,v)};
 const marcar=rodar(trecho(linha,'function envMarcar(','function enviado(')+'envMarcar',{localStorage});
 assert.throws(()=>marcar({mt,mm}),/mm.atend.*mt.turnos/);
 assert.ok(JSON.parse(localStorage.getItem('mt.turnos'))[0].enviadoEm);
 assert.equal(JSON.parse(localStorage.getItem('mm.atend'))[0].enviado,undefined);
});

test('Fila de PDFs não descarta e avisa acima de 50 itens ou 30 dias',async()=>{
 const alerta=(L,curto)=>rodar(trecho(linha,'const FILA_ALERTA_N','async function verFila(')+'filaAlerta',{filaTodos:async()=>L,Date})(curto);
 assert.equal(await alerta(Array.from({length:50},()=>({em:Date.now()}))),'');
 assert.match(await alerta(Array.from({length:51},()=>({em:Date.now()}))),/51 PDF/);
 assert.match(await alerta([{em:Date.now()-31*864e5}]),/1 há mais de 30 dias/);
 // 2.46.0 · LINHA-INICIO: completo em Dados e envio, curto no menu; 1 PDF no singular
 const n51=Array.from({length:51},()=>({em:Date.now()}));
 assert.match(await alerta(n51),/^Há 51 PDFs esperando envio ao Drive\. A memória do celular pode lotar: confira o sinal e o backup em Dados e envio, ou salve as cópias\.$/);
 assert.equal(await alerta(n51,true),'51 PDFs esperando envio ao Drive. Veja em Dados e envio.');
 assert.match(await alerta([{em:Date.now()-31*864e5}]),/^Há 1 PDF esperando envio ao Drive, 1 há mais de 30 dias\./);
});

test('Atendimentos diferentes da mesma OS conservam PDFs diferentes',()=>{
 const nome=rodar(trecho(man,'const asc=', 'const tipoNome=')+'nomeRelatorio',{eqNome:()=>'Máquina'.repeat(25)});
 const a={id:'A123456',ini:'2026-12-13T09:00',osId:'OS-22'};
 assert.notEqual(nome(a),nome({...a,id:'B123456'}));
 assert.equal(nome(a),nome({...a,acao:'corrigida'}));assert.ok(nome(a).length<=114);
});

test('O backup do mesmo turno mantém o aviso de reabertura e não cria conflito',()=>{
 const caixa=rodar(trecho(app.text('comum/interface'),'const vacCelCaixa =','/* 1.8.48 · CAD-CONS')+'vacCelCaixa',{localStorage:memoria()});
 const item={a:'meu-turno',id:'T',d:'2026-12-12',u:'mil',editadoEm:'2026-12-12',st:14};
 caixa.receber({...item,alt:{tipo:'reaberto',em:'2026-12-11'}});
 assert.equal(caixa.receber(item).iguais,1);assert.ok(caixa.lista()[0].p.alt);
 assert.equal(caixa.receber({...item,st:17}).conflitos,1);
});

test('Rotina com técnico viaja uma vez, peça exige quantidade e QR antigo não substitui o dia ou as OS',()=>{
 const localStorage=memoria(),lerLS=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d;
 const MM=rodar(trecho(man,'function contratoManutencao()', '/* MANUTENCAO_CONTRATO */')+'contratoManutencao()');
 for(const qtd of ['',0,-2,1.2])assert.ok(MM.faltas({troca:true,pecasT:[{desc:'anel',qtd}]}).some(t=>t.includes('quantidade')));
 const hojeISO=()=> '2026-12-12',item={id:'1',tec:'Ana',linhas:[{min:10}],fechada:true,data:hojeISO()};
 assert.equal(MM.rotPronta({...item,tec:' '},hojeISO()),false);
 const TX=rodar(trecho(linha,'const diaAt=', '/* gerador de QR:')+'TX',{MM,localStorage,lerLS,hojeISO,addDias:hojeISO,metaAtual:()=>({})});
 localStorage.setItem('mm.rotinas',JSON.stringify([item]));
 const pacote=TX.dados('dia');assert.equal(pacote.rt.length,1);localStorage.setItem('mm.rotinas','[]');
 assert.equal(TX.mesclar(pacote).rn,1);assert.equal(TX.mesclar(pacote).rj,1);
 const QR=rodar(trecho(linha,'const QR={','window.VAC_LINHA_QR=')+'QR',{localStorage,lerLS,br:String});
 for(const a of ['linha-dia','linha-os']){
  const atual={a,geradoEm:'2026-12-12T12:00Z',dia:hojeISO(),os:[]};
  QR.aplicar(atual);assert.throws(()=>QR.aplicar({...atual,geradoEm:'2026-12-11T12:00Z'}),/anterior/);
 }
});

test('O Drive no QR é autenticado junto com o pacote e a chave varia a cada emissão',async()=>{
 const api=rodar(linha.split('/* LINHA_DRIVE_PRIVADO */')[1]+';drivePrivado()',{crypto:globalThis.crypto,TextEncoder,TextDecoder,btoa,atob});
 const p={a:'linha-dados',mt:[],mm:[]},b={url:'https://script.google.com/macros/s/FICTICIO/exec',token:'apenas-teste-900'};
 const a=await api.proteger(p,b),outro=await api.proteger(p,b);
 assert.notEqual(a.codigo,outro.codigo);
 for(const valor of [b.url,b.token,a.codigo])assert.ok(!JSON.stringify(a.pacote).includes(valor));
 assert.equal((await api.abrir(a.pacote,a.codigo)).token,b.token);
 await assert.rejects(api.abrir({...a.pacote,mt:[{id:2}]},a.codigo),/alterado/);
 await assert.rejects(api.abrir(a.pacote,outro.codigo),/incorreto/);
});

test('Receptor exige as duas propriedades privadas e o token configurado antes de acessar a pasta',()=>{
 const gs=fs.readFileSync('CELULAR/receptor-drive.gs','utf8');
 const cfg={};let acessos=0;
 const post=rodar(trecho(gs,'function doPost(','function limpa(')+'doPost',{
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  PropertiesService:{getScriptProperties:()=>({getProperties:()=>({...cfg})})},chkReservado:()=>false,chkObj:o=>!!o&&typeof o==='object'&&!Array.isArray(o),avTem:(o,k)=>Object.prototype.hasOwnProperty.call(o,k),
  DriveApp:{getFolderById(){acessos++;return {isTrashed:()=>false,getFilesByName:()=>({hasNext:()=>false}),createFile(){}}}},
  MAX_BYTES:1000,VERSAO:2,limpa:s=>s,saida:o=>o,subpasta:p=>p
 });
 const enviar=token=>post({postData:{contents:JSON.stringify({nome:'teste.json',token,conteudo:'{}'})}});
 assert.equal(enviar('').ok,false);cfg.TOKEN='novo';assert.equal(enviar('novo').ok,false);
 cfg.PASTA_ID='teste';assert.equal(enviar('anterior').ok,false);assert.equal(acessos,0);
 assert.equal(enviar('novo').ok,true);assert.equal(acessos,1);
});

test('Rotina fora da máquina viaja pelo menu do Linha: o contrato da Manutenção se basta sozinho (3.2.132)',()=>{
 // o lançador avalia só o trecho MANUTENCAO_CONTRATO; antes o nome da categoria ficava fora dele e Enviar falhava com "foraNome is not defined"
 const localStorage=memoria(),MM=new Function('localStorage',man.split('/* MANUTENCAO_CONTRATO */')[1]+'\nreturn contratoManutencao()')(localStorage);
 const r={id:'R1',data:'2026-12-12',tec:'Ana',tecId:'1',fechada:true,linhas:[{id:'a',cat:'limpeza',ini:'08:00',min:30,txt:'Bancada'},{id:'b',cat:'nova',min:10},{id:'c',eq:'EQ1',tipo:'preventiva',min:5}]};
 const l=MM.pacoteRotina(r,{maqs:[{c:'EQ1',n:'Máquina 1'}]}).l;
 assert.deepEqual(l.map(x=>x.eqn),['Limpeza e organização','nova','Máquina 1']);assert.equal(l[0].cat,'limpeza');assert.equal(l[0].min,30);
 assert.equal(MM.pacoteRotina(r,{foraCats:[{c:'limpeza',n:'5S'}]}).l[0].eqn,'5S','categoria do cadastro vale também no envio pelo menu');
});

test('Linha 360°: a trava por permissão só cita botões que existem na página',()=>{
 const ui=app.text('comum/interface'),l360=app.text('motor/linha'),i=ui.indexOf('VAC_PODE_MAPA.linha = {'),m=ui.slice(i,ui.indexOf('\n};',i)),nomes=[...m.matchAll(/\[(data-[\w-]+)|#([A-Za-z][\w-]*)/g)].map(x=>x[1]||x[2]);
 assert.ok(i>0&&nomes.length>50);assert.deepEqual(nomes.filter(n=>!l360.includes(n)),[]);
 /* o "Salvar alterações" dos pontos tem trava própria: desabilitado com o motivo ao desenhar e recusa no clique (na tela: linha-mapa-permissao) */
 assert.ok(l360.includes("data-ptgravar ${n>c&&pode?'':'disabled'}${trava}"));assert.ok(l360.includes("$$('[data-ptgravar]').forEach(b=>b.onclick=async()=>{if(!fmPode('configurar'))return fmSemPerm('configurar');"));
});
