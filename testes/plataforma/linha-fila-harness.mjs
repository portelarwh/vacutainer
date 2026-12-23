// Linha 360° · teste de propriedade da fila (modo sobre, R-01, estações), sem navegador. O código é o do produto: o Store, o applyOp e as
// regras da fila (motor/linha) e a fila durável (vacFila, comum/bases), avaliados em Node com um IndexedDB, um localStorage e uma pasta em
// memória. PRNG com semente fixa e impressa. Cada sequência mistura colocar, mover, renomear, vincular, dono da foto, área e desativar, de 1 a 3
// estações; a pessoa perde e ganha "configurar"; base ilegível; outra estação grava por cima (cópia velha); F5 (fila durável relida); relógio
// que anda pouco, com qid fora da ordem no mesmo milissegundo. No fim todos podem configurar e gravam até assentar, e a base é comparada com
// um MODELO SIMPLES: a última alteração de cada registro vale; nenhum ponto ativo sem posição; perdidas() === 0 e a fila vazia.
// Os registros de cada estação são só dela (pontos, equipamentos, fotos e área), para o modelo não precisar decidir conflito entre estações.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

/* FILA_PROP_HTML: outro Plataforma.html (por exemplo, o de um commit anterior) para mostrar que o teste o reprova */
const app=process.env.FILA_PROP_HTML?helpers.load(process.env.FILA_PROP_HTML):helpers.current(),LINHA=app.text('motor/linha'),BASES=app.text('comum/bases');
/* trecho de nível 0 do bloco: a linha que começa com o prefixo e as seguintes até a próxima declaração de nível 0 */
function trecho(src,prefixo){const L=src.split('\n'),i=L.findIndex(l=>l.startsWith(prefixo));assert.ok(i>=0,'trecho ausente: '+prefixo);
 let j=i+1;while(j<L.length&&(/^[ \t}\])]/.test(L[j])||L[j]===''))j++;return L.slice(i,j).join('\n')+'\n'}
const PEDACOS=['const PONTOS_PADRAO=','const AREAS_PADRAO=','function vazio(','function completar(','function validarBase(','const pontoAlvo=','const pontoNaoNasceu=',
 'const pontoInativo=','function vinculoAplicar(','const refOp=','function applyOp(','const junta=','const numeroPonto=','const temXY=','const pontos=','const P=',
 'const pontoDoEq=','const SOBRE_ESPERA=','function sobreEspera(','function opChaves(','const PONTO_ESPERA=','function esperaPonto(','function sobreEsperam(','const motivoEspera=','function sobreEsperaAviso(','const dependeDoPonto=','function ordenarFila(','function pontoConfere(',
 'const numInativo=','function avisoInativo(','function aplicarLocal(','const cilOpMover=','const Store=','const diaLocal='];
const CODIGO=PEDACOS.filter(p=>LINHA.split('\n').some(l=>l.startsWith(p))).map(p=>trecho(LINHA,p)).join('')+';globalThis.__l={Store,applyOp,junta,PONTOS_PADRAO,AREAS_PADRAO,temXY};';
const FILA=(()=>{const m=BASES.match(/const vacFila = \(\(\) => \{[\s\S]*?\n\}\)\(\);/);assert.ok(m,'vacFila ausente');return m[0]+';globalThis.vacFila=vacFila;'})();

