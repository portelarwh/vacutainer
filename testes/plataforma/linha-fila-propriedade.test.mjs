// Linha 360° · teste de propriedade da fila (modo sobre, R-01, estações), sem navegador. O código é o do produto: o Store, o applyOp e as
// regras da fila (motor/linha) e a fila durável (vacFila, comum/bases), avaliados em Node com um IndexedDB, um localStorage e uma pasta em
// memória (linha-fila-harness.mjs). PRNG com semente fixa e impressa. Cada sequência mistura colocar, mover, renomear, vincular, dono da foto,
// área e desativar, de 1 a 3 estações; a pessoa perde e ganha "configurar"; base ilegível; outra estação grava por cima (cópia velha); F5 (fila
// durável relida); a página que fecha logo depois de gravar; edição feita durante a gravação; relógio que anda pouco (qid fora da ordem no
// mesmo milissegundo) e que volta; um dia que passa; duas estações colocando o mesmo equipamento (Colocar recusado); estações editando os
// mesmos pontos (de fábrica em comum e o ponto criado por outra). No fim todos podem configurar e gravam até assentar (e, se ainda sobra
// fila, passa o prazo de 24 h), e a base é comparada com um MODELO SIMPLES: dentro de cada estação, a última alteração de cada registro vale
// (entre estações vale a de alguma delas e, se não for a mais nova ou se ficar de fora uma que a vencedora não viu, há aviso: LINHA-R01-VELHA); nenhum ponto ativo sem posição; nenhum equipamento em dois pontos;
// nada sai da fila sem gravar e sem aviso; fila parada tem selo verdadeiro; a espera nunca segura alteração de registro não relacionado;
// perdidas() === 0 e nenhuma fila presa.
// FILA_PROP_N=5000 roda mais sequências; FILA_PROP_SEED=<n> começa em outra semente; FILA_PROP_HTML=<arquivo> roda contra outro Plataforma.html.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {incoerente,sequenciaEditor,sequenciaForm,notas,sequencia,menor,estacao,pasta,prng} from './linha-fila-harness.mjs';

const N=+(process.env.FILA_PROP_N||300),SEED=process.env.FILA_PROP_SEED?+process.env.FILA_PROP_SEED:20261223;
const relato=(titulo,R)=>titulo+'\n'+R.log.join('\n')+'\n--- diferenças:\n'+R.err.join('\n')+'\n--- avisos:\n'+R.avisos.join('\n');

test(`fila da Linha 360°: ${N} sequências aleatórias (semente ${SEED}) batem com o modelo`,async()=>{
 console.log('# semente '+SEED+', '+N+' sequências');
 for(let k=0;k<N;k++){const s=SEED+k,R=await sequencia(s);
  if(R.err.length){const m=await menor(s),R2=await sequencia(s,{roteiro:m});
   assert.fail(relato(`semente ${s} (${R.nE} estação(ões)) falha; sequência mínima: ${m.length} ações`,R2))}}
});

/* casos achados pela propriedade, fixos; cada um roda em 30 sementes (o qid no mesmo milissegundo sai em ordens diferentes) */
const colocar=(s,q,id,ar=null)=>({t:'colocar',s,q,id,px:10,py:20,ar});
async function roteiro(nome,R,estacoes){for(let s=1;s<=30;s++){const x=await sequencia(s,{roteiro:R,estacoes});if(x.err.length)assert.fail(relato(`${nome}: semente ${s}`,x))}}

test('R-01: as alterações que outra estação gravou por cima voltam na ordem em que foram feitas (Colocar antes do vínculo)',()=>
 roteiro('R-01',[{t:'grava',s:0},colocar(0,'X01','pt-0-1'),{t:'grava',s:0},{t:'porCima',s:0,h:0}],1));

test('três estações: o renomear de um ponto que outra estação apagou por cima espera o ponto voltar, sem auditoria nem confirmação',async()=>{
 await roteiro('três estações',[{t:'grava',s:0},colocar(0,'X01','pt-0-1'),{t:'grava',s:0},{t:'renomearFora',s:1,p:'pt-0-1',n:'Nome B'},
  {t:'porCima',s:2,h:0},{t:'grava',s:1},{t:'grava',s:0}],3);
 /* o meio do caminho: depois da gravação de B, o renomear continua na fila de B, fora da auditoria e das confirmadas */
 const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('A',P,rel,prng(11)),B=estacao('B',P,rel,prng(12));await A.abrir();await B.abrir();
 await A.salvar();const velha=P.base();
 A.commit({k:'local',it:{id:'pt-a-1'},ponto:{id:'pt-a-1',x:10,y:20,fluxo:'comum',tipo:'equipamento',equipamentos:[]},rotulo:'Equipamento',area:null,registro:null,viaSobre:1,soSemLocal:'XA1'});
 A.commit({k:'vinculo',cod:'XA1',ponto:'pt-a-1',seLivre:true,viaSobre:1});await A.salvar();
 B.commit({k:'ponto',it:{id:'pt-a-1',nome:'Nome B'}});
 const v=JSON.parse(JSON.stringify(velha));v.rev=P.base().rev+1;P.gravar(v);   /* C grava por cima com a cópia de antes do Colocar */
 await B.salvar();const op=B.S.queue[0];
 assert.equal(B.S.queue.length,1,'o renomear fica na fila de B');
 assert.ok(!(P.base().auditoria||[]).some(a=>a.id===op.id),'nada na auditoria do que não valeu');
 assert.ok(!(await B.S.fila.confirmadas()).some(o=>o.id===op.id),'nem nas confirmadas (o R-01 não o devolveria a cada gravação)');
 assert.ok(!B.avisos.some(a=>/não gravad|não foram gravadas/.test(a)),'sem aviso de recusa: '+B.avisos.join(' | '));
 await A.salvar();await B.salvar();   /* o R-01 de A traz o ponto de volta; B grava o renomear */
 const p=P.base().pontos.find(x=>x.id==='pt-a-1');
 assert.equal(p&&p.nome,'Nome B');assert.deepEqual(p.equipamentos,['XA1']);assert.equal(B.S.queue.length,0);
 assert.ok(P.base().auditoria.some(a=>a.id===op.id),'gravado, entra na auditoria');
});

test('a página fecha logo depois de gravar: a fila relida não refaz o que a base já registra',async()=>{
 await roteiro('confirmação perdida',[colocar(0,'X02','pt-0-1'),{t:'vincular',s:0,q:'X01',p:'1'},{t:'vincular',s:0,q:'X01',p:'pt-0-1'},
  {t:'desativar',s:0,p:'pt-0-1'},{t:'gravaFecha',s:0}],1);
 await roteiro('Colocar refeito',[colocar(0,'X01','pt-0-1','preparo'),{t:'vincular',s:0,q:'X01',p:'2'},{t:'gravaFecha',s:0}],1);
});

test('o Colocar vem antes das alterações do ponto dele, mesmo com o relógio voltando',async()=>{
 const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},e=estacao('A',P,rel,prng(5));await e.abrir();await e.salvar();const w0=P.escritas;
 e.commit({k:'local',it:{id:'pt-0-1'},ponto:{id:'pt-0-1',x:1,y:1,fluxo:'comum',tipo:'equipamento',equipamentos:[]},rotulo:'Equipamento',area:null,registro:null,viaSobre:1,soSemLocal:'X01'});
 e.commit({k:'vinculo',cod:'X01',ponto:'pt-0-1',seLivre:true,viaSobre:1});
 rel.t-=5000;   /* acerto de hora do computador: o renomear fica com _seq menor que o do Colocar */
 e.commit({k:'ponto',it:{id:'pt-0-1',nome:'Depois'}});
 await e.quieto();rel.t+=50;await e.abrir();await e.salvar();
 const p=P.base().pontos.find(x=>x.id==='pt-0-1');
 assert.equal(e.S.queue.length,0,'nada preso na fila: '+e.S.lastErr);assert.equal(P.escritas-w0,1,'uma gravação');
 assert.equal(p&&p.nome,'Depois');assert.deepEqual(p.equipamentos,['X01']);assert.deepEqual(e.avisos,[]);
});

/* ---------- classe da fila 2 (re-revisão de 395604f) ---------- */
const T0=Date.parse('2026-12-23T10:00:00Z');
const loc=(id,q)=>({k:'local',it:{id},ponto:{id,x:10,y:20,fluxo:'comum',tipo:'equipamento',equipamentos:[]},rotulo:'Equipamento',area:null,registro:null,viaSobre:1,soSemLocal:q});
const vin=(q,id,x={})=>({k:'vinculo',cod:q,ponto:id,...x});
const nomeDe=(P,id)=>{const p=(P.base().pontos||[]).find(x=>x.id===id);return p&&p.nome};
const onde=(P,q)=>(P.base().pontos||[]).filter(p=>p.ativo!==false&&(p.equipamentos||[]).map(String).includes(q)).map(p=>p.id);
/* B coloca e grava; A vê o ponto; outra estação grava por cima com a cópia de antes; B não volta */
async function pontoQueNaoVolta(){const P=pasta(),rel={t:T0},A=estacao('A',P,rel,prng(21)),B=estacao('B',P,rel,prng(22));await A.abrir();await B.abrir();await A.salvar();const velha=P.base();
 B.commit(loc('pt-b','XB1'));B.commit(vin('XB1','pt-b',{seLivre:true,viaSobre:1}));await B.salvar();rel.t+=50;await A.abrir();
 const v=JSON.parse(JSON.stringify(velha));v.rev=P.base().rev+1;v.revId='por-cima';P.gravar(v);return{P,rel,A}}

