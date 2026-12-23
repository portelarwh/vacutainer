// Linha 360° · teste de propriedade da fila (modo sobre, R-01, estações), sem navegador. O código é o do produto: o Store, o applyOp e as
// regras da fila (motor/linha) e a fila durável (vacFila, comum/bases), avaliados em Node com um IndexedDB, um localStorage e uma pasta em
// memória (linha-fila-harness.mjs). PRNG com semente fixa e impressa. Cada sequência mistura colocar, mover, renomear, vincular, dono da foto,
// área e desativar, de 1 a 3 estações; a pessoa perde e ganha "configurar"; base ilegível; outra estação grava por cima (cópia velha); F5 (fila
// durável relida); a página que fecha logo depois de gravar; relógio que anda pouco, com qid fora da ordem no mesmo milissegundo. No fim todos
// podem configurar e gravam até assentar, e a base é comparada com um MODELO SIMPLES: a última alteração de cada registro vale; nenhum ponto
// ativo sem posição; nada some sem aviso nem há aviso falso de recusa; perdidas() === 0 e a fila vazia.
// Os registros de cada estação são só dela (pontos, equipamentos, fotos e área), para o modelo não precisar decidir conflito entre estações.
// FILA_PROP_N=5000 roda mais sequências; FILA_PROP_SEED=<n> começa em outra semente; FILA_PROP_HTML=<arquivo> roda contra outro Plataforma.html.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sequencia,menor,estacao,pasta,prng} from './linha-fila-harness.mjs';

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