/* ---------- PRNG (mulberry32) ---------- */
const prng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- IndexedDB em memória (o suficiente para a vacFila: open, transaction, put, delete, getAll por faixa, em ordem de chave) ---------- */
/* F5: a página antiga morre. A transação já pedida termina (os dados ficam), mas nenhum retorno chega ao código dela, como no navegador */
function idbMemoria(){const bancos=new Map(),VIVO=()=>({v:true});let vivo=VIVO(),voo=0;   /* voo: pedidos em andamento (para esperar a fila assentar) */
 const IDBKeyRange={bound:(lo,hi)=>({lo,hi})};
 const indexedDB={open(nome){const r={},v2=vivo;voo++;setImmediate(()=>{voo--;if(!v2.v)return;let b=bancos.get(nome),novo=false;if(!b){b={stores:new Map()};bancos.set(nome,b);novo=true}
   const db={objectStoreNames:{contains:n=>b.stores.has(n)},createObjectStore:(n,o)=>{b.stores.set(n,{kp:o.keyPath,m:new Map()})},
    transaction(st){const t={},S=b.stores.get(st),pend=new Set();let feito=false;const v1=v2,fim=()=>setImmediate(()=>{if(!pend.size&&!feito){feito=true;if(v1.v)t.oncomplete&&t.oncomplete()}});
     const pede=f=>{const q={},v0=v2;pend.add(q);voo++;setImmediate(()=>{voo--;q.result=f();pend.delete(q);if(v0.v)q.onsuccess&&q.onsuccess();fim()});return q};
     t.objectStore=()=>({put:v=>pede(()=>{S.m.set(v[S.kp],JSON.parse(JSON.stringify(v)))}),delete:k=>pede(()=>{S.m.delete(k)}),
      getAll:rg=>pede(()=>[...S.m.keys()].filter(k=>!rg||(k>=rg.lo&&k<=rg.hi)).sort().map(k=>JSON.parse(JSON.stringify(S.m.get(k)))))});
     setImmediate(fim);return t}};
   r.result=db;if(novo&&r.onupgradeneeded)r.onupgradeneeded();r.onsuccess&&r.onsuccess()});return r}};
 return{indexedDB,IDBKeyRange,morre:()=>{vivo.v=false;vivo=VIVO()},emVoo:()=>voo}}
function lsMemoria(){const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i]??null,get length(){return m.size}}}

/* ---------- pasta em memória (a base na raiz; backups num subdiretório) ---------- */
function pasta(){const arq=new Map(),subs=new Map(),P={ilegivel:false,escritas:0};
 const dir=(m,raiz)=>({name:'Ficticia',kind:'directory',async queryPermission(){return'granted'},async requestPermission(){return'granted'},
  async getDirectoryHandle(n,o){if(!subs.has(n)){if(!o||!o.create){const e=new Error('ausente');e.name='NotFoundError';throw e}subs.set(n,new Map())}return dir(subs.get(n),false)},
  async getFileHandle(n,o){if(!m.has(n)){if(!o||!o.create){const e=new Error('ausente');e.name='NotFoundError';throw e}m.set(n,'')}
   return{async getFile(){if(raiz&&P.ilegivel){const e=new Error('arquivo em uso');e.name='NotReadableError';throw e}const t=m.get(n);return{size:t.length,text:async()=>t}},
    async createWritable(){let nx='';return{write:async v=>{nx=String(v)},close:async()=>{if(raiz&&P.ilegivel){const e=new Error('arquivo em uso');e.name='NotReadableError';throw e}m.set(n,nx);if(raiz)P.escritas++}}}}}});
 P.dir=dir(arq,true);P.base=()=>{const t=arq.get('linha360-base.json');return t?JSON.parse(t):null};P.gravar=o=>arq.set('linha360-base.json',JSON.stringify(o));return P}