test('I1 · Colocar recusado num lote: o que entrou na fila durante a gravação sai com aviso e não prende o resto',async()=>{
 const P=pasta(),rel={t:T0},A=estacao('A',P,rel,prng(3)),B=estacao('B',P,rel,prng(4));await A.abrir();await B.abrir();await A.salvar();
 B.commit(loc('pt-b','X01'));B.commit(vin('X01','pt-b',{seLivre:true,viaSobre:1}));await B.salvar();
 A.commit(loc('pt-a','X01'));A.commit(vin('X01','pt-a',{seLivre:true,viaSobre:1}));
 const S=A.S,orig=S.escrever;S.escrever=async function(o,d,n){if(!d&&S.escrever!==orig){S.escrever=orig;A.commit(vin('X02','pt-a'))}return orig.call(this,o,d,n)};
 await A.salvar();S.escrever=orig;
 A.commit(vin('X02','2'));A.commit({k:'ponto',it:{id:'2',nome:'Renomeado'}});A.commit({k:'ponto',it:{id:'5',nome:'Outro'}});await A.salvar();
 rel.t+=50;await A.abrir();await A.salvar();   /* F5 não traz a espera de volta */
 assert.equal(A.S.queue.length,0,'nada preso: '+A.S.queue.map(o=>o.k).join(',')+' · '+A.S.lastErr);
 assert.deepEqual(onde(P,'X02'),['2']);assert.equal(nomeDe(P,'2'),'Renomeado');assert.equal(nomeDe(P,'5'),'Outro');
 assert.ok(A.avisos.some(a=>/não foi gravad/.test(a)&&/Colocar no mapa desse ponto foi recusado/.test(a))||A.avisos.some(a=>/X02: o vínculo .* não foi gravado; vale o vínculo feito depois/.test(a)),'aviso do descarte: '+A.avisos.join(' | '));
 assert.equal(A.S.lastErr,'');
});

test('juiz 1 · não espalhar: o vínculo posterior do mesmo equipamento substitui o que espera, com aviso, e os demais gravam',async()=>{
 const{P,A}=await pontoQueNaoVolta();
 A.commit(vin('EQ11','pt-b'));await A.salvar();
 assert.equal(A.S.queue.length,1,'o vínculo ao ponto ausente espera');assert.equal(A.S.lastErr,A.ctx.__l.PONTO_ESPERA,'selo');
 A.commit(vin('EQ11','4'));A.commit(vin('EQ12','4'));A.commit({k:'fotoDono',it:{id:'Linha/f.jpg',arq:'Linha/f.jpg',eq:'EQ11'}});A.commit({k:'ponto',it:{id:'4',nome:'Quatro'}});
 await A.salvar();
 assert.equal(A.S.queue.length,0,'nada preso: '+A.S.queue.map(o=>o.k+':'+(o.cod||o.it&&o.it.id)).join(','));
 assert.deepEqual(onde(P,'EQ11'),['4']);assert.deepEqual(onde(P,'EQ12'),['4']);assert.equal(nomeDe(P,'4'),'Quatro');
 assert.equal((P.base().fotosDono||[]).find(f=>f.id==='Linha/f.jpg').eq,'EQ11');
 assert.ok(A.avisos.some(a=>/EQ11: o vínculo ao .*, que não está na base, não foi gravado; vale o vínculo feito depois/.test(a)),'aviso: '+A.avisos.join(' | '));
 assert.equal(A.S.lastErr,'');
});

test('juiz 2 · saída da espera: prazo de 24 h com aviso, e o botão "Descartar as que esperam o ponto" (lista e confirmação)',async()=>{
 {const{P,rel,A}=await pontoQueNaoVolta();A.commit({k:'ponto',it:{id:'pt-b',nome:'Novo nome'}});A.commit({k:'ponto',it:{id:'3',nome:'Três'}});await A.salvar();
  assert.equal(A.S.queue.length,1,'só a do ponto ausente espera');assert.equal(nomeDe(P,'3'),'Três','a do outro ponto grava');
  assert.equal(A.S.lastErr,A.ctx.__l.PONTO_ESPERA,'selo diz o motivo');
  rel.t+=864e5+1;await A.salvar();
  assert.equal(A.S.queue.length,0);assert.ok(A.avisos.some(a=>/1 alteração do .* não foi gravada: o ponto não voltou à base em 24 h/.test(a)),'aviso do prazo: '+A.avisos.join(' | '));assert.equal(A.S.lastErr,'')}
 {const{P,A}=await pontoQueNaoVolta();A.commit({k:'ponto',it:{id:'pt-b',nome:'Novo nome'}});await A.salvar();assert.equal(A.S.queue.length,1);
  A.confirma=false;A.S.descartarAsQueEsperam();assert.equal(A.S.queue.length,1,'sem confirmar, nada sai');
  A.confirma=true;A.S.descartarAsQueEsperam();await A.quieto();
  assert.equal(A.S.queue.length,0);assert.ok(A.avisos.some(a=>/não foi gravada: descartada por você/.test(a)),'aviso do botão: '+A.avisos.join(' | '))}
});

test('juiz 3 · sem aviso vermelho falso: a fila que a base já registra sai e o selo de gravação pendente some',async()=>{
 const P=pasta(),rel={t:T0},A=estacao('A',P,rel,prng(31));await A.abrir();await A.salvar();
 A.commit({k:'ponto',it:{id:'1',nome:'Gravado'}});
 const S=A.S,orig=S.escrever;S.escrever=async function(o,d,n){const r=await orig.call(this,o,d,n);if(!d){S.escrever=orig;P.ilegivel=true}return r};   /* grava e a releitura falha */
 await A.salvar();S.escrever=orig;assert.ok(A.S.lastErr,'gravação pendente');assert.equal(nomeDe(P,'1'),'Gravado');
 P.ilegivel=false;await A.salvar();
 assert.equal(A.S.queue.length,0);assert.equal(A.S.lastErr,'','sem selo vermelho com a fila vazia');
});

test('M1 · relógio que volta não troca a ordem de duas edições do mesmo registro (R-01 e F5)',async()=>{
 {const P=pasta(),rel={t:T0},A=estacao('A',P,rel,prng(1));await A.abrir();await A.salvar();const velha=P.base();
  A.commit({k:'ponto',it:{id:'1',nome:'Primeiro'}});await A.salvar();
  const v=JSON.parse(JSON.stringify(velha));v.rev=P.base().rev+1;v.revId='porcima';P.gravar(v);
  rel.t-=5000;A.commit({k:'ponto',it:{id:'1',nome:'Segundo'}});await A.salvar();assert.equal(nomeDe(P,'1'),'Segundo','R-01')}
 {const P=pasta(),rel={t:T0},A=estacao('A',P,rel,prng(2));await A.abrir();await A.salvar();P.ilegivel=true;
  A.commit({k:'ponto',it:{id:'1',nome:'Primeiro'}});await A.quieto();rel.t-=5000;A.commit({k:'ponto',it:{id:'1',nome:'Segundo'}});await A.quieto();
  rel.t+=50;await A.abrir();P.ilegivel=false;await A.salvar();assert.equal(nomeDe(P,'1'),'Segundo','F5')}
});

test('M2 · jaGravadas não tira da fila a limpeza (cil): a reaplicação dela mostra o conflito',async()=>{
 const P=pasta(),A=estacao('A',P,{t:T0},prng(41));await A.abrir();
 A.S.queue=[{k:'cil',t:'exec',id:'opC',qid:'opC'},{k:'ponto',it:{id:'1'},id:'opP',qid:'opP'}];
 assert.equal(A.S.jaGravadas({auditoria:[{id:'opC'},{id:'opP'}]}),1);assert.deepEqual(A.S.queue.map(o=>o.id),['opC']);
});

test('descartar 3 · no R-01 o prazo de 24 h conta da confirmação, não da criação',async()=>{
 const P=pasta(),rel={t:T0},A=estacao('A',P,rel,prng(51)),B=estacao('B',P,rel,prng(52));await A.abrir();await B.abrir();await A.salvar();const velha=P.base();
 B.commit(loc('pt-b','XB1'));B.commit(vin('XB1','pt-b',{seLivre:true,viaSobre:1}));await B.salvar();rel.t+=50;await A.abrir();
 A.commit({k:'ponto',it:{id:'pt-b',nome:'De A'}});   /* feita agora; gravada (confirmada) só 23 h depois */
 rel.t+=23*36e5;await A.salvar();assert.equal(nomeDe(P,'pt-b'),'De A');
 const v=JSON.parse(JSON.stringify(velha));v.rev=P.base().rev+1;v.revId='por-cima';P.gravar(v);   /* outra estação grava por cima; B não volta */
 rel.t+=6e4;await A.salvar();assert.equal(A.S.queue.length,1,'o R-01 devolve a alteração, que espera o ponto');
 rel.t+=2*36e5;await A.salvar();   /* 25 h depois de feita, 2 h depois de confirmada */
 assert.equal(A.S.queue.length,1,'ainda no prazo: conta da confirmação');assert.ok(!A.avisos.some(a=>/não voltou à base em 24 h/.test(a)));
 rel.t+=23*36e5;await A.salvar();   /* mais de 24 h depois da confirmação */
 assert.equal(A.S.queue.length,0);assert.ok(A.avisos.some(a=>/não voltou à base em 24 h/.test(a)),'aviso do prazo: '+A.avisos.join(' | '));
});