/* ---------- uma estação (navegador): contexto próprio, com IndexedDB e localStorage que sobrevivem ao F5 ---------- */
function estacao(nome,P,relogio,rnd){const E={nome,adm:true,avisos:[],ls:lsMemoria(),...idbMemoria(),ctx:null};
 E.abrir=async()=>{if(E.ctx){for(const f of E.sai||[])f();E.morre();E.vivo.v=false}E.sai=[];const vivo=E.vivo={v:true};let pend=0;   /* F5: a aba antiga sai (pagehide) */
  const agenda=(fn,ms)=>{if(ms>=600)return 0;pend++;const h=setImmediate(()=>{pend--;if(vivo.v)fn()});return h};
  class Relogio extends Date{constructor(...a){super(...(a.length?a:[relogio.t]))}static now(){return relogio.t}}
  const Math2=Object.create(Math);Math2.random=rnd;
  const ctx=vm.createContext({console,JSON,Promise,Set,Map,Array,Object,String,Number,Boolean,Error,RegExp,isFinite,structuredClone,setImmediate,Date:Relogio,Math:Math2,
   localStorage:E.ls,indexedDB:E.indexedDB,IDBKeyRange:E.IDBKeyRange,setTimeout:agenda,clearTimeout:h=>{if(h){clearImmediate(h);pend--}},setInterval:()=>0,addEventListener:(t,f)=>{if(t==='pagehide')E.sai.push(f)},
   LS:{get:(k,d)=>{const v=E.ls.getItem('ls.'+k);return v==null?d:JSON.parse(v)},set:(k,v)=>E.ls.setItem('ls.'+k,JSON.stringify(v)),del:k=>E.ls.removeItem('ls.'+k)},
   APP_VERSION:'teste',PAGE:{id:'linha',baseFile:'linha360-base.json',backupDir:'00. Backups/Linha 360'},
   toast:(m,erro)=>E.avisos.push(String(m)),render:()=>{},topo:()=>{},telaRedesenhar:()=>{},fmSemPerm:()=>{},lerExt:async()=>{},lerPlanta:()=>{},lerFotos:()=>{},fotosEsquecer:()=>{},
   fmPode:fn=>fn==='configurar'?E.adm:true,cilGrava:()=>true,cilSoMover:()=>false,cilPodeMover:()=>true,cilExecConfere:()=>{},cilMovConfere:()=>{},filaDeOutro:()=>null,
   user:()=>E.nome,vacPessoa:{eu:()=>({id:E.nome})},uid:p=>(p||'')+relogio.t.toString(36)+rnd().toString(36).slice(2,7),clone:o=>JSON.parse(JSON.stringify(o)),hoje:()=>'2026-12-23',
   Fotos:{lendo:null,r:1},vacHistoricoAuditoria:{preparar:()=>null,confirmar:()=>{}},calcExports:D=>({exportsVersion:1,geradoEm:new Date(relogio.t).toISOString(),pontos:ctx.__l.junta(D.pontos,ctx.__l.PONTOS_PADRAO).map(p=>({id:p.id,x:p.x,y:p.y,equipamentos:p.equipamentos}))}),
   vacBackupRegistro:{registrar:async()=>{}},bkNome:()=>'bk-'+relogio.t+'.json',vacNaoAchou:e=>e&&e.name==='NotFoundError',vacFormatoBase:()=>'',vacDemo:{publicar:()=>{}},
   vacRaiz:h=>h,IDB:{get:async k=>k==='pasta'?P.dir:null,set:async()=>{}},App:{},brh:String,numeroPonto:p=>p.numero||p.id,
   vacVincularFila:async(store)=>{store.origem='pasta-ficticia';(store.queue||[]).forEach(o=>{if(!o._pasta)o._pasta=store.origem});if(store.fila){store.fila.origem=store.origem;store.fila.reservar(store.queue);await store.fila.espelhar(store.queue)}}});
  vm.runInContext(FILA,ctx);vm.runInContext(CODIGO,ctx);E.ctx=ctx;E.S=ctx.__l.Store;
  const timers=()=>new Promise((r,no)=>{let n=0;const v=()=>{if(!pend&&!E.S.saving)r();else if(++n>2e5)no(new Error(E.nome+': a gravação não termina'));else setImmediate(v)};v()});
  /* idb: espera também a fila durável assentar (a série de operações da vacFila e os pedidos ao IndexedDB) */
  E.quieto=async(idb=true)=>{for(let n=0;n<1e4;n++){await timers();if(!idb)return;const F=ctx.vacFila('linha'),p=F._p;await p;await new Promise(r=>setImmediate(r));if(F._p===p&&!E.emVoo()&&!pend&&!E.S.saving)return}throw new Error(E.nome+': a fila não assenta')};
  await E.S.init();await E.quieto()};
 E.commit=op=>{E.S.commit(JSON.parse(JSON.stringify(op)),{silencio:true});clearTimeout(E.S.t)};   /* a operação é da página: o modelo não a altera depois */
 E.salvar=async(idb=true)=>{await E.S.save();await E.quieto(idb)};   /* idb=false: a página fecha logo depois de gravar, antes de o IndexedDB confirmar */
 E.perdidas=async()=>{const b=P.base();return b?E.S.perdidas(b):0};
 return E}