/* TROCA-BASE (24/12/2026): a página só pergunta quando a base não tem nenhum id da âncora. Sementes achadas pelo juiz, fixas; variante em que
   a cópia velha é gravada por outro computador com a revisão que ele leu + 1 (pode ficar menor ou igual à da pasta) */
test('TROCA-BASE: sementes 20261523, 20262247 e 20263728, nas duas variantes da cópia por cima',async()=>{
 for(const s of [20261523,20262247,20263728])for(const revLida of [false,true]){const R=await sequencia(s,{revLida});
  if(R.err.length){const m=await menor(s,40,null,{revLida}),R2=await sequencia(s,{roteiro:m});assert.fail(relato(`semente ${s}${revLida?' (rev lida + 1)':''}`,R2))}}
});
test(`fila da Linha 360°, cópia por cima com a revisão lida + 1 (dois computadores): ${N} sequências (semente ${SEED})`,async()=>{
 for(let k=0;k<N;k++){const s=SEED+k,R=await sequencia(s,{revLida:true});
  if(R.err.length){const m=await menor(s,40,null,{revLida:true}),R2=await sequencia(s,{roteiro:m});
   assert.fail(relato(`semente ${s} (${R.nE} estação(ões), rev lida + 1) falha; sequência mínima: ${m.length} ações`,R2))}}
});
test('TROCA-BASE · Gravar na faixa: a confirmada velha não passa por cima do valor mais novo do mesmo registro',async()=>{
 const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('A',P,rel,prng(31));await A.abrir();await A.salvar();const antes=JSON.parse(JSON.stringify(P.base()));
 A.commit({k:'ponto',it:{id:'9',nome:'ANTIGO'}});await A.salvar();assert.equal(A.S.queue.length,0,'ANTIGO confirmado');
 antes.auditoria=[{id:'outra-base',em:'2026-11-01T00:00:00.000Z',por:'Outra pasta'}];antes.rev=1;antes.revId='outra-base';P.gravar(antes);
 rel.t+=1000;A.commit({k:'ponto',it:{id:'9',nome:'NOVO'}});await A.salvar();
 assert.equal(A.S.lastErr,vm.runInContext('VAC_BASE_TROCADA',A.ctx),'base trocada: pergunta');assert.ok((A.S._trocConf||[]).length,'a confirmada entra na faixa');
 A.confirma=true;await vm.runInContext('vacTrocaGravar',A.ctx)(A.S);await A.quieto();
 const p=(P.base().pontos||[]).find(q=>String(q.id)==='9');assert.equal(p&&p.nome,'NOVO');assert.equal(A.S.queue.length,0);
});
test('TROCA-BASE · outra base com a faixa; a pessoa grava NOVO nela sem clicar (relógio andando): ponto 9 fica NOVO e a ANTIGO continua na faixa',async()=>{
 const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('A',P,rel,prng(32));await A.abrir();await A.salvar();const antes=JSON.parse(JSON.stringify(P.base()));
 rel.t+=60000;A.commit({k:'ponto',it:{id:'9',nome:'ANTIGO'}});await A.salvar();
 antes.auditoria=[{id:'outra-base',em:'2026-11-01T00:00:00.000Z',por:'Outra pasta'}];antes.rev=1;antes.revId='outra-base';P.gravar(antes);
 rel.t+=60000;await A.abrir();assert.equal((A.S._trocConf||[]).length,1,'a ANTIGO na faixa');
 rel.t+=60000;A.commit({k:'ponto',it:{id:'9',nome:'NOVO'}});await A.salvar();assert.equal(A.S.queue.length,0,'a NOVO grava na outra base');assert.equal(A.S.lastErr,'');
 rel.t+=60000;await A.abrir();await A.salvar();
 const p=(P.base().pontos||[]).find(q=>String(q.id)==='9');assert.equal(p&&p.nome,'NOVO');assert.equal((A.S._trocConf||[]).length,1,'a ANTIGO continua na faixa');
});

/* ---------- LINHA-R01-VELHA: a mais nova do mesmo registro e campo vence; a que não entra aparece na lista da faixa ---------- */
/* duas estações com a mesma base; porCima(): outra estação grava por cima com a cópia de antes das duas */
async function duas(){const P=pasta(),rel={t:T0},A=estacao('Ana',P,rel,prng(61)),B=estacao('Bia',P,rel,prng(62));await A.abrir();await B.abrir();A.commit({k:'ponto',it:{id:'1',nome:'Um'}});await A.salvar();   /* com história em comum: não é base trocada */rel.t+=1000;await B.abrir();const v=P.base();let n=0;
 return{P,rel,A,B,porCima:()=>{const x=JSON.parse(JSON.stringify(v));x.rev=P.base().rev+1;x.revId='por-cima-'+(++n);P.gravar(x);rel.t+=1000},passa:(ms=1000)=>{rel.t+=ms}}}
const nome=(id,n)=>({k:'ponto',it:{id,nome:n}});
const pontoDe=(P,id)=>(P.base().pontos||[]).find(x=>x.id===id)||{};