/* ---------- modelo simples ---------- */
const DONO=[['1','2','3'],['6','7','8'],['12','14','15']],AREA=['preparo','montagem','embalagem'];
function modelo(){return{pt:new Map(),loc:new Map(),foto:new Map(),area:new Map()}}
function erraModelo(M,b,L){const err=[],pts=L.junta(b.pontos,L.PONTOS_PADRAO.map(p=>({...p}))),ar=L.junta(b.areas,L.AREAS_PADRAO);
 const todos=L.junta(b.pontos,L.PONTOS_PADRAO);
 for(const p of (b.pontos||[]))if(p.ativo!==false&&!L.PONTOS_PADRAO.some(q=>q.id===p.id)&&!L.temXY(p))err.push('ponto ativo sem posição: '+p.id);
 for(const[id,m]of M.pt){const p=(b.pontos||[]).find(q=>q.id===id)||{},f={...L.PONTOS_PADRAO.find(q=>q.id===id),...p};
  for(const k of Object.keys(m))if(JSON.stringify(f[k]??(k==='ativo'?true:null))!==JSON.stringify(m[k]))err.push(`ponto ${id}.${k}: base ${JSON.stringify(f[k])}, modelo ${JSON.stringify(m[k])}`)}
 for(const[e,p]of M.loc){const onde=(b.pontos||[]).filter(q=>q.ativo!==false&&(q.equipamentos||[]).map(String).includes(e)).map(q=>q.id),esp=p&&(M.pt.get(p)||{}).ativo!==false?[p]:[];
  if(JSON.stringify(onde)!==JSON.stringify(esp))err.push(`equipamento ${e}: base ${JSON.stringify(onde)}, modelo ${JSON.stringify(esp)}`)}
 for(const[f,eq]of M.foto){const x=(b.fotosDono||[]).find(q=>q.id===f);if(!x||x.eq!==eq)err.push(`foto ${f}: base ${x?JSON.stringify(x.eq):'ausente'}, modelo ${JSON.stringify(eq)}`)}
 for(const[id,a]of M.area){const x=ar.find(q=>q.id===id)||{};if(x.nome!==a.nome||JSON.stringify([...(x.pts||[])].sort())!==JSON.stringify([...a.pts].sort()))err.push(`área ${id}: base ${JSON.stringify([x.nome,x.pts])}, modelo ${JSON.stringify([a.nome,a.pts])}`)}
 return err}

/* ---------- uma sequência ---------- */
async function sequencia(semente,{passos=40,roteiro=null,estacoes=null}={}){
 const rnd=prng(semente),r=n=>Math.floor(rnd()*n),um=L=>L[r(L.length)],relogio={t:Date.parse('2026-12-23T10:00:00Z')},log=[];
 const P=pasta(),M=modelo(),sorteio=1+r(3),nE=estacoes||sorteio,E=[];
 for(let s=0;s<nE;s++){E.push(estacao('Estação '+(s+1),P,relogio,prng(semente*7+s+1)));}
 const L=()=>E[0].ctx.__l;
 for(const e of E)await e.abrir();
 const historico=[];const foto=()=>{const b=P.base();if(b)historico.push(b)};
 let nPt=0;
 const meusPontos=s=>[...DONO[s],...[...M.pt.keys()].filter(id=>id.startsWith('pt-'+s+'-'))].filter(id=>(M.pt.get(id)||{}).ativo!==false);
 const pos=()=>[5+r(90),5+r(90)];
 /* cada passo é uma ação (dado); o roteiro dado é refeito ação por ação, pulando a que não vale mais (para encolher a sequência que falha) */
 const gerar=()=>{const dt=r(3),s=r(nE),e=E[s],x=r(100),eqs=[1,2,3].map(n=>'X'+s+n);
  const livres=eqs.filter(q=>{const p=M.loc.get(q);return!p||(M.pt.get(p)||{}).ativo===false}),pts=meusPontos(s);
  if(x<14&&livres.length){const[px,py]=pos();return{t:'colocar',dt,s,q:um(livres),id:'pt-'+s+'-'+(nPt+1),px,py,ar:rnd()<.5?AREA[s]:null}}
  if(x<26&&pts.length){const p=um(pts),[px,py]=pos();return{t:'mover',dt,s,p,px,py,via:!e.adm||rnd()<.6}}
  if(x<34&&e.adm&&pts.length)return{t:'renomear',dt,s,p:um(pts),n:'Nome '+r(1000)};
  if(x<42&&e.adm&&pts.length)return{t:'vincular',dt,s,q:um(eqs),p:um(pts)};
  if(x<50&&e.adm){const f='Linha/s'+s+'-f'+(1+r(2))+'.jpg';return{t:'foto',dt,s,f,q:rnd()<.25?null:um(eqs)}}
  if(x<57&&e.adm)return{t:'area',dt,s,sel:pts.filter(()=>rnd()<.5),n:'Área '+r(1000)};
  if(x<60&&e.adm){const cr=pts.filter(p=>p.startsWith('pt-'));if(cr.length)return{t:'desativar',dt,s,p:um(cr)};return{t:'nada',dt,s}}
  if(x<67)return{t:'adm',dt,s};if(x<77)return{t:'grava',dt,s};if(x<80)return{t:'gravaFecha',dt,s};if(x<87)return{t:'F5',dt,s};if(x<91)return{t:'ilegivel',dt,s};
  if(x<96&&historico.length)return{t:'porCima',dt,s,h:r(historico.length)};return{t:'nada',dt,s}};
 const executa=async a=>{const s=a.s,e=E[s];if(!e)return'';const eqs=[1,2,3].map(n=>'X'+s+n),pts=meusPontos(s),livre=q=>{const p=M.loc.get(q);return!p||(M.pt.get(p)||{}).ativo===false};
  if(a.t==='colocar'){if(!livre(a.q)||M.pt.has(a.id))return'';nPt++;const id=a.id,q=a.q,ar=a.ar;
   e.commit({k:'local',it:{id},ponto:{id,x:a.px,y:a.py,fluxo:'comum',tipo:'equipamento',equipamentos:[]},rotulo:'Equipamento',area:ar,registro:null,viaSobre:1,soSemLocal:q});
   e.commit({k:'vinculo',cod:q,ponto:id,seLivre:true,viaSobre:1});
   M.pt.set(id,{x:a.px,y:a.py,ativo:true});M.loc.set(q,id);if(ar){const z=L().AREAS_PADRAO.find(w=>w.id===ar),m=M.area.get(ar)||{nome:z.nome,pts:[...z.pts]};if(!m.pts.includes(id))m.pts.push(id);M.area.set(ar,m)}
   return`colocar ${q} em ${id}${ar?' (área '+ar+')':''}`}
  if(a.t==='mover'){if(!pts.includes(a.p))return'';const via=a.via||!e.adm;e.commit({k:'ponto',it:{id:a.p,x:a.px,y:a.py},...(via?{viaSobre:1}:{})});M.pt.set(a.p,{...(M.pt.get(a.p)||{}),x:a.px,y:a.py});return`mover ${a.p}${via?' (modo sobre)':''}`}
  if(['renomear','vincular','foto','area','desativar'].includes(a.t)&&!e.adm)return'';
  if(a.t==='renomear'){if(!pts.includes(a.p))return'';e.commit({k:'ponto',it:{id:a.p,nome:a.n}});M.pt.set(a.p,{...(M.pt.get(a.p)||{}),nome:a.n});return`renomear ${a.p} = ${a.n}`}
  if(a.t==='vincular'){if(!pts.includes(a.p))return'';e.commit({k:'vinculo',cod:a.q,ponto:a.p});M.loc.set(a.q,a.p);return`vincular ${a.q} a ${a.p}`}
  if(a.t==='foto'){e.commit({k:'fotoDono',it:{id:a.f,arq:a.f,eq:a.q}});M.foto.set(a.f,a.q);return`foto ${a.f} → ${a.q}`}
  if(a.t==='area'){const sel=a.sel.filter(p=>pts.includes(p)),ar=AREA[s];e.commit({k:'area',it:{id:ar,nome:a.n,pts:sel}});M.area.set(ar,{nome:a.n,pts:sel});return`área ${ar} = ${a.n} ${JSON.stringify(sel)}`}
  if(a.t==='renomearFora'){if(!M.pt.has(a.p)||M.pt.get(a.p).ativo===false)return'';e.commit({k:'ponto',it:{id:a.p,nome:a.n}});M.pt.set(a.p,{...M.pt.get(a.p),nome:a.n});return`renomear ${a.p} (ponto de outra estação) = ${a.n}`}   /* só nos roteiros: o modelo não decide conflito */
  if(a.t==='desativar'){if(!pts.includes(a.p)||!a.p.startsWith('pt-'))return'';e.commit({k:'ponto',it:{id:a.p,ativo:false}});M.pt.set(a.p,{...(M.pt.get(a.p)||{}),ativo:false});return`desativar ${a.p}`}
  if(a.t==='adm'){e.adm=!e.adm;return e.adm?'ganha configurar':'perde configurar'}
  if(a.t==='grava'){await e.salvar();foto();return'grava'}
  if(a.t==='gravaFecha'){await e.salvar(false);foto();relogio.t+=50;await e.abrir();return'grava e F5 na hora (antes de o IndexedDB confirmar)'}
  if(a.t==='F5'){relogio.t+=50;await e.abrir();return'F5'}   /* recarregar leva tempo: a página nova não nasce no mesmo milissegundo (o _seq da fila durável conta com isso) */
  if(a.t==='ilegivel'){P.ilegivel=!P.ilegivel;return P.ilegivel?'base ilegível':'base volta'}
  if(a.t==='porCima'&&historico.length){const v=JSON.parse(JSON.stringify(historico[Math.min(a.h,historico.length-1)])),b=P.base();if(b){v.rev=(b.rev||0)+1;v.revId='por-cima-'+log.length;P.gravar(v);return'outra estação grava por cima (rev velha)'}}
  return''};
 const acoes=[],N=roteiro?roteiro.length:passos;
 for(let i=0;i<N;i++){const a=roteiro?roteiro[i]:gerar();relogio.t+=a.dt||0;const e=E[a.s];const feito=await executa(a);if(!feito)continue;acoes.push(a);
  log.push(`${acoes.length-1} · ${e.nome}${feito==='base ilegível'||feito==='base volta'||/por cima/.test(feito)?'':e.adm?' [configura]':' [sem configurar]'}: ${feito}`)}
 /* fim: todos podem configurar; F5 e gravar até assentar */
 P.ilegivel=false;for(const e of E)e.adm=true;
 for(let volta=0;volta<6;volta++){for(const e of E){relogio.t+=50;await e.abrir();await e.salvar()}
  let ok=true;for(const e of E)if(e.S.queue.length||await e.perdidas())ok=false;if(ok)break}
 const b=P.base()||{pontos:[],areas:[],fotosDono:[]},err=erraModelo(M,b,L());
 for(const e of E){const n=await e.perdidas();if(n)err.push(e.nome+': perdidas() = '+n);if(e.S.queue.length)err.push(e.nome+': fila com '+e.S.queue.length)}
 /* aqui cada estação só mexe no que é dela e só coloca equipamento sem local: recusa de Colocar ou de alteração é aviso falso */
 for(const e of E)for(const a of e.avisos)if(/não gravad|não foram gravadas/.test(a))err.push(e.nome+': aviso falso: '+a);
 return{err,log,acoes,avisos:E.map(e=>e.nome+': '+e.avisos.join(' | ')),nE,base:b,E}}

/* encolhe a sequência que falha (ddmin): tira blocos de ações enquanto ainda falha; devolve o roteiro mínimo */
async function menor(semente,passos=40,igual=null){const falha=async R=>{const x=await sequencia(semente,{roteiro:R});return x.err.length>0&&(!igual||igual(x))};let R=(await sequencia(semente,{passos})).acoes,n=2;
 while(R.length>=2){const t=Math.ceil(R.length/n);let cortou=false;
  for(let i=0;i<R.length;i+=t){const sem=R.slice(0,i).concat(R.slice(i+t));if(sem.length&&await falha(sem)){R=sem;n=Math.max(n-1,2);cortou=true;break}}
  if(!cortou){if(n>=R.length)break;n=Math.min(n*2,R.length)}}
 return R}
export {sequencia,menor,estacao,pasta,prng};