test('R01-VELHA 1 · Ana renomeia, Bia vê e renomeia de novo, as duas somem: fica o nome de Bia, em qualquer ordem de volta, com aviso só quando a de Ana não entra',async()=>{
 for(const antes of['A','B']){const{P,A,B,porCima,passa}=await duas();
  A.commit(nome('4','Velho'));await A.salvar();passa();await B.abrir();passa();B.commit(nome('4','Novo'));await B.salvar();passa();porCima();
  for(const e of antes==='A'?[A,B]:[B,A]){await e.abrir();await e.salvar();passa()}
  assert.equal(nomeDe(P,'4'),'Novo','volta primeiro: '+antes);assert.equal(A.S.queue.length+B.S.queue.length,0);assert.equal(await A.perdidas(),0);
  if(antes==='B'){const[x]=notas(A);assert.equal(x&&x.t,'fora');assert.match(x.txt,/Ponto 4, nome: “Velho” \(Ana, .*não foi gravado\. Vale “Novo”, de Bia/);assert.ok(A.avisos.some(a=>a.includes(x.txt)))}else assert.deepEqual(notas(A),[]);
  assert.deepEqual(notas(B),[],'a mais nova não tem aviso')}
});

test('R01-VELHA 2 · outro campo e outro registro continuam voltando, sem aviso; na alteração com dois campos só sai o que conflita',async()=>{
 const{P,A,B,porCima,passa}=await duas();
 A.commit(nome('4','Nome da Ana'));A.commit(nome('9','Nove'));A.commit({k:'posto',it:{id:'OP1',area:'Área A',nota:'da Ana'}});await A.salvar();passa();porCima();
 B.commit({k:'ponto',it:{id:'4',x:11,y:22}});B.commit({k:'posto',it:{id:'OP1',nota:'da Bia'}});await B.salvar();passa();await A.abrir();await A.salvar();
 const p=pontoDe(P,'4');assert.deepEqual([p.nome,p.x,p.y,nomeDe(P,'9')],['Nome da Ana',11,22,'Nove']);
 const o=P.base().postos.find(x=>x.id==='OP1');assert.deepEqual([o.area,o.nota],['Área A','da Bia']);
 assert.deepEqual(notas(A).map(x=>[x.t,x.k,x.id,x.g]),[['fora','posto','OP1','nota']]);
});

test('R01-VELHA 3 · a mais nova que volta entra no lugar da mais velha que outra estação gravou depois, com aviso',async()=>{
 const{P,rel,A,B,porCima,passa}=await duas();
 P.ilegivel=true;B.commit(nome('4','Velho'));await B.quieto();P.ilegivel=false;passa();A.commit(nome('4','Novo'));await A.salvar();passa();porCima();await B.salvar();assert.equal(nomeDe(P,'4'),'Velho');
 passa();await A.abrir();await A.salvar();assert.equal(nomeDe(P,'4'),'Novo');
 assert.match(notas(A)[0].txt,/“Novo” \(Ana, .*entra no lugar de “Velho”, de Bia/);assert.equal(notas(A).length,1);
 rel.t+=1000;await A.abrir();await A.salvar();assert.equal(notas(A).length,1,'não repete');
});

test('R01-VELHA 4 · relógio errado: a hora que contradiz o que a estação já tinha visto não decide; fica o que está na base, com aviso',async()=>{
 const{P,rel,A,B,porCima,passa}=await duas();
 B.commit(nome('9','Visto'));await B.salvar();passa();await A.abrir();const certa=rel.t;rel.t-=36e5;   /* o computador de Ana está uma hora atrasado */
 A.commit(nome('4','Da Ana'));await A.salvar();rel.t=certa+1000;porCima();
 B.commit(nome('4','Da Bia'));await B.salvar();passa();await A.abrir();await A.salvar();
 assert.equal(nomeDe(P,'4'),'Da Bia');assert.match(notas(A)[0].txt,/não foi gravado.*A hora dos computadores não diz com certeza/);
});

test('R01-VELHA 5 · vínculo: o equipamento fica no ponto mais novo; o nome que voltou ao de antes por outra estação gera aviso',async()=>{
 {const{P,A,B,porCima,passa}=await duas();A.commit(vin('EQ1','4'));await A.salvar();passa();await B.abrir();B.commit(vin('EQ1','9'));await B.salvar();passa();porCima();
  await B.abrir();await B.salvar();passa();await A.abrir();await A.salvar();assert.deepEqual(onde(P,'EQ1'),['9']);assert.deepEqual(notas(A).map(x=>[x.t,x.k,x.id]),[['fora','vinculo','EQ1']])}
 {const{P,A,B,porCima,passa}=await duas();A.commit(nome('4','Zero'));await A.salvar();passa();await B.abrir();const v=P.base();passa();
  A.commit(nome('4','Um'));await A.salvar();passa();await B.abrir();passa();B.commit(nome('4','Zero'));await B.salvar();passa();
  const x=JSON.parse(JSON.stringify(v));x.rev=P.base().rev+1;x.revId='por-cima';P.gravar(x);await B.abrir();await B.salvar();passa();await A.abrir();await A.salvar();
  assert.equal(notas(A).length,1,'a base não diz qual campo Bia mexeu: avisa');assert.match(notas(A)[0].txt,/Bia .*alterou este registro nesse meio-tempo/)}
});

test('R01-VELHA 6 · nada novo na base: o que a estação via fica só na fila deste navegador; a lista fica depois do F5 e sai pelo botão',async()=>{
 const{P,A,B,porCima,passa}=await duas();A.commit(nome('4','Velho'));await A.salvar();passa();porCima();B.commit(nome('4','Novo'));await B.salvar();passa();await A.abrir();await A.salvar();
 assert.ok(!/_viu|naoEntrou/.test(JSON.stringify(P.base())));assert.deepEqual(Object.keys(P.base().auditoria[0]).sort(),['em','id','k','por','ref']);
 await A.abrir();assert.equal(notas(A).length,1);A.ctx.x=new Set(notas(A).map(n=>n.op+n.g));vm.runInContext('velhaAnotar(Store.origem,[],x)',A.ctx);assert.equal(notas(A).length,0);
});

test('R01-VELHA 7 · na dúvida (mesma hora), a alteração que ainda não tinha sido gravada entra, com aviso; o ponto que um Colocar pôs na área fica',async()=>{
 const{P,A,B,passa}=await duas();B.commit(nome('4','Da Bia'));await B.salvar();A.commit(nome('4','Da Ana'));await A.salvar();
 assert.equal(nomeDe(P,'4'),'Da Ana');assert.deepEqual(notas(A).map(x=>[x.t,x.id,x.g]),[['entra','4','nome']]);passa();
 const R=await sequencia(2630);assert.deepEqual(R.err,[],'semente 2630: a área guarda o ponto do Colocar');
});

/* ---------- 2ª rodada: o visto vem do que o editor mostrava ao abrir ---------- */
/* o formulário FM-1 aberto nas estações de Ana, Bia e Caio; a tela normaliza exec e desvio vazios, como o fmLerExec */
async function comForm(){const X=await duas(),{P,A,B,rel}=X,C=estacao('Caio',P,rel,prng(63));A.commit({k:'form',it:{id:'FM-1',titulo:'Inspeção',ponto:'1',status:'aberto',exec:null,confId:'',tarefas:[],fotos:[],criadoEm:'2026-12-23T09:00:00.000Z'}});await A.salvar();rel.t+=1000;
 for(const e of[A,B,C]){await e.abrir();e.ctx.App.fm={d:null,filtro:'abertos'};e.ctx.fmAbrir('FM-1')}
 const parado=e=>{clearTimeout(e.S.t);rel.t+=1000};
 return{...X,C,form:()=>P.base().formularios.find(x=>x.id==='FM-1'),
  rascunho:(e,o)=>{for(const k of Object.keys(o))if(e.ctx.velhaToque)e.ctx.velhaToque(e.ctx.App.fm.foto,k);Object.assign(e.ctx.App.fm.d,o,{exec:e.ctx.App.fm.d.exec||{aval:{},pend:''},desvio:e.ctx.App.fm.d.desvio||{plano:'',acao:''}});e.ctx.App.fm.sujo=true},
  salva:e=>{e.ctx.fmSalvar();parado(e)},status:async(e,st)=>{await e.S.reload();await e.quieto();e.ctx.render();e.ctx.fmStatus(st,'');parado(e);await e.salvar()}}}

test('R01-VELHA 8 · formulário: Ana muda só o título com o rascunho aberto; Bia conclui e Caio confirma; fica confirmado, com quem e quando, sem releitura e com releitura no meio',async()=>{
 for(const rele of[false,true]){const{A,B,C,form,rascunho,salva,status}=await comForm();rascunho(A,{titulo:'Inspeção revista'});await status(B,'concluido');await status(C,'confirmado');
  if(rele){await A.S.reload();await A.quieto();A.ctx.render();assert.equal(A.ctx.App.fm.d.titulo,'Inspeção revista','o rascunho fica')}
  salva(A);await A.salvar();const f=form();
  assert.deepEqual([f.titulo,f.status,f.concluidoPorId,f.confirmadoPorId,!!f.concluidoEm,!!f.confirmadoEm,f.exec.porId],['Inspeção revista','confirmado','Bia','Caio',true,true,'Bia'],'releitura no meio: '+rele);
  assert.equal(incoerente(f),'');assert.deepEqual(notas(A),[]);A.ctx.render();assert.equal(A.ctx.App.fm.d.status,'confirmado','o editor salvo acompanha a base')}
});

test('R01-VELHA 9 · formulário: título que as duas mudaram, com releitura no meio, entra com aviso; quem concluiu com a tela velha não apaga a devolução calado',async()=>{
 const X=await comForm(),{A,B,form,rascunho,salva}=X;rascunho(A,{titulo:'Da Ana'});rascunho(B,{titulo:'Da Bia'});salva(B);await B.salvar();await A.S.reload();await A.quieto();salva(A);await A.salvar();
 assert.equal(form().titulo,'Da Ana');assert.deepEqual(notas(A).map(n=>[n.t,n.g]),[['entra','titulo']]);assert.match(notas(A)[0].txt,/título: “Da Ana” .*“Da Bia”, de Bia/);
 const Y=await comForm();Y.A.ctx.fmStatus('concluido','');clearTimeout(Y.A.S.t);Y.passa();await Y.status(Y.B,'concluido');await Y.status(Y.B,'devolvido');await Y.A.salvar();const f=Y.form();
 assert.equal(incoerente(f),'');assert.equal(f.devolucoes.length,1);assert.ok(notas(Y.A).some(n=>n.g==='status'&&/Concluído/.test(n.txt)&&/Aberto/.test(n.txt)),JSON.stringify(notas(Y.A)));
});

test('R01-VELHA 10 · registro de fábrica sem linha na base: o visto é o valor padrão da tela (SEG-01 e a área preparo)',async()=>{
 const{P,A,B}=await duas(),i0=vm.runInContext("CIL_SEMENTE.itens.find(i=>i.id==='SEG-01')",A.ctx),fa=vm.runInContext('velhaFoto()',A.ctx);
 B.commit({k:'cil',t:'item',it:{id:'SEG-01',min:12}});B.commit({k:'area',it:{id:'preparo',nome:'Preparo novo'}});await B.salvar();
 A.S.commit({k:'cil',t:'item',it:{id:'SEG-01',min:i0.min,crit:'Critério da Ana'}},{silencio:true,foto:fa});A.S.commit({k:'area',it:{id:'preparo',nome:'Preparação e aplicação',pts:['1','2']}},{silencio:true,foto:fa});clearTimeout(A.S.t);await A.salvar();
 const x=P.base().cil.itens.find(i=>i.id==='SEG-01'),a=P.base().areas.find(i=>i.id==='preparo');assert.deepEqual([x.min,x.crit],[12,'Critério da Ana']);assert.deepEqual([a.nome,a.pts],['Preparo novo',['1','2']]);assert.deepEqual(notas(A),[]);
});

test('R01-VELHA 11 · campo que a pessoa não mudou vai junto no formulário e não desfaz o de outra estação, sem aviso',async()=>{
 const{P,A,B}=await duas();A.commit({k:'chk',it:{id:'CK1',titulo:'Gel',frequencia:'turno',ativo:true}});await A.salvar();await B.abrir();
 B.commit({k:'chk',it:{id:'CK1',titulo:'Gel',frequencia:'semana',ativo:true}});await B.salvar();A.S.commit({k:'chk',it:{id:'CK1',titulo:'Nível de gel',frequencia:'turno',ativo:true}},{silencio:true,foto:vm.runInContext("velhaFoto('CK1')",A.ctx)});clearTimeout(A.S.t);await A.salvar();
 const c=P.base().checklists.find(x=>x.id==='CK1');assert.deepEqual([c.titulo,c.frequencia],['Nível de gel','semana']);assert.deepEqual(notas(A),[]);
});

test('R01-VELHA 12 · a faixa fala com os nomes da tela; a alteração de área não guarda todos os Colocar da auditoria',async()=>{
 const{A}=await duas(),r=s=>vm.runInContext(s,A.ctx);
 for(const[k,F]of[['form',['titulo','tipo','rec','freq','area','ponto','pontos','equipamento','equipamentos','emissor','emissao','prazo','turno','resp','conf','obs','porPag','tarefas','fotos','status','exec','desvio','devolucoes']],['cil.item',['cat','o','como','crit','resp','min','nivel','gmp','ativo','equip','equipCod','sub','area','freq','vezes','periodo','freqTxt','diaSemana','evento','criticidade','efetividade','pessoas','req','parada','essencial','est']],['cil.cl',['parametro','unidade','nominal','min','max','nivel','ativo']],['cil.cat',['nome','ordem','ativo']],['cil.val',['componente','local','inicio','validade','obs','ativo']],['cil.auto',['data','ciclo','carga','indicador','validade','obs','executor']],['posto',['pessoas','area','ponto','nota','posicao']],['chk',['titulo','ponto','posto','frequencia','ativo']],['modelo',['nome','tipo','freq','prazoDias','equipCod','pontoId','tarefas','ativo']]])
  for(const g of F){const t=r(`velhaCampo({k:'${k}'},'${g}')`);assert.ok(t!=='outro campo','sem nome: '+k+'.'+g);if(!['nome','tipo','ponto','posto','pontos','equipamento','equipamentos','prazo','turno','obs','tarefas','fotos','status','evento','criticidade','efetividade','pessoas','parametro','unidade','nominal','componente','local','validade','carga','ordem','executor'].includes(g))assert.notEqual(t,g,k+'.'+g)}
 const diz=(g,v)=>{A.ctx.v=v;return r(`velhaValor({},'${g}',v,{k:'form'})`)};
 assert.equal(diz('exec',{exec:{aval:{a:'ok',b:'nc'},pend:'falta peça'}}),'2 itens avaliados (1 não conforme), pendência “falta peça”');assert.equal(diz('desvio',{desvio:{acao:'trocar vedação',plano:'AC-7'}}),'ação “trocar vedação”, plano “AC-7”');
 /* OBS-DUAS: o texto livre que saiu da base só fica neste aviso: vai inteiro */
 const longo='Observação fictícia '.repeat(20).trim();assert.ok(diz('obs',{obs:longo}).includes(longo));assert.ok(diz('exec',{exec:{pend:longo}}).includes(longo));assert.ok(diz('titulo',{titulo:longo}).length<100);
 assert.equal(diz('pessoas',{pessoas:{T1:'Ana',T2:''}}),'T1: Ana');assert.equal(diz('min',{min:12}),'“12”');
 r("Store.data.auditoria=Array.from({length:5000},(_,i)=>({em:'2026-12-23T09:00:00.000Z',por:'x',k:'local',id:'op'+i,ref:'pt'+i}))");
 const n=r("JSON.stringify(velhaViu({k:'area',it:{id:'preparo',pts:['1','pt7']}},Store.data,[])).length");assert.ok(n<2000,'_viu de área com '+n+' caracteres');
});

test('R01-VELHA 13 · uma estação só, título em rascunho: avaliar, salvar, desmarcar, salvar; NC, OK, NC; pendência apagada: a base fica com o que a tela mostra',async()=>{
 const{A,form,rascunho}=await comForm(),e=A,fm=()=>e.ctx.App.fm,x=()=>form().exec||{};rascunho(A,{titulo:'Em rascunho'});
 const avalia=async(v,pend)=>{const d=fm().d;d.exec={...(d.exec||{}),aval:{...((d.exec||{}).aval||{}),i1:v},...(pend===undefined?{}:{pend})};if(e.ctx.velhaToque)e.ctx.velhaToque(fm().foto,'exec');fm().execSujo=false;e.ctx.fmGravarExec('Avaliação salva');clearTimeout(e.S.t);await e.salvar();
  assert.equal(fm().d.titulo,'Em rascunho');assert.equal((x().aval||{}).i1||'',v,'avaliação na base: '+(v||'desmarcada'));if(pend!==undefined)assert.equal(x().pend||'',pend)};
 for(const v of['ok','','nc','ok','nc',''])await avalia(v);await avalia('ok','falta peça');await avalia('ok','');assert.deepEqual(notas(A),[]);assert.equal(form().titulo,'Inspeção','o rascunho não foi salvo');
});

test('R01-VELHA 14 · A lê o y de B e volta para x: x é gravado, sem aviso (a pessoa viu o y); tocado e devolvido ao valor de antes sem ler o y entra com aviso',async()=>{
 for(const rele of[true,false]){const{P,A,B}=await duas();A.commit({k:'posto',it:{id:'OP1-A',nota:'x',area:'G0'}});await A.salvar();await B.abrir();const foto=a=>{A.ctx.a=a;return vm.runInContext("velhaFoto('OP1-A',a)",A.ctx)};
  let F=foto();A.ctx.velhaToque(F,'area');B.commit({k:'posto',it:{id:'OP1-A',nota:'y'}});await B.salvar();if(!rele)A.ctx.velhaToque(F,'nota');await A.S.reload();await A.quieto();F=foto(F);if(rele)A.ctx.velhaToque(F,'nota');
  A.S.commit({k:'posto',it:{id:'OP1-A',nota:'x',area:'G1'}},{silencio:true,foto:F});clearTimeout(A.S.t);await A.salvar();const p=P.base().postos.find(x=>x.id==='OP1-A');
  assert.deepEqual([p.nota,p.area],['x','G1'],'leu o y: '+rele);assert.deepEqual(notas(A).map(n=>[n.t,n.g]),rele?[]:[['entra','nota']])}
});

test('R01-VELHA 15 · salvar pelo editor sem tocar em nada não grava; tocar grava, mesmo com o valor de antes',async()=>{
 const{A}=await duas();A.commit({k:'posto',it:{id:'OP1-A',nota:'x'}});await A.salvar();const F=vm.runInContext("velhaFoto('OP1-A')",A.ctx),op=()=>({k:'posto',it:{id:'OP1-A',nota:'x'}});
 A.S.commit(op(),{silencio:true,foto:F});assert.equal(A.S.queue.length,0);A.ctx.velhaToque(F,'nota');A.S.commit(op(),{silencio:true,foto:F});assert.equal(A.S.queue.length,1);A.S.commit(op(),{silencio:true,foto:F});assert.equal(A.S.queue.length,1,'gravado, deixa de estar tocado');clearTimeout(A.S.t);
});

const NF=+(process.env.FORM_PROP_N||200),relatoE=(s,R)=>`semente ${s}${R.qual?' ('+R.qual+')':''}\n${R.log.join('\n')}\n--- ${R.err.join('\n')}`;
test(`R01-VELHA 16 · formulário A4 com rascunho aberto, 1 a 3 estações: ${NF} sequências; "salvo" na tela é o que está na fila, status com quem e quando, nada velho nem perdido calado`,async()=>{
 let nt=0,uma=0;for(let s=1;s<=NF;s++){const R=await sequenciaForm(s);nt+=R.notas.flat().length;uma+=R.nE===1;if(R.err.length)assert.fail(relatoE(s,R))}
 assert.ok(nt>0&&uma>0,'houve conflito, e sequências de uma estação só');
});
test(`R01-VELHA 17 · posto, área, checklist, item e tabela do catálogo: ${NF} sequências de 1 e 2 estações, com valores que vão e voltam e releitura no meio`,async()=>{
 const q=new Set();let nt=0;for(let s=1;s<=NF;s++){const R=await sequenciaEditor(s);q.add(R.qual);nt+=R.notas.flat().length;if(R.err.length)assert.fail(relatoE(s,R))}
 assert.equal(q.size,5);assert.ok(nt>0);
});

/* FILA-RECOLHE-ABERTA (25/12/2026) · duas abas (A e B) do mesmo navegador e a estação C, com relógio adiantado, certo ou atrasado, mexem no mesmo ponto. A aba A fecha com a
   fila dela por gravar e a B a recolhe. O que a A via viaja com a alteração: a de C que a vencedora não tinha visto só sai da base com aviso, e o valor que fica é o da última
   alteração, ou há aviso. Nenhuma alteração entra duas vezes nem some calada */
const recolheN=+(process.env.FILA_RECOLHE_N||300);
async function recolhe(s,passos,ordemErrada){const r=prng(s),P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},rc={t:rel.t+[0,-6e5,6e5][Math.floor(r()*3)]},A=estacao('Ana',P,rel,prng(s+1)),B=estacao('Ana',P,rel,prng(s+2),A),C=estacao('Bia',P,rc,prng(s+3)),eds=[],log=[];
 for(const E of[A,B,C]){await E.abrir();await E.salvar()}await A.S.reload();await B.S.reload();
 const campo=['nome','pos'],le=(D,f)=>{const p=(D.pontos||[]).find(x=>x.id==='1')||{};return f==='nome'?p.nome:p.x},anda=()=>{const d=500+Math.floor(r()*4000);rel.t+=d;rc.t+=d};
 const edita=E=>{anda();const f=campo[r()<.6?0:1],n=eds.length+1,v=f==='nome'?'Nome '+n:10+n,viu=new Set((E.S.data.auditoria||[]).map(a=>a.id));
  for(const o of E.S.queue)viu.add(o.id);E.commit({k:'ponto',it:f==='nome'?{id:'1',nome:v}:{id:'1',x:v,y:20}});const id=E.S.queue.at(-1).id;eds.push({E,f,v,id,viu});log.push((E===A?'A':E===B?'B':'C')+' '+f+'='+v)};
 for(let i=0;i<passos;i++){const x=r();if(x<.3)edita(A);else if(x<.55)edita(B);else if(x<.75){await C.S.reload();edita(C);await C.salvar();log.push('C grava')}else if(x<.85){await B.salvar();log.push('B grava')}else{const E=r()<.5?A:B;await E.S.reload();await E.quieto();log.push((E===A?'A':'B')+' lê')}}
 anda();const na=A.S.queue.length;await A.quieto();for(const f of A.sai)f();A.vivo.v=false;log.push('A fecha com '+na);
 const antes=B.S.queue.length;assert.equal(await B.S.colher(),true);for(let i=0;i<3;i++){await B.salvar();await C.S.reload();await C.salvar()}
 const b=P.base(),err=[],notas0=[...notas(B),...notas(C)];if(B.S.queue.length)err.push('fila não esvaziou');
 for(const f of campo){const L=eds.filter(e=>e.f===f),tem=notas0.some(n=>n.k==='ponto'&&n.g===(f==='nome'?'nome':'posicao'));if(!L.length)continue;const v=le(b,f),w=L.find(e=>e.v===v);if(!w){err.push(f+': valor '+v+' não é de ninguém');continue}
  if(w.E!==C&&L.slice(L.indexOf(w)+1).some(e=>e.E!==C&&(b.auditoria||[]).some(a=>a.id===e.id)))err.push(f+': ficou '+v+', e este navegador fez outra depois');   /* entre as abas daqui a ordem é conhecida: nem com aviso a mais velha fica sobre a que foi gravada */
  if(w!==L.at(-1)&&!tem)err.push(f+': ficou '+v+', e não o último ('+L.at(-1).v+'), sem aviso');
  for(const e of L)if(e!==w&&e.E===C&&w.E!==C&&!w.viu.has(e.id)&&L.indexOf(e)<L.indexOf(w)&&!L.some(x=>x!==w&&x!==e&&w.viu.has(x.id)&&x.viu.has(e.id))&&!tem)err.push(f+': '+v+' cobriu '+e.v+' de C, que não tinha visto, sem aviso')}
 for(const e of eds){const n=(b.auditoria||[]).filter(a=>a.id===e.id).length;if(n>1)err.push(e.v+' na auditoria '+n+' vezes');if(!n&&!notas0.some(x=>x.op===e.id||x.k==='ponto'&&x.g===(e.f==='nome'?'nome':'posicao')))err.push(e.v+' sumiu calada')}
 return{err,log,na,antes}}
test(`fila recolhida: ${recolheN} sequências de duas abas e outra estação no mesmo ponto`,async()=>{let com=0,junto=0;
 for(let k=0;k<recolheN;k++){const s=20261225+k*7,R=await recolhe(s,3+k%8);if(R.na){com++;if(R.antes)junto++}if(R.err.length)assert.fail('semente '+s+'\n'+R.log.join('\n')+'\n--- '+R.err.join('\n--- '))}
 assert.ok(com>recolheN/3&&junto>recolheN/8,'o sorteio recolhe de verdade: '+com+', '+junto)});
test('fila recolhida: o que só a aba aberta tinha visto de outra estação não conta como visto pela aba que fechou, com o relógio de lá certo ou adiantado',async()=>{
 for(const dif of[0,6e5]){const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},rc={t:rel.t+dif},A=estacao('Ana',P,rel,prng(21)),B=estacao('Ana',P,rel,prng(22),A),C=estacao('Bia',P,rc,prng(23)),anda=()=>{rel.t+=2000;rc.t+=2000},nome=n=>({k:'ponto',it:{id:'1',nome:n}});
  for(const E of[A,B,C]){await E.abrir();await E.salvar()}await A.S.reload();await B.S.reload();
  anda();await C.S.reload();C.commit(nome('de Bia'));await C.salvar();   /* a aba A não relê; a B relê e altera; depois a A altera por último e fecha */
  await B.S.reload();anda();B.commit(nome('da aba B'));anda();A.commit(nome('da aba A'));await A.quieto();for(const f of A.sai)f();A.vivo.v=false;
  await B.S.colher();await B.salvar();assert.equal(P.base().pontos.find(p=>p.id==='1').nome,'da aba A');assert.equal(B.S.queue.length,0);
  const N=notas(B);assert.equal(N.length,1,'um aviso, relógio +'+dif/6e4+' min');assert.match(N[0].txt,/da aba A.*entra no lugar de.*de Bia/);}
});
test('duas abas abertas: a alteração mais velha, gravada depois, não volta o campo por haver outra ainda mais antiga entre as não vistas, em outro campo',async()=>{
 const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('Ana',P,rel,prng(31)),B=estacao('Ana',P,rel,prng(32),A),faz=(E,it)=>{rel.t+=2000;E.commit({k:'ponto',it:{id:'1',...it}})};
 for(const E of[A,B]){await E.abrir();await E.salvar()}await A.S.reload();faz(B,{x:33,y:20});faz(A,{nome:'velho'});faz(B,{nome:'novo'});await B.salvar();await A.salvar();
 assert.equal(P.base().pontos.find(p=>p.id==='1').nome,'novo');const N=notas(A);assert.equal(N.length,1);assert.match(N[0].txt,/velho.*não foi gravado/);
});
/* o _aba muda no F5: as alterações de antes dele, que a nova já tinha visto, continuam valendo para o que a pessoa via (o ponto que ela tirou da área não volta) */
test('fila recolhida: semente 20263309, F5 no meio e cópia por cima, nas duas variantes',async()=>{
 for(const revLida of [false,true]){const R=await sequencia(20263309,{revLida});assert.equal(R.err.length,0,relato('semente 20263309'+(revLida?' (rev lida + 1)':''),R))}
});

/* LINHA-COLOCAR-VOLTA (25/12/2026): dois Colocar do mesmo equipamento, do mesmo navegador. Vale o último; o outro ponto fica no mapa com o que foi feito nele, e o aviso diz quem colocou */
test('LINHA-COLOCAR-VOLTA: semente 4924, nas duas variantes da cópia por cima',async()=>{
 for(const revLida of [false,true]){const R=await sequencia(4924,{revLida});assert.equal(R.err.length,0,relato('semente 4924'+(revLida?' (rev lida + 1)':''),R))}
});
const coloca=(E,rel,id,q)=>{rel.t+=2000;E.commit({k:'local',it:{id},ponto:{id,x:20,y:20,fluxo:'comum',tipo:'equipamento',equipamentos:[]},rotulo:'Equipamento',area:null,registro:null,viaSobre:1,soSemLocal:q});E.commit({k:'vinculo',cod:q,ponto:id,seLivre:true,viaSobre:1})};
const eqDe=(P,id)=>(P.base().pontos.find(p=>p.id===id)||{equipamentos:null}).equipamentos;
test('LINHA-COLOCAR-VOLTA: duas abas colocam o mesmo equipamento; vale a última, em qualquer ordem de gravação, e nada feito no outro ponto some',async()=>{
 for(const ordem of ['AB','BA','fila']){const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('Ana',P,rel,prng(41)),B=estacao('Ana',P,rel,prng(42),A);for(const E of[A,B]){await E.abrir();await E.salvar()}await A.S.reload();
  coloca(A,rel,'pt-velho','X01');rel.t+=2000;A.commit({k:'ponto',it:{id:'pt-velho',nome:'Nome dado'}});coloca(B,rel,'pt-novo','X01');
  if(ordem==='fila'){await A.quieto();for(const f of A.sai)f();A.vivo.v=false;await B.S.colher();await B.salvar()}else for(const E of ordem==='AB'?[A,B]:[B,A])await E.salvar();
  const v=P.base().pontos.find(p=>p.id==='pt-velho');assert.ok(v,ordem+': o ponto mais velho está na base');assert.deepEqual([v.nome,v.equipamentos,eqDe(P,'pt-novo')],['Nome dado',[],['X01']],ordem);
  const av=[...A.avisos,...B.avisos].filter(a=>/^X01/.test(a));assert.equal(av.length,1,ordem+': '+av.join(' | '));assert.match(av[0],/fica no Ponto .*colocado por você depois.*continua no mapa sem ele/);assert.doesNotMatch(av[0],/[Oo]utra estação/);}
});
test('LINHA-COLOCAR-VOLTA: o Colocar de outra estação continua valendo, e o aviso diz de quem é',async()=>{
 const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('Ana',P,rel,prng(43)),C=estacao('Bia',P,rel,prng(44));for(const E of[A,C]){await E.abrir();await E.salvar()}await A.S.reload();
 coloca(C,rel,'pt-bia','X01');coloca(A,rel,'pt-ana','X01');await C.salvar();await A.salvar();assert.deepEqual([eqDe(P,'pt-bia'),eqDe(P,'pt-ana')],[['X01'],null]);assert.ok(A.avisos.some(a=>/X01: Colocar no mapa não gravado\. Outra estação \(Bia\) já tinha colocado/.test(a)),A.avisos.join(' | '));
});

/* P3-b (25/12/2026): duas abas alteram o mesmo campo no mesmo instante e recebem o mesmo número de ordem. O desempate é um só, e a coberta aparece na faixa, uma vez */
test('empate de duas abas no mesmo instante: a mesma alteração vale em qualquer ordem de gravação, e a outra aparece no aviso',async()=>{
 for(let k=0;k<12;k++){for(const modo of ['fila','AB','BA']){const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('Ana',P,rel,prng(60+k)),B=estacao('Ana',P,rel,prng(160+k),A);for(const E of[A,B]){await E.abrir();await E.salvar()}await A.S.reload();
   rel.t+=5000;const s0=A.ls.getItem('ls.linha.seq');A.commit({k:'ponto',it:{id:'1',nome:'da A'}});if(s0==null)A.ls.removeItem('ls.linha.seq');else A.ls.setItem('ls.linha.seq',s0);B.commit({k:'ponto',it:{id:'1',nome:'da B'}});
   const[a,b]=[A,B].map(E=>E.S.queue.at(-1));assert.equal(a._seq,b._seq,'empate');
   if(modo==='fila'){await A.quieto();for(const f of A.sai)f();A.vivo.v=false;await B.S.colher();await B.salvar();await B.salvar()}else for(const E of modo==='AB'?[A,B,A]:[B,A,B])await E.salvar();
   const v=P.base().pontos.find(p=>p.id==='1').nome,N=notas(B),perdeu=v==='da A'?'da B':'da A';assert.equal(v,a.qid>b.qid?'da A':'da B',modo+': o desempate decide');assert.equal(N.length,1,modo+': um aviso; '+JSON.stringify(N));assert.ok(N[0].txt.includes(v)&&N[0].txt.includes(perdeu),N[0].txt);assert.equal(B.S.queue.length,0)}
 }
});

/* DEVOLVIDO pelo juiz (25/12/2026): "é meu" só com a prova da base. Outra estação vincula e desvincula o mesmo equipamento, inclusive no ponto em que ele já esteve */
for(const revLida of [false,true])test(`fila da Linha 360°, outra estação vincula e desvincula o mesmo equipamento${revLida?' (rev lida + 1)':''}: ${N} sequências (semente ${SEED})`,async()=>{
 for(let k=0;k<N;k++){const s=SEED+k,op={mexe:true,revLida},R=await sequencia(s,op);if(R.err.length){const m=await menor(s,40,null,op),R2=await sequencia(s,{...op,roteiro:m});assert.fail(relato(`semente ${s}, mexe (${R.nE} estações); sequência mínima: ${m.length} ações`,R2))}}
});
const tresAbas=async()=>{const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('Ana',P,rel,prng(71)),B=estacao('Ana',P,rel,prng(72),A),D=estacao('Ana',P,rel,prng(73),A),C=estacao('Bia',P,rel,prng(74));for(const E of[A,B,D,C]){await E.abrir();await E.salvar()}await A.S.reload();return{P,rel,A,B,D,C}};
const vincula=(E,rel,q,p,de)=>{rel.t+=2000;E.commit({k:'vinculo',cod:q,ponto:p,...(de?{de}:{})})},fecha=async E=>{await E.quieto();for(const f of E.sai)f();E.vivo.v=false},dosX=E=>E.avisos.filter(a=>/^X01/.test(a));
const recusado=/^X01: Colocar no mapa não gravado\. Outra estação \(Bia\) já tinha colocado no Ponto/;
test('LINHA-COLOCAR-VOLTA: o Colocar nunca tira o equipamento de onde outra estação o pôs, mesmo num ponto em que este navegador já o tinha posto',async()=>{
 {const{P,rel,A,B,C}=await tresAbas();vincula(A,rel,'X01','3');await A.salvar();vincula(A,rel,'X01',null,'3');await A.salvar();await B.S.reload();await C.S.reload();vincula(C,rel,'X01','3');await C.salvar();
  for(const E of[A,B]){coloca(E,rel,'pt-'+(E===A?'a':'b'),'X01');await E.salvar();assert.deepEqual([eqDe(P,'3'),eqDe(P,'pt-a'),eqDe(P,'pt-b')],[['X01'],null,null]);assert.equal(dosX(E).length,1);assert.match(dosX(E)[0],recusado)}}
 {const{P,rel,A,B,C}=await tresAbas();coloca(A,rel,'pt-a','X01');await A.salvar();await C.S.reload();vincula(C,rel,'X01','5');await C.salvar();coloca(B,rel,'pt-b','X01');vincula(C,rel,'X01','pt-a');await C.salvar();await B.salvar();   /* Bia devolve ao ponto entre os dois Colocar */
  assert.deepEqual([eqDe(P,'pt-a'),eqDe(P,'pt-b')],[['X01'],null]);assert.match(dosX(B)[0],recusado)}
});
test('LINHA-COLOCAR-VOLTA: a prova é desta pasta; sem a linha na auditoria, ou confirmada em outra pasta, vale a recusa',async()=>{
 const{P,rel,A}=await tresAbas();vincula(A,rel,'X01','3');await A.salvar();const ctx=A.ctx,meu=()=>vm.runInContext('colocouMeu',ctx)(P.base(),'X01','3');await A.S.perdidas(P.base());assert.ok(meu(),'com a prova é deste navegador');
 const o=A.S.origem;A.S.origem='outra-pasta';assert.equal(meu(),null,'outra pasta');A.S.origem=o;const b=P.base();b.auditoria=b.auditoria.filter(a=>a.ref!=='X01');assert.equal(vm.runInContext('colocouMeu',ctx)(b,'X01','3'),null,'auditoria sem a linha');
});
test('LINHA-COLOCAR-VOLTA: três Colocar numa leva, os dois pontos vazios são avisados; o nome é de quem pôs, não de quem gravou sugestão sem efeito; passadas 24 h, a própria aba não é "outra estação"',async()=>{
 {const{P,rel,A,B,D}=await tresAbas();coloca(A,rel,'p1','X01');coloca(B,rel,'p2','X01');coloca(D,rel,'p3','X01');await fecha(A);await fecha(B);await D.S.colher();await D.salvar();
  assert.deepEqual([eqDe(P,'p1'),eqDe(P,'p2'),eqDe(P,'p3')],[[],[],['X01']]);const n=id=>P.base().pontos.find(p=>p.id===id).numero,av=dosX(D);assert.equal(av.length,2);for(const id of['p1','p2'])assert.ok(av.some(a=>a.includes('O Ponto '+n(id)+',')&&a.includes('fica no Ponto '+n('p3'))),av.join(' | '))}
 {const{P,rel,A,D,C}=await tresAbas(),K=estacao('Caio',P,rel,prng(75));await K.abrir();vincula(C,rel,'X01','3');await C.salvar();coloca(K,rel,'pt-k','X01');A.commit({k:'vinculo',cod:'X01',ponto:'4',seLivre:true});await A.salvar();await K.salvar();assert.deepEqual([eqDe(P,'3'),eqDe(P,'pt-k')],[['X01'],null]);assert.match(dosX(K)[0],recusado)}
 {const{P,rel,A,B}=await tresAbas();coloca(A,rel,'p1','X01');await A.salvar();coloca(B,rel,'p2','X01');rel.t+=25*36e5;await B.salvar();assert.deepEqual([eqDe(P,'p1'),eqDe(P,'p2')],[['X01'],null]);assert.match(dosX(B)[0],/não gravado\. Já estava no Ponto \d+, colocado por Ana/);assert.doesNotMatch(dosX(B)[0],/[Oo]utra estação/)}
});
test('LINHA-COLOCAR-VOLTA: dois Colocar no mesmo instante: o mesmo vence em qualquer ordem de gravação, com um aviso; já sendo de outra estação, os dois são recusados',async()=>{
 for(let k=0;k<10;k++)for(const modo of['AB','BA','fila','Bia']){const P=pasta(),rel={t:Date.parse('2026-12-23T10:00:00Z')},A=estacao('Ana',P,rel,prng(200+k)),B=estacao('Ana',P,rel,prng(300+k),A),C=estacao('Bia',P,rel,prng(400+k));for(const E of[A,B,C]){await E.abrir();await E.salvar()}await A.S.reload();
  if(modo==='Bia'){vincula(C,rel,'X01','5');await C.salvar()}const s0=A.ls.getItem('ls.linha.seq');coloca(A,rel,'p1','X01');rel.t-=2000;if(s0==null)A.ls.removeItem('ls.linha.seq');else A.ls.setItem('ls.linha.seq',s0);coloca(B,rel,'p2','X01');
  const[a,b]=[A,B].map(E=>E.S.queue[0]);assert.equal(a._seq,b._seq,'empate');if(modo==='AB'||modo==='BA')for(const c of modo)await(c==='A'?A:B).salvar();else{await fecha(A);await B.S.colher();await B.salvar()}
  if(modo==='Bia'){assert.deepEqual([eqDe(P,'5'),eqDe(P,'p1'),eqDe(P,'p2')],[['X01'],null,null]);assert.equal(notas(B).length,0,'nenhum "entra no lugar" de quem não entrou');continue}
  const[v,p]=a.qid>b.qid?['p1','p2']:['p2','p1'];assert.deepEqual([eqDe(P,v),eqDe(P,p)],[['X01'],[]],modo+' '+k);const av=[...(modo==='fila'?[]:dosX(A)),...dosX(B)];assert.equal(av.length,1,modo+': '+av.join(' | '))}
});
test('vincular e desvincular o mesmo equipamento na mesma leva não tira calado o que outra estação vinculou',async()=>{
 const{P,rel,A,C}=await tresAbas();vincula(C,rel,'X01','6');await C.salvar();vincula(A,rel,'X01','2');vincula(A,rel,'X01',null,'2');await A.salvar();assert.ok((eqDe(P,'6')||[]).includes('X01')||notas(A).some(n=>n.k==='vinculo'&&n.id==='X01'),'some calado');
 {const{P,rel,A,C}=await tresAbas();vincula(A,rel,'X01','2');await A.salvar();await C.S.reload();vincula(C,rel,'X01','2');await C.salvar();vincula(A,rel,'X01',null,'2');coloca(A,rel,'pt-a','X01');await A.salvar();   /* desvincula e coloca, sem ver o de Bia */
  assert.ok((eqDe(P,'2')||[]).includes('X01')||notas(A).some(n=>n.k==='vinculo'&&n.id==='X01'),'desvincular e colocar: some calado')}
});

/* LINHA-COLOCAR-ORDEM e LINHA-SEM-EFEITO (25/12/2026): o vínculo que não mudou nada (o equipamento já estava lá, ou já não estava) vai para a auditoria como "sem efeito" e não prova de quem é o lugar */
const detX=P=>P.base().auditoria.filter(a=>a.k==='vinculo'&&a.ref==='X01').map(a=>[a.por,a.det||'']),barrado=/não foi gravado\. Vale Ponto 3, de Bia|Outra estação \(Bia\) já tinha colocado/;
test('LINHA-COLOCAR-ORDEM: outra estação pôs o equipamento no mesmo ponto depois; a gravação atrasada da outra aba não dá ao Colocar o direito de tirá-lo, nem com a auditoria esvaziada',async()=>{
 for(const vazia of[false,true]){const{P,rel,A,B,C}=await tresAbas();vincula(A,rel,'X01','3');coloca(B,rel,'pt-b','X01');vincula(C,rel,'X01','3');await C.salvar();
  if(vazia){const b=P.base();b.auditoria=b.auditoria.filter(a=>a.ref!=='X01');P.gravar(b)}
  await A.salvar();await B.salvar();assert.deepEqual([eqDe(P,'3'),eqDe(P,'pt-b')],[['X01'],null],'auditoria esvaziada: '+vazia);assert.equal(dosX(B).length,1);assert.match(dosX(B)[0],vazia?/^X01: Colocar no mapa não gravado/:recusado);assert.deepEqual(detX(P).at(-1),['Ana','já estava nesse ponto'])}
 /* na mesma leva: a aba B recolhe a fila da A */
 {const{P,rel,A,B,C}=await tresAbas();vincula(A,rel,'X01','3');coloca(B,rel,'pt-b','X01');vincula(C,rel,'X01','3');await C.salvar();await fecha(A);await B.S.colher();await B.salvar();assert.deepEqual([eqDe(P,'3'),eqDe(P,'pt-b')],[['X01'],null]);assert.match(dosX(B)[0],barrado)}
 /* Bia confirma o ponto em que a Ana já o tinha posto: passa a ser também dela */
 {const{P,rel,A,B,C}=await tresAbas();vincula(A,rel,'X01','3');coloca(B,rel,'pt-b','X01');vincula(C,rel,'X01','3');await A.salvar();await C.salvar();await B.salvar();assert.deepEqual([eqDe(P,'3'),eqDe(P,'pt-b')],[['X01'],null]);assert.match(dosX(B)[0],barrado)}
 /* sem ninguém no meio, vale o Colocar, feito por último */
 {const{P,rel,A,B}=await tresAbas();vincula(A,rel,'X01','3');coloca(B,rel,'pt-b','X01');await A.salvar();await B.salvar();assert.deepEqual([eqDe(P,'3'),eqDe(P,'pt-b')],[[],['X01']])}
});
test('LINHA-SEM-EFEITO: desvincular o que já não estava lá fica "sem efeito", e a recusa cita quem pôs o equipamento',async()=>{
 const{P,rel,A,C}=await tresAbas(),K=estacao('Caio',P,rel,prng(76));await K.abrir();vincula(A,rel,'X01','2');await A.salvar();await C.S.reload();vincula(C,rel,'X01','5');await C.salvar();
 vincula(A,rel,'X01',null,'2');await A.salvar();assert.deepEqual(eqDe(P,'5'),['X01']);assert.deepEqual(detX(P),[['Ana',''],['Bia',''],['Ana','sem efeito']]);
 coloca(K,rel,'pt-k','X01');await K.salvar();assert.match(dosX(K)[0],recusado);
 vincula(C,rel,'X01',null,'5');await C.salvar();assert.deepEqual([eqDe(P,'5'),detX(P).at(-1)],[[],['Bia','']],'desvincular de verdade não leva a marca');
});

/* EQ-ARV-02 (25/12/2026): ponto ou área que outra estação desativou enquanto a alteração esperava na fila */
test('EQ-ARV-02: nome e fluxo de ponto desativado, e contorno de área desativada, gravam com aviso; vínculo e contorno de ponto recusados não ficam na auditoria como feitos',async()=>{
 const aud=(P,k,ref)=>P.base().auditoria.filter(a=>a.k===k&&String(a.ref)===ref).map(a=>a.det||''),des=(E,k,id)=>E.commit({k,it:{id,ativo:false}}),av=(E,re)=>E.avisos.filter(a=>re.test(a));
 {const{P,A,C}=await tresAbas();A.commit({k:'ponto',it:{id:'3',nome:'Novo nome'}});A.commit({k:'ponto',it:{id:'3',fluxo:'vidro'}});A.commit({k:'area',it:{id:'preparo',pol:'1,1 9,1 9,9'}});A.commit({k:'vinculo',cod:'X01',ponto:'3'});A.commit({k:'ponto',it:{id:'2',nome:'Dois'}});
  des(C,'ponto','3');des(C,'area','preparo');await C.salvar();await A.salvar();assert.equal(A.S.queue.length,0);
  const p=P.base().pontos.find(x=>x.id==='3');assert.deepEqual([p.nome,p.fluxo,p.ativo],['Novo nome','vidro',false]);
  assert.equal(av(A,/^Ponto 3 está desativado/).length,1,A.avisos.join(' | '));assert.equal(av(A,/^A área “.+” está desativada/).length,1,A.avisos.join(' | '));assert.equal(av(A,/^Ponto 2/).length,0);
  assert.deepEqual(aud(P,'vinculo','X01'),['não gravado: ponto desativado'])}
 {const{P,A,C}=await tresAbas();A.commit({k:'ponto',it:{id:'3',pol:'1,1 9,1 9,9'}});des(C,'ponto','3');await C.salvar();await A.salvar();assert.deepEqual(aud(P,'ponto','3'),['','não gravado: ponto desativado']);assert.equal(av(A,/contorno não foi gravado/).length,1)}
 /* o vínculo recusado não fica na lista do alto como "entra no lugar de": desativado antes de esta estação reler, ou depois de ela já ter posto a frase */
 for(const antes of[true,false]){const{P,rel,A,C}=await tresAbas();vincula(C,rel,'X01','5');await C.salvar();vincula(A,rel,'X01','3');if(antes)des(C,'ponto','3');else{await A.S.reload();assert.match(notas(A).map(n=>n.txt).join(),/entra no lugar de/);des(C,'ponto','3')}await C.salvar();if(antes)A.avisos.length=0;await A.salvar();
  assert.deepEqual([eqDe(P,'5'),notas(A)],[['X01'],[]],antes?'antes':'depois');assert.equal(av(A,/desativado: X01 continua no Ponto/).length,1,A.avisos.join(' | '));if(antes)assert.equal(av(A,/entra no lugar/).length,0)}
 /* ponto que volta a valer: o vínculo entra e a frase fica */
 {const{P,rel,A,C}=await tresAbas();vincula(C,rel,'X01','5');des(C,'ponto','3');await C.salvar();A.commit({k:'ponto',it:{id:'3',ativo:true}});vincula(A,rel,'X01','3');await A.salvar();assert.ok((eqDe(P,'3')||[]).includes('X01'));assert.equal(notas(A).filter(n=>n.k==='vinculo'&&/entra no lugar de/.test(n.txt)).length,1)}
 /* quem desativa, ou reativa, sabe: sem aviso */
 {const{P,A,C}=await tresAbas();A.commit({k:'ponto',it:{id:'3',nome:'N'}});des(A,'ponto','3');await A.salvar();assert.deepEqual(av(A,/desativad/),[]);
  await C.S.reload();C.commit({k:'ponto',it:{id:'3',nome:'Voltou'}});C.commit({k:'ponto',it:{id:'3',ativo:true}});await C.salvar();assert.deepEqual(av(C,/desativad/),[]);assert.equal(P.base().pontos.find(x=>x.id==='3').ativo,true)}
});
