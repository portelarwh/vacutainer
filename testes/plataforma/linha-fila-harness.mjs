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
const PEDACOS=['const PONTOS_PADRAO=','const AREAS_PADRAO=','const POSTOS_PADRAO=','const CIL_SEMENTE=','const CIL_FREQ_NIVEL=','const CIL_PERIODOS=','function cilFreq(','const cilDef=','const FM_ST=','function vazio(','function completar(','function validarBase(','const pontoAlvo=','const pontoNaoNasceu=',
 'const pontoInativo=','const inativoNaFila=','function vinculoAplicar(','const COLOCOU=','const colocEst=','const VINC_NADA=','const VINC_JA=','const VINC_NAO=','function inativoAvisa(','const colocMinha=','const colocPar=','function colocouPor(','function colocouMeu(','const seqAntes=','function colocouAvisa(','const colocQuem=','const refOp=','function applyOp(','const junta=','const numeroPonto=','const temXY=','const pontos=','const P=',
 'const pontoDoEq=','const SOBRE_ESPERA=','function sobreEspera(','function opChaves(','const PONTO_ESPERA=','function esperaPonto(','const opPropria=','function sobreEsperam(','function seqFila(','function pontosRecusados(','function pontoRecusado(','const semSessao=','const opMinha=','const rotuloAusente=','const motivoEspera=','function sobreEsperaAviso(','const dependeDoPonto=','const seqEmpate=','function ordenarFila(','function pontoConfere(',
 'const VELHA_LS=','const velhaSel=','const velhaGrupo=','const velhaLimpo=','const velhaExec=','function velhaAlvo(','function velhaReg(','const velhaPad=','const velhaTela=','function velhaValores(','function velhaResto(','function velhaEntradas(','const velhaLocais=','const velhaIda=','const velhaVisto=','function velhaCega(','function velhaBase(','const velhaFoto=','function velhaFoto(','const velhaRef=','function velhaToque(','const velhaCampoF=','function velhaMudou(','function velhaViu(','function velhaTira(','function velhaMarca(','function velhaAvanca(','function velhaLer(','function velhaAnotar(','const VELHA_CAMPO=','const velhaCampo=','function velhaNome(','function velhaValor(','function velhaTexto(','const numInativo=','function avisoInativo(','function aplicarLocal(','const cilOpMover=','function cilAplicar(','const Store=','const diaLocal=',
 'const fmLista=','const fmMudou=','function fmSegue(','function fmAbrir(','function fmGravar(','function fmSalvar(','function fmGravarExec(','function fmStatus('];   /* editor do Formulário A4: o código do produto, sem tela */
const CODIGO=PEDACOS.filter(p=>LINHA.split('\n').some(l=>l.startsWith(p))).map(p=>trecho(LINHA,p)).join('')+';globalThis.__l={Store,applyOp,junta,PONTOS_PADRAO,AREAS_PADRAO,temXY,SOBRE_ESPERA,PONTO_ESPERA:typeof PONTO_ESPERA=="undefined"?null:PONTO_ESPERA};';
/* PARADAS-LEITURA-TROCA (3.2.198): os leitores da base (vacLerSemTroca, vacBaseVoltou, vacBaseVazia) vêm de comum/bases, como a vacFila.
   LEITURA-CRIA (3.2.216): também VAC_BASES e vacPastaEmUso, que o save() consulta antes de criar a base, e vacPastaMudou/vacMesmaPasta, do reload(); r5: os arquivos de 00. Bases e o módulo na tela (vacNaTela) */
const LEITURA=['const vacBaseVazia = ','async function vacLerAtual(','async function vacLerSemTroca(','async function vacBaseVoltou(','const VAC_BASES_DIR = ','const VAC_BASES = ','const VAC_ARQ_SISTEMA = ','const vacNomeSo = ','const VAC_SUBPASTAS_SISTEMA = ','async function vacArquivosBases(','async function vacBaseParecida(','async function vacPastaEmUso(','const vacParecidoTexto = ','function vacNaTela(','function vacTelaParar(','function vacNaoNaTela(','const VAC_PASTA_MUDOU = ','const vacErroSemPasta = ','const vacRecusaSessao = ','function vacPodeSozinho(','async function vacPastaMudou(','async function vacMesmaPasta(','const VAC_LIDO = ','const VAC_MUDOU_VEZES = ','const vacMudouTexto = ','const vacConferirErro = ','async function vacBaseAgora(','async function vacMudouDesde(','async function vacEscreverSeIgual(','async function vacEscreverSeLido(','const vacUltAud = ','const vacMesmaLinhagem = ','const VAC_BASE_TROCADA = ','const vacAncora = ','function vacInfoBase(','function vacOrdemFila(','async function vacFilaColher(','function vacContinua(','const vacOutraBase = ','const vacContinuaOp = ','function vacCarimba(','function vacBaseNova(','function vacAncorar(','function vacLeu(','const vacTrocadas = ','function vacConfTrocadas(','const vacRedesenha = ','const vacTrocaDe = ','function vacFeita(','async function vacTrocaGravar(','async function vacRecusaTroca(','const vacAncJunta = ','function vacGravou(','function vacConfirmou(','function vacMudouErro(','function vacMudouAgendar(','function vacEsperaMudou('].filter(p=>BASES.split('\n').some(l=>l.startsWith(p))).map(p=>trecho(BASES,p)).join('');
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
/* irma: outra aba do mesmo navegador (mesmo localStorage e mesmo IndexedDB) */
function estacao(nome,P,relogio,rnd,irma){const E={nome,adm:true,avisos:[],...(irma?{ls:irma.ls,indexedDB:irma.indexedDB,IDBKeyRange:irma.IDBKeyRange,morre:()=>{},emVoo:irma.emVoo}:{ls:lsMemoria(),...idbMemoria()}),ctx:null};
 E.abrir=async()=>{if(E.ctx){for(const f of E.sai||[])f();E.morre();E.vivo.v=false}E.sai=[];const vivo=E.vivo={v:true};let pend=0;   /* F5: a aba antiga sai (pagehide) */
  const agenda=(fn,ms)=>{if(ms>=600)return 0;pend++;const h=setImmediate(()=>{pend--;if(vivo.v)fn()});return h};
  class Relogio extends Date{constructor(...a){super(...(a.length?a:[relogio.t]))}static now(){return relogio.t}}
  const Math2=Object.create(Math);Math2.random=rnd;
  const ctx=vm.createContext({crypto:globalThis.crypto,console,JSON,Promise,DOMException,Set,Map,Array,Object,String,Number,Boolean,Error,RegExp,isFinite,structuredClone,setImmediate,Date:Relogio,Math:Math2,
   localStorage:E.ls,indexedDB:E.indexedDB,IDBKeyRange:E.IDBKeyRange,setTimeout:agenda,clearTimeout:h=>{if(h){clearImmediate(h);pend--}},setInterval:()=>0,navigator:{},addEventListener:(t,f)=>{if(t==='pagehide')E.sai.push(f)},
   LS:{get:(k,d)=>{const v=E.ls.getItem('ls.'+k);return v==null?d:JSON.parse(v)},set:(k,v)=>E.ls.setItem('ls.'+k,JSON.stringify(v)),del:k=>E.ls.removeItem('ls.'+k)},
   APP_VERSION:'teste',PAGE:{id:'linha',baseFile:'linha360-base.json',backupDir:'00. Backups/Linha 360'},
   toast:(m,erro)=>E.avisos.push(String(m)),render:()=>{if(ctx.fmSegue)ctx.fmSegue()},topo:()=>{},telaRedesenhar:()=>ctx.render(),renderGuardando:()=>ctx.render(),$:()=>null,scrollTo:()=>{},fmLerCampos:()=>{},fmLerExec:()=>{},fmPrevJa:()=>{},fmSemPerm:()=>{},lerExt:async()=>{},lerPlanta:()=>{},lerFotos:()=>{},fotosEsquecer:()=>{},
   fmPode:fn=>fn==='configurar'?E.adm:true,cilGrava:()=>true,cilSoMover:()=>false,cilPodeMover:()=>true,cilExecConfere:()=>{},cilMovConfere:()=>{},filaDeOutro:()=>null,
   user:()=>E.nome,window:{},vacPessoa:{eu:()=>({id:E.nome}),nome:(id,n)=>n||id},uid:p=>(p||'')+relogio.t.toString(36)+rnd().toString(36).slice(2,7),clone:o=>JSON.parse(JSON.stringify(o)),hoje:()=>'2026-12-23',
   Fotos:{lendo:null,r:1},vacHistoricoAuditoria:{preparar:()=>null,confirmar:()=>{}},calcExports:D=>({exportsVersion:1,geradoEm:new Date(relogio.t).toISOString(),pontos:ctx.__l.junta(D.pontos,ctx.__l.PONTOS_PADRAO).map(p=>({id:p.id,x:p.x,y:p.y,equipamentos:p.equipamentos}))}),
   vacBackupRegistro:{registrar:async()=>{}},bkNome:()=>'bk-'+relogio.t+'.json',vacNaoAchou:e=>e&&e.name==='NotFoundError',vacFormatoBase:()=>'',vacDemo:{publicar:()=>{}},
   confirm:()=>E.confirma!==false,vacRaiz:h=>h,IDB:{get:async k=>k==='pasta'?P.dir:null,set:async()=>{}},App:{},cilEqM:null,brh:String,numeroPonto:p=>p.numero||p.id,
   vacOutras:{vigia(){}},vacColheuAviso:()=>{},vacSerialGravar:(pagina,pasta,fn)=>fn(),   /* LINHA-SAVE-ABAS: aqui cada estação é um contexto à parte, sem trava comum */
   vacMesmaOrigem:()=>()=>true,vacReter:()=>{},vacVencida:()=>new Error('vencida'),   /* ORIGEM-VOLTA: aqui a pasta é uma só */
   vacPrepararFila:async(store)=>{store.origem='pasta-ficticia';(store.queue||[]).forEach(o=>{if(!o._pasta)o._pasta=store.origem});if(store.fila){store.fila.origem=store.origem;store.fila.reservar(store.queue);await store.fila.espelhar(store.queue)}}});
  vm.runInContext(FILA,ctx);vm.runInContext(LEITURA,ctx);vm.runInContext(CODIGO,ctx);E.ctx=ctx;E.S=ctx.__l.Store;
  const timers=()=>new Promise((r,no)=>{let n=0;const v=()=>{if(!pend&&!E.S.saving)r();else if(++n>2e5)no(new Error(E.nome+': a gravação não termina'));else setImmediate(v)};v()});
  /* idb: espera também a fila durável assentar (a série de operações da vacFila e os pedidos ao IndexedDB) */
  E.quieto=async(idb=true)=>{for(let n=0;n<1e4;n++){await timers();if(!idb)return;const F=ctx.vacFila('linha'),p=F._p;await p;await new Promise(r=>setImmediate(r));if(F._p===p&&!E.emVoo()&&!pend&&!E.S.saving)return}throw new Error(E.nome+': a fila não assenta')};
  await E.S.init();await E.quieto()};
 E.commit=op=>{E.S.commit(JSON.parse(JSON.stringify(op)),{silencio:true});clearTimeout(E.S.t)};   /* a operação é da página: o modelo não a altera depois */
 E.salvar=async(idb=true)=>{await E.S.save();await E.quieto(idb)};   /* idb=false: a página fecha logo depois de gravar, antes de o IndexedDB confirmar */
 E.perdidas=async()=>{const b=P.base();return b?E.S.perdidas(b):0};
 return E}

/* ---------- modelo simples ---------- */
/* Pontos de cada estação (DONO), pontos de fábrica em comum (COMUM) e equipamentos em comum (XC1, XC2, que duas estações podem colocar).
   Cada campo de ponto guarda o último valor de CADA estação: a base tem de terminar com um deles (dentro da estação, a última edição vence).
   LINHA-R01-VELHA: entre estações, o valor final só pode ser o de uma edição mais velha, e uma edição que a vencedora não tinha visto só pode
   ficar de fora, com aviso que diz o registro e o campo (velhaCalada e perdaCalada têm de dar vazio). Cada edição guarda o valor que a estação
   via antes dela (viu): a que a vencedora viu, direta ou indiretamente, foi trocada de propósito e não é perda. */
const DONO=[['1','2','3'],['6','7','8'],['12','14','15']],COMUM=['4','5','9'],XC=['XC1','XC2'],AREA=['preparo','montagem','embalagem'];
const DESC=/não (foi|foram) gravad|não gravado|substituíd|descartad/;
function modelo(){return{pt:new Map(),dono:new Map(),contest:new Set(),campo:new Map(),loc:new Map(),foto:new Map(),area:new Map(),conflito:false}}
const marca=(M,id,f,s,v,viu=null)=>{const k=id+'|'+f;let c=M.campo.get(k);if(!c)M.campo.set(k,c={por:new Map(),ult:undefined,eds:[]});c.por.set(s,v);c.ult=v;c.eds.push({s,v,viu})};
/* a lista de "não entrou / entrou no lugar de" que a pessoa lê na faixa (localStorage da estação) */
const notas=e=>Object.values(JSON.parse(e.ls.getItem('ls.linha.naoEntrou')||'{}')).flat();
const CAMPO={pos:'posicao',nome:'nome',ativo:'ativo'};
function medeVelha(M,b,L,E){const N=E.flatMap(notas),J=x=>JSON.stringify(x),R={velha:[],velhaCalada:[],perdaCalada:[],avisada:[]};
 for(const[k,c]of M.campo){const[id,f]=k.split('|'),p0=(b.pontos||[]).find(q=>q.id===id);if(!p0&&M.contest.has(id))continue;
  const p={...(L.PONTOS_PADRAO.find(q=>q.id===id)||{}),...(p0||{})},v=J(f==='pos'?(L.temXY(p)?[p.x,p.y]:null):f==='ativo'?p.ativo!==false:p[f]);
  const av=N.some(n=>n.k==='ponto'&&n.id===id&&n.g===CAMPO[f])||M.contest.has(id)&&E[M.dono.get(id)].avisos.some(a=>/Colocar no mapa não gravado/.test(a));   /* ponto em disputa: o Colocar recusado já avisa das alterações do ponto dele */if(av)R.avisada.push(k);
  if(v!==J(c.ult)){R.velha.push(k);if(!av)R.velhaCalada.push(k)}
  let i=c.eds.map(e=>J(e.v)).lastIndexOf(v);const viu=new Set();while(i>=0&&!viu.has(i)){viu.add(i);const w=J(c.eds[i].viu),de=i;i=-1;for(let j=de-1;j>=0;j--)if(J(c.eds[j].v)===w){i=j;break}}
  const venc=[...viu][0];if(venc==null)continue;
  for(const s of c.por.keys()){if(s===c.eds[venc].s)continue;const u=c.eds.map(e=>e.s).lastIndexOf(s);if(!viu.has(u)&&J(c.eds[u].v)!==v&&!av){R.perdaCalada.push(k);break}}}
 return R}
/* chave do próprio registro de cada operação (para o oráculo da espera; independente do sobreEsperam do produto) */
const propria=(o,opChaves)=>o.k==='local'?['ponto:'+o.it.id,...(o.soSemLocal!=null?['eq:'+o.soSemLocal]:[]),...(o.area?['area:'+o.area]:[])]:o.k==='vinculo'?['eq:'+o.cod]:o.k==='ponto'?['ponto:'+o.it.id]:o.k==='area'?['area:'+o.it.id]:o.k==='fotoDono'?['fotoDono:'+o.it.id]:opChaves(o).slice(0,1);
function erraModelo(M,b,L,avisos){const err=[],ar=L.junta(b.areas,L.AREAS_PADRAO),cruz=[],base=id=>(b.pontos||[]).find(q=>q.id===id),fab=id=>L.PONTOS_PADRAO.find(q=>q.id===id);
 const recusou=s=>(avisos[s]||[]).some(a=>DESC.test(a)||/desativado/.test(a));
 for(const p of (b.pontos||[]))if(p.ativo!==false&&!fab(p.id)&&!L.temXY(p))err.push('ponto ativo sem posição: '+p.id);
 for(const id of M.dono.keys()){if(base(id))continue;if(M.contest.has(id)){const s=M.dono.get(id);if(!(avisos[s]||[]).some(a=>/Colocar no mapa não gravado/.test(a)))err.push(`ponto ${id} (Colocar em disputa) sumiu sem aviso a Estação ${s+1}`)}else err.push(`ponto ${id} sumiu da base`)}
 for(const[k,c]of M.campo){const[id,f]=k.split('|'),p0=base(id);if(!p0&&M.contest.has(id))continue;const p={...(fab(id)||{}),...(p0||{})};
  const v=f==='pos'?(L.temXY(p)?[p.x,p.y]:null):f==='ativo'?p.ativo!==false:p[f],J=x=>JSON.stringify(x),vals=[...c.por.values()].map(J);
  if(!vals.includes(J(v))){const faltou=[...c.por].filter(([s,x])=>J(x)!==J(v)).map(([s])=>s);if((c.por.size>1||M.contest.has(id))&&faltou.every(recusou))continue;   /* edição de outra estação recusada, com aviso */
   err.push(`ponto ${id}.${f}: base ${J(v)}, valores de cada estação ${vals.join(' / ')}`)}
  else if(J(v)!==J(c.ult))cruz.push(k)}
 const onde=e=>(b.pontos||[]).filter(q=>q.ativo!==false&&(q.equipamentos||[]).map(String).includes(e)).map(q=>q.id);
 const eqs=new Set((b.pontos||[]).flatMap(q=>(q.equipamentos||[]).map(String)));for(const e of eqs)if(onde(e).length>1)err.push(`equipamento ${e} em ${onde(e).length} pontos ativos`);
 for(const[e,H]of M.loc){const u=H[H.length-1],so=H.every(h=>h.s===H[0].s&&!h.fora&&!M.contest.has(h.p));if(!so)continue;
  const p=u.p&&base(u.p),esp=u.p&&(fab(u.p)?(p||{}).ativo!==false:p&&p.ativo!==false)?[u.p]:[];if(J2(onde(e))!==J2(esp))err.push(`equipamento ${e}: base ${J2(onde(e))}, modelo ${J2(esp)}`)}
 for(const[f,eq]of M.foto){const x=(b.fotosDono||[]).find(q=>q.id===f);if(!x||x.eq!==eq)err.push(`foto ${f}: base ${x?JSON.stringify(x.eq):'ausente'}, modelo ${JSON.stringify(eq)}`)}
 for(const[id,a]of M.area){const x=ar.find(q=>q.id===id)||{},ord=L=>JSON.stringify((L||[]).filter(p=>!M.contest.has(p)).sort());if(x.nome!==a.nome||ord(x.pts)!==ord(a.pts))err.push(`área ${id}: base ${JSON.stringify([x.nome,x.pts])}, modelo ${JSON.stringify([a.nome,a.pts])}`)}
 return{err,cruz}}
const J2=x=>JSON.stringify(x);

/* ---------- uma sequência ---------- */
async function sequencia(semente,{passos=40,roteiro=null,estacoes=null,revLida=false,medir=false,mexe=false}={}){
 const rnd=prng(semente),r=n=>Math.floor(rnd()*n),um=L=>L[r(L.length)],relogio={t:Date.parse('2026-12-23T10:00:00Z')},log=[],err=[];
 const P=pasta(),M=modelo(),sorteio=1+r(3),nE=estacoes||(mexe?Math.max(2,sorteio):sorteio),E=[];
 for(let s=0;s<nE;s++){E.push(estacao('Estação '+(s+1),P,relogio,prng(semente*7+s+1)));}
 const L=()=>E[0].ctx.__l,DIA=864e5;
 for(const e of E)await e.abrir();
 const historico=[];const foto=()=>{const b=P.base();if(b)historico.push({t:relogio.t,b})};
 let nPt=0;
 const ativo=id=>(M.pt.get(id)||{}).ativo!==false;
 const meusPontos=s=>[...DONO[s],...[...M.dono].filter(([id,d])=>d===s).map(([id])=>id)].filter(ativo);
 const deFora=s=>[...M.dono].filter(([id,d])=>d!==s).map(([id])=>id).filter(id=>ativo(id)&&(E[s].S.data.pontos||[]).some(q=>q.id===id&&q.ativo!==false));   /* só o ponto que a estação já vê */
 const pos=()=>[5+r(90),5+r(90)];
 const livre=q=>{const H=M.loc.get(q),u=H&&H[H.length-1];return!u||!u.p||!ativo(u.p)};
 /* ---- ações: dados; o roteiro dado é refeito ação por ação, pulando a que não vale mais (para encolher a sequência que falha) ---- */
 const gerarEdicao=(s,x)=>{const e=E[s],eqs=[1,2,3].map(n=>'X'+s+n),pts=meusPontos(s),prop=pts.filter(p=>!M.contest.has(p)),fora=deFora(s);
  if(x<12){const q=eqs.filter(livre);if(q.length){const[px,py]=pos();return{t:'colocar',s,q:um(q),id:'pt-'+s+'-'+(nPt+1),px,py,ar:rnd()<.5?AREA[s]:null}}}
  if(x<22&&pts.length){const[px,py]=pos();return{t:'mover',s,p:um(pts),px,py,via:!e.adm||rnd()<.6}}
  if(x<28&&pts.length)return{t:'renomear',s,p:um(pts),n:'Nome '+r(1000)};
  if(x<35&&pts.length)return{t:'vincular',s,q:um(eqs),p:um(pts)};
  if(x<41){const f='Linha/s'+s+'-f'+(1+r(2))+'.jpg';return{t:'foto',s,f,q:rnd()<.25?null:um(eqs)}}
  if(x<46)return{t:'area',s,sel:prop.filter(()=>rnd()<.5),n:'Área '+r(1000)};
  if(x<49){const cr=pts.filter(p=>p.startsWith('pt-'));if(cr.length)return{t:'desativar',s,p:um(cr)}}
  if(x<53&&nE>1){const[px,py]=pos();return{t:'colocarComum',s,q:um(XC),id:'pt-'+s+'-'+(nPt+1),px,py}}
  if(x<56&&fora.length)return{t:'vincularFora',s,q:um(eqs),p:um(fora)};
  if(x<59&&fora.length)return{t:'renomearFora',s,p:um(fora),n:'Nome '+r(1000)};
  if(x<62)return{t:'renomearComum',s,p:um(COMUM),n:'Nome '+r(1000)};
  if(x<64){const[px,py]=pos();return{t:'moverComum',s,p:um(COMUM),px,py,via:!e.adm||rnd()<.5}}
  return null};
 const gerar=()=>{const dt=r(3),s=r(nE),x=r(100);
  if(mexe&&rnd()<.25){const q=um(eqsTodos),H=(M.loc.get(q)||[]).map(h=>h.p).filter(Boolean);return{t:'mexe',dt,s,q,p:um([null,...H,...H,...DONO[s]])}}   /* outra estação vincula ou desvincula o mesmo equipamento, muitas vezes no ponto em que ele já esteve */
  if(x<64){const a=gerarEdicao(s,x);return a?{...a,dt}:{t:'nada',dt,s}}
  if(x<70)return{t:'adm',dt,s};if(x<79)return{t:'grava',dt,s};if(x<81)return{t:'gravaFecha',dt,s};
  if(x<84){const a2=gerarEdicao(s,r(64));return{t:'gravaCom',dt,s,a2}}   /* edição feita enquanto o save grava */
  if(x<89)return{t:'F5',dt,s};if(x<92)return{t:'ilegivel',dt,s};
  if(x<96&&historico.length)return{t:'porCima',dt,s,h:r(historico.length),...(revLida?{lida:1}:{})};
  if(x<98)return{t:'volta',dt,s,ms:1000+r(9000)};   /* o relógio do computador volta */
  if(x<99)return{t:'dia',dt,s};return{t:'nada',dt,s}};
 const precisaAdm=['renomear','vincular','foto','area','desativar','vincularFora','renomearFora','renomearComum','mexe'];
 /* registro de cada vínculo pedido: quem, onde e o que a estação via; independente do que o produto guarda */
 const eqsTodos=[...Array.from({length:nE},(_,s)=>[1,2,3].map(n=>'X'+s+n)).flat(),...XC],VINC=new Map();
 for(const[s,e]of E.entries()){const c0=e.commit;e.commit=op=>{const n=e.S.queue.length;c0(op);for(const o of e.S.queue.slice(n))if(o.k==='vinculo')VINC.set(o.id,{s,cod:o.cod,ponto:o.ponto,livre:!!o.seLivre,viu:new Set((e.S.data.auditoria||[]).map(a=>a.id))})}}
 /* nunca some calado o vínculo de outra estação: o Colocar nunca tira o equipamento de onde outra estação o deixou; o vínculo pedido pela pessoa tira, se ela via o de lá ou com aviso */
 const vinculoDeOutra=(e,s,b0)=>{const b1=P.base();if(!b0||!b1||P.ilegivel)return;const ja=new Set((b0.auditoria||[]).map(a=>a.id)),novas=(b1.auditoria||[]).filter(a=>!ja.has(a.id)).map(a=>VINC.get(a.id)).filter(Boolean);
  for(const p of b0.pontos||[])if(p.ativo!==false)for(const q of p.equipamentos||[]){const d=(b0.auditoria||[]).filter(a=>{const v=VINC.get(a.id);return v&&v.cod===q&&v.ponto===p.id}).pop(),dono=d&&VINC.get(d.id);if(!dono||dono.s===s)continue;
   const p1=(b1.pontos||[]).find(x=>x.id===p.id);if(!p1||p1.ativo===false||(p1.equipamentos||[]).includes(q))continue;
   const minhas=novas.filter(v=>v.s===s&&v.cod===q);if(!minhas.length)continue;
   if(minhas.every(v=>v.livre))err.push(`${e.nome}: o Colocar tirou ${q} do ${p.id}, posto lá pela Estação ${dono.s+1}`);
   else if(![...VINC.values()].some(v=>v.s===s&&v.cod===q&&v.viu.has(d.id))&&!notas(e).some(n=>n.k==='vinculo'&&n.id===q))err.push(`${e.nome}: tirou calado ${q} do ${p.id}, posto lá pela Estação ${dono.s+1}`)}};
 const editar=a=>{const s=a.s,e=E[s];if(!a||!e)return'';const pts=meusPontos(s);if(precisaAdm.includes(a.t)&&!e.adm)return'';
  const novo=(id,q,ar,disputa)=>{if(M.pt.has(id))return'';nPt++;
   e.commit({k:'local',it:{id},ponto:{id,x:a.px,y:a.py,fluxo:'comum',tipo:'equipamento',equipamentos:[]},rotulo:'Equipamento',area:ar,registro:null,viaSobre:1,soSemLocal:q});
   e.commit({k:'vinculo',cod:q,ponto:id,seLivre:true,viaSobre:1});
   M.pt.set(id,{ativo:true});M.dono.set(id,s);if(disputa){M.contest.add(id);M.conflito=true}marca(M,id,'pos',s,[a.px,a.py]);marca(M,id,'ativo',s,true);
   const H=M.loc.get(q)||[];H.push({p:id,s,fora:disputa});M.loc.set(q,H);
   if(ar){const z=L().AREAS_PADRAO.find(w=>w.id===ar),m=M.area.get(ar)||{nome:z.nome,pts:[...z.pts]};if(!m.pts.includes(id))m.pts.push(id);M.area.set(ar,m)}
   return`colocar ${q} em ${id}${ar?' (área '+ar+')':''}${disputa?' (equipamento em comum)':''}`};
  if(a.t==='colocar'){if(!livre(a.q))return'';const H=M.loc.get(a.q)||[],d=H.some(h=>h.fora);return novo(a.id,a.q,d?null:a.ar,d)}   /* equipamento que já esteve em ponto de outra estação: o Colocar pode ser recusado (em disputa) */
  if(a.t==='colocarComum')return novo(a.id,a.q,null,true);
  const ponto=(p,campos,via,txt)=>{const q0={...(L().PONTOS_PADRAO.find(q=>q.id===p)||{}),...((e.S.data.pontos||[]).find(q=>q.id===p)||{})};e.commit({k:'ponto',it:{id:p,...campos},...(via?{viaSobre:1}:{})});for(const[f,v]of Object.entries(campos))if(f==='x')marca(M,p,'pos',s,[campos.x,campos.y],[q0.x,q0.y]);else if(f!=='y')marca(M,p,f,s,v,f==='ativo'?q0.ativo!==false:q0[f]);if('ativo'in campos)M.pt.set(p,{ativo:campos.ativo});return txt};
  if(a.t==='mover'){if(!pts.includes(a.p))return'';const via=a.via||!e.adm;return ponto(a.p,{x:a.px,y:a.py},via,`mover ${a.p}${via?' (modo sobre)':''}`)}
  if(a.t==='moverComum'){const via=a.via||!e.adm;return ponto(a.p,{x:a.px,y:a.py},via,`mover ${a.p} (ponto em comum)${via?' (modo sobre)':''}`)}
  if(a.t==='renomear'){if(!pts.includes(a.p))return'';return ponto(a.p,{nome:a.n},false,`renomear ${a.p} = ${a.n}`)}
  if(a.t==='renomearComum')return ponto(a.p,{nome:a.n},false,`renomear ${a.p} (ponto em comum) = ${a.n}`);
  if(a.t==='renomearFora'){if(!M.pt.has(a.p)||!ativo(a.p)||(!roteiro&&!deFora(s).includes(a.p)))return'';M.conflito=true;return ponto(a.p,{nome:a.n},false,`renomear ${a.p} (ponto de outra estação) = ${a.n}`)}
  if(a.t==='desativar'){if(!pts.includes(a.p)||!a.p.startsWith('pt-'))return'';return ponto(a.p,{ativo:false},false,`desativar ${a.p}`)}
  if(a.t==='vincular'||a.t==='vincularFora'){const fora=a.t==='vincularFora';if(fora?!deFora(s).includes(a.p):!pts.includes(a.p))return'';if(fora)M.conflito=true;
   e.commit({k:'vinculo',cod:a.q,ponto:a.p});const H=M.loc.get(a.q)||[];H.push({p:a.p,s,fora:fora||M.contest.has(a.p)});M.loc.set(a.q,H);return`vincular ${a.q} a ${a.p}${fora?' (ponto de outra estação)':''}`}
  if(a.t==='mexe'){const D=e.S.data.pontos||[],vai=a.p==null?null:DONO.flat().includes(a.p)||D.some(q=>q.id===a.p&&q.ativo!==false)?a.p:null,de=(D.find(q=>q.ativo!==false&&(q.equipamentos||[]).includes(a.q))||{}).id;if(vai==null&&de==null)return'';
   M.conflito=true;const H=M.loc.get(a.q)||[];for(const h of H)if(M.dono.has(h.p))M.contest.add(h.p);
   e.commit({k:'vinculo',cod:a.q,ponto:vai,...(vai==null?{de}:{})});H.push({p:vai,s,fora:true});M.loc.set(a.q,H);return vai==null?`desvincular ${a.q} de ${de}`:`vincular ${a.q} a ${vai} (mexe)`}
  if(a.t==='foto'){e.commit({k:'fotoDono',it:{id:a.f,arq:a.f,eq:a.q}});M.foto.set(a.f,a.q);return`foto ${a.f} → ${a.q}`}
  if(a.t==='area'){const sel=a.sel.filter(p=>pts.includes(p)&&!M.contest.has(p)),ar=AREA[s];e.commit({k:'area',it:{id:ar,nome:a.n,pts:sel}});M.area.set(ar,{nome:a.n,pts:sel});return`área ${ar} = ${a.n} ${JSON.stringify(sel)}`}
  return''};
 /* ---- oráculo depois de cada gravação: descarte com aviso; fila parada tem selo verdadeiro; a espera não segura registro não relacionado ---- */
 const confere=(e,antes,nAv)=>{const S=e.S,b=P.base(),aud=new Set(((b&&b.auditoria)||[]).map(x=>x.id)),fila=new Set(S.queue.map(o=>o.id));
  const sumiram=antes.filter(o=>!fila.has(o.id)&&!aud.has(o.id)),novos=e.avisos.slice(nAv);
  if(sumiram.length&&!novos.some(a=>DESC.test(a)))err.push(`${e.nome}: ${sumiram.length} alteração(ões) saíram da fila sem gravar e sem aviso (${sumiram.map(o=>o.k).join(', ')})`);
  if(!S.queue.length||S.readErr||P.ilegivel||!b)return;
  if(!S.lastErr){err.push(`${e.nome}: fila parada (${S.queue.length}) sem selo`);return}
  const ctx=e.ctx,SOBRE=L().SOBRE_ESPERA;if(S.lastErr===SOBRE&&!(S.queue.some(o=>o.viaSobre)&&!e.adm))err.push(`${e.nome}: selo "aguardando quem pode configurar" falso`);
  const fab=id=>L().PONTOS_PADRAO.some(q=>String(q.id)===String(id)),naBase=id=>(b.pontos||[]).some(q=>String(q.id)===String(id));
  const alvo=o=>o.k==='ponto'?o.it&&o.it.id:o.k==='vinculo'?o.ponto:null,K=new Set();
  S.queue.forEach((o,i)=>{const t=alvo(o),raiz=(o.viaSobre&&!e.adm)||(t!=null&&!fab(t)&&!naBase(t)&&!S.queue.slice(0,i).some(l=>l.k==='local'&&l.ponto&&String(l.ponto.id)===String(t)));
   const ks=ctx.opChaves(o);if(raiz||ks.some(k=>K.has(k)))propria(o,ctx.opChaves).forEach(k=>K.add(k));
   else err.push(`${e.nome}: a espera segurou alteração de registro não relacionado (${o.k} ${ks.join(' ')})`)})};
 /* TROCA-BASE: a página só pergunta se a base não tem nenhum id da âncora (outra base). O harness confere isso por conta própria; com id em
    comum, a recusa é falsa e reprova. Sem id em comum (cópia mais velha que todos os ids da âncora), a pessoa clica em Gravar na base de agora */
 const decideTroca=async(e,idb)=>{const TXT=vm.runInContext('typeof VAC_BASE_TROCADA=="string"?VAC_BASE_TROCADA:""',e.ctx),T=vm.runInContext('vacTrocadas',e.ctx)(e.S).concat(e.S._trocConf||[]);
  if(!(TXT&&e.S.lastErr===TXT)&&!T.length)return;const b=P.base(),ids=new Set(((b&&b.auditoria)||[]).map(x=>x&&x.id).filter(Boolean));
  const comum=T.filter(o=>!o._anc||[o._anc.id,...(o._anc.ant||[])].some(x=>x&&ids.has(x)));
  if(comum.length||!T.length){err.push(e.nome+': faixa de base trocada com história em comum ('+(comum.map(o=>o.k).join(', ')||'sem alteração')+')');return}
  e.trocas=(e.trocas||0)+1;await vm.runInContext('vacTrocaGravar',e.ctx)(e.S);await e.quieto(idb)};
 const salvaConfere=async(e,idb)=>{const antes=e.S.queue.slice(),nAv=e.avisos.length,b0=P.base();await e.salvar(idb);await decideTroca(e,idb);confere(e,antes,nAv);vinculoDeOutra(e,E.indexOf(e),b0)};
 const executa=async a=>{const s=a.s,e=E[s];if(!e)return'';
  if(a.t==='adm'){e.adm=!e.adm;return e.adm?'ganha configurar':'perde configurar'}
  if(a.t==='grava'){await salvaConfere(e);foto();return'grava'}
  if(a.t==='gravaCom'){const S=e.S,orig=S.escrever;let txt='';S.escrever=async function(o,d,n){if(!d&&S.escrever!==orig){S.escrever=orig;txt=editar(a.a2)}return orig.call(this,o,d,n)};
   await salvaConfere(e);S.escrever=orig;foto();return'grava; durante a gravação: '+(txt||'nada')}
  if(a.t==='gravaFecha'){const b0=P.base();await e.salvar(false);vinculoDeOutra(e,s,b0);foto();relogio.t+=50;await e.abrir();return'grava e F5 na hora (antes de o IndexedDB confirmar)'}
  if(a.t==='F5'){relogio.t+=50;await e.abrir();return'F5'}   /* recarregar leva tempo: a página nova não nasce no mesmo milissegundo */
  if(a.t==='ilegivel'){P.ilegivel=!P.ilegivel;return P.ilegivel?'base ilegível':'base volta'}
  if(a.t==='volta'){relogio.t-=a.ms;return`o relógio volta ${a.ms} ms`}
  if(a.t==='dia'){if(P.ilegivel)return'';for(const x of E){relogio.t+=50;await x.abrir();await salvaConfere(x)}foto();relogio.t+=DIA+36e5;return'todas gravam; passa um dia'}
  if(a.t==='porCima'){const h=historico[Math.min(a.h,historico.length-1)],b=P.base();if(!h||!b||relogio.t-h.t>=DIA)return'';const v=JSON.parse(JSON.stringify(h.b));v.rev=a.lida?(h.b.rev||0)+1:(b.rev||0)+1;v.revId='por-cima-'+log.length;P.gravar(v);return a.lida?'outro computador grava por cima (a rev que leu + 1)':'outra estação grava por cima (rev velha)'}
  return editar(a)};
 const acoes=[],N=roteiro?roteiro.length:passos;
 for(let i=0;i<N;i++){const a=roteiro?roteiro[i]:gerar();relogio.t+=a.dt||0;const e=E[a.s];const feito=await executa(a);if(!feito)continue;acoes.push(a);
  log.push(`${acoes.length-1} · ${e.nome}${/^(base ilegível|base volta|o relógio|todas gravam)/.test(feito)||/por cima/.test(feito)?'':e.adm?' [configura]':' [sem configurar]'}: ${feito}`)}
 /* fim: todos podem configurar; F5 e gravar até assentar; se ainda sobra fila, passa um dia (prazo da espera) e grava de novo */
 P.ilegivel=false;for(const e of E)e.adm=true;
 for(let volta=0;volta<8;volta++){if(volta===4)relogio.t+=DIA+36e5;for(const e of E){relogio.t+=50;await e.abrir();await salvaConfere(e)}
  let ok=true;for(const e of E)if(e.S.queue.length||await e.perdidas())ok=false;if(ok)break}
 const b=P.base()||{pontos:[],areas:[],fotosDono:[]},avisos=E.map(e=>e.avisos),R=erraModelo(M,b,L(),avisos);err.push(...R.err);
 for(const e of E){const n=await e.perdidas();if(n)err.push(e.nome+': perdidas() = '+n);if(e.S.queue.length)err.push(e.nome+': fila presa com '+e.S.queue.length+' ('+e.S.queue.map(o=>o.k).join(', ')+') · selo: '+(e.S.lastErr||'nenhum'))}
 /* sem conflito (cada estação no que é dela, só equipamento sem local): aviso de recusa é falso */
 if(!M.conflito)for(const e of E)for(const a of e.avisos)if(DESC.test(a)&&!notas(e).some(n=>a.includes(n.txt)))err.push(e.nome+': aviso falso: '+a);
 /* LINHA-R01-VELHA: nada velho por cima do novo, nem perda, sem aviso; e o aviso só fala de registro e campo que outra estação também editou */
 const velha=medeVelha(M,b,L(),E);
 if(!medir){for(const k of velha.velhaCalada)err.push('edição mais velha por cima da mais nova, sem aviso: '+k);for(const k of velha.perdaCalada)err.push('edição perdida sem aviso: '+k);
  for(const e of E)for(const n of notas(e)){const c=n.k==='ponto'&&M.campo.get(n.id+'|'+Object.keys(CAMPO).find(x=>CAMPO[x]===n.g)),v=n.k==='vinculo'&&M.loc.get(n.id);
   if(!(c&&new Set(c.eds.map(x=>x.s)).size>1||v&&new Set(v.map(x=>x.s)).size>1))err.push(`${e.nome}: aviso falso de conflito: ${JSON.stringify(n)}`)}}
 return{err,log,acoes,velha,notas:E.map(notas),cruzado:R.cruz,avisos:E.map(e=>e.nome+': '+e.avisos.join(' | ')),nE,base:b,E}}

/* encolhe a sequência que falha (ddmin): tira blocos de ações enquanto ainda falha; devolve o roteiro mínimo */
async function menor(semente,passos=40,igual=null,op={}){const falha=async R=>{const x=await sequencia(semente,{...op,roteiro:R});return x.err.length>0&&(!igual||igual(x))};let R=(await sequencia(semente,{passos,...op})).acoes,n=2;
 while(R.length>=2){const t=Math.ceil(R.length/n);let cortou=false;
  for(let i=0;i<R.length;i+=t){const sem=R.slice(0,i).concat(R.slice(i+t));if(sem.length&&await falha(sem)){R=sem;n=Math.max(n-1,2);cortou=true;break}}
  if(!cortou){if(n>=R.length)break;n=Math.min(n*2,R.length)}}
 return R}
/* ---------- editor com rascunho aberto e formulário inteiro (LINHA-R01-VELHA, 2ª rodada) ----------
   De 2 a 3 estações no mesmo formulário: abrir, mexer no rascunho, outra estação concluir, confirmar, devolver ou reabrir, releitura no meio, salvar,
   F5, base ilegível, cópia velha por cima e relógio que volta. As funções do editor (fmAbrir, fmSalvar, fmStatus...) são as do produto.
   Oráculos: (1) coerência: confirmado ou concluído exige quem e quando, aberto não tem data de conclusão; (2) a base termina com a última edição de
   cada campo que alguém mudou, ou a lista da faixa diz o que ficou de fora; (3) edição que a vencedora não tinha visto só se perde com aviso. */
const FM_PARES={concluido:['concluidoEm','concluidoPor','concluidoPorId'],confirmado:['concluidoEm','concluidoPor','concluidoPorId','confirmadoEm','confirmadoPor','confirmadoPorId']};
function incoerente(f){const faltam=(FM_PARES[f.status]||[]).filter(k=>!f[k]);if(faltam.length)return`status ${f.status} sem ${faltam.join(', ')}`;
 if(f.status==='aberto'&&f.concluidoEm)return'status aberto com data de conclusão';if(f.status!=='confirmado'&&f.confirmadoEm)return`status ${f.status} com data de confirmação`;return''}
async function sequenciaForm(semente,{passos=30,roteiro=null,vaivem=semente%2===0}={}){
 const rnd=prng(semente),r=n=>Math.floor(rnd()*n),um=L=>L[r(L.length)],relogio={t:Date.parse('2026-12-23T10:00:00Z')},P=pasta(),log=[],err=[],E=[],nE=1+r(3),hist=[];
 for(let s=0;s<nE;s++)E.push(estacao('Estação '+(s+1),P,relogio,prng(semente*7+s+1)));
 for(const e of E)await e.abrir();
 const J=x=>JSON.stringify(x??null),FM=e=>e.ctx.App.fm||(e.ctx.App.fm={d:null,filtro:'abertos'}),vz=v=>v==null||v===''?null:v,
  st=f=>[f.status,vz(f.concluidoEm),vz(f.confirmadoEm)],ex=x=>{const a=((x||{}).aval||{}).i1||'',p=(x||{}).pend||'';return a||p?a+'·'+p:null},val=(f,k)=>k==='status'?st(f):k==='exec'?ex(f.exec):vz(f[k]);
 E[0].commit({k:'form',it:{id:'FM-1',titulo:'T0',status:'aberto',obs:'',confId:'',exec:null,ponto:'1',tarefas:[],fotos:[],devolucoes:[],criadoEm:'2026-12-23T09:00:00.000Z'}});await E[0].salvar();
 for(const e of E)await e.abrir();const foto=()=>{const b=P.base();if(b)hist.push({t:relogio.t,b})};foto();
 const campo=new Map(),edita=(k,s,v,viu,nada)=>{let c=campo.get(k);if(!c)campo.set(k,c=[]);c.push({s,v:J(v),viu:J(viu),nada})};
 const gerar=()=>{const dt=r(3000),s=r(nE),x=r(100);
  if(x<11)return{t:'abre',s,dt};if(x<30)return{t:'digita',s,dt,k:um(['titulo','titulo','obs']),v:vaivem?'T'+r(3):'V'+r(1e6)};if(x<34)return{t:'clicaExec',s,dt};if(x<40)return{t:'avalia',s,dt,v:um(['ok','nc',''])};if(x<43)return{t:'pend',s,dt,v:um(['','','P1','P2'])};
  if(x<50)return{t:'salvaExec',s,dt};if(x<62)return{t:'salva',s,dt};
  if(x<66)return{t:'conclui',s,dt};if(x<70)return{t:'confirma',s,dt};if(x<73)return{t:'devolve',s,dt};if(x<76)return{t:'reabre',s,dt};
  if(x<83)return{t:'rele',s,dt};if(x<90)return{t:'grava',s,dt};if(x<92)return{t:'F5',s,dt};if(x<94)return{t:'ilegivel',s,dt};if(x<98)return{t:'porCima',s,dt,h:r(hist.length)};return{t:'volta',s,dt,ms:1000+r(9000)}};
 const abre=e=>{e.ctx.fmAbrir('FM-1');e.toc={};return!!FM(e).d};
 const toca=(e,k)=>{const fm=FM(e);if(!(k in e.toc))e.toc[k]=val(fm.d,k);if(e.ctx.velhaToque)e.ctx.velhaToque(fm.foto,k)};   /* o que o ouvinte de digitação faz na tela */
 /* regra dura: "salvo" na tela e a fila (Store.data) tem o que a tela mostrava nos campos mexidos */
 const salvou=(e,s,ks,d)=>{const f=e.S.data.formularios.find(x=>x.id==='FM-1');for(const k of ks){if(!(k in e.toc))continue;if(J(val(f,k))!==J(val(d,k)))err.push(`${e.nome}: a tela disse salvo com ${k} = ${J(val(d,k))} e a fila ficou com ${J(val(f,k))}`);edita(k,s,val(d,k),e.toc[k],J(val(d,k))===J(e.toc[k])&&J(val(d,k))===J(val(e.antes||{},k)));delete e.toc[k]}};
 const status=(e,s,de,para)=>{const fm=FM(e);if(!fm.d&&!abre(e))return'';e.ctx.render();const d=JSON.parse(J(fm.d));if(fm.sujo||!de.includes(d.status))return'';const antes=st(d);e.antes=null;fm.execSujo=false;e.ctx.fmStatus(para,'x');clearTimeout(e.S.t);
  const f=e.S.data.formularios.find(x=>x.id==='FM-1');edita('status',s,st(f),antes);if(para==='concluido'){salvou(e,s,['exec'],d);if(!campo.has('exec')||!campo.get('exec').some(c=>c.s===s))edita('exec',s,val(d,'exec'),val(d,'exec'),true)}e.ctx.render();return para};
 const executa=async a=>{const s=a.s,e=E[s];if(!e)return'';const fm=FM(e);e.toc=e.toc||{};
  if(a.t==='abre')return abre(e)?'abre o formulário':'';
  if(['digita','avalia','pend'].includes(a.t)){if(!fm.d&&!abre(e))return'';if(fm.d.status!=='aberto')return'';if(!Object.keys(e.toc).length)e.ctx.render();if(fm.d.status!=='aberto')return'';
   if(a.t==='digita'){toca(e,a.k);fm.d[a.k]=a.v;fm.sujo=true;return`digita ${a.k} = ${a.v} (rascunho)`}
   toca(e,'exec');fm.d.exec=JSON.parse(J(fm.d.exec||{aval:{}}));if(a.t==='avalia')fm.d.exec.aval={...fm.d.exec.aval,i1:a.v};else fm.d.exec.pend=a.v;fm.execSujo=true;return a.t==='avalia'?`avalia o item: ${a.v||'desmarca'}`:`pendência: ${a.v||'apaga'}`}
  if(a.t==='clicaExec'){if(!fm.d)return'';fm.d.exec=fm.d.exec||{aval:{},pend:''};fm.d.desvio=fm.d.desvio||{plano:'',acao:''};return'a tela normaliza exec e desvio vazios'}
  if(a.t==='salva'){if(!fm.d)return'';const d=JSON.parse(J(fm.d));e.antes=JSON.parse(J(e.S.data.formularios.find(x=>x.id==='FM-1')));e.ctx.fmSalvar();clearTimeout(e.S.t);salvou(e,s,['titulo','obs','exec'],d);return'salva o formulário inteiro'}
  if(a.t==='salvaExec'){if(!fm.d||fm.d.status!=='aberto')return'';const d=JSON.parse(J(fm.d));e.antes=JSON.parse(J(e.S.data.formularios.find(x=>x.id==='FM-1')));fm.execSujo=false;e.ctx.fmGravarExec('Avaliação salva');clearTimeout(e.S.t);salvou(e,s,['exec'],d);return'salva a avaliação'}
  if(a.t==='conclui')return status(e,s,['aberto'],'concluido');if(a.t==='confirma')return status(e,s,['concluido'],'confirmado');
  if(a.t==='devolve')return status(e,s,['concluido'],'devolvido');if(a.t==='reabre')return status(e,s,['concluido'],'aberto');
  if(a.t==='rele'){await e.S.reload();await e.quieto();e.ctx.render();return'a página relê a base (rascunho aberto fica)'}
  if(a.t==='grava'){await e.salvar();foto();return'grava'}
  if(a.t==='F5'){relogio.t+=50;await e.abrir();e.toc={};return'F5'}
  if(a.t==='ilegivel'){P.ilegivel=!P.ilegivel;return P.ilegivel?'base ilegível':'base volta'}
  if(a.t==='volta'){relogio.t-=a.ms;return`o relógio volta ${a.ms} ms`}
  if(a.t==='porCima'){const h=hist[Math.min(a.h,hist.length-1)],b=P.base();if(!h||!b)return'';const v=JSON.parse(J(h.b));v.rev=(b.rev||0)+1;v.revId='por-cima-'+log.length;P.gravar(v);return'outra estação grava por cima (cópia velha)'}
  return''};
 const acoes=[],confere=q=>{const f=((P.base()||{}).formularios||[]).find(x=>x.id==='FM-1'),t=f&&incoerente(f);if(t)err.push(q+': '+t)};
 for(let i=0;i<(roteiro?roteiro.length:passos);i++){const a=roteiro?roteiro[i]:gerar();relogio.t+=a.dt||0;const feito=await executa(a);if(!feito)continue;acoes.push(a);log.push(`${acoes.length-1} · ${E[a.s].nome}: ${feito}`);if(a.t==='grava')confere('passo '+(acoes.length-1))}
 P.ilegivel=false;for(let volta=0;volta<6;volta++){for(const e of E){relogio.t+=50;await e.abrir();await e.salvar()}let ok=true;for(const e of E)if(e.S.queue.length||await e.perdidas())ok=false;if(ok)break}
 confere('fim');const f=(P.base().formularios||[]).find(x=>x.id==='FM-1')||{};return{log,acoes,base:f,nE,vaivem,...confereFim({campo,val:k=>val(f,k),E,err,vaivem,k:'form'})}}
/* mexer e deixar o campo como a tela e a página já tinham não é edição: a de outra estação, que ela ainda não leu, segue valendo */
/* fim comum aos editores: a base termina com a última edição de cada campo, ou há aviso; edição que a vencedora não viu só se perde com aviso (só
   com valores únicos: no vai e volta o valor não identifica a edição); o aviso só fala do que duas estações mexeram */
function confereFim({campo,val,E,err,vaivem,k:tipo}){const J=x=>JSON.stringify(x??null),N=E.flatMap(notas),R={velhaCalada:[],perdaCalada:[],voltou:[]};
 for(const e of E)if(e.S.queue.length)err.push(e.nome+': fila presa');
 for(const[k,c0]of campo){const c=c0.filter(x=>!x.nada);if(!c.length)continue;const v=J(val(k)),av=N.some(n=>n.k===tipo&&n.g===k);if(av)continue;
  /* limite conhecido: a última edição devolveu o campo ao valor que a outra estação já via, e ela mexeu em outro campo; a base não diz que o campo foi e voltou */
  if(v!==c[c.length-1].v&&c.some(x=>x.v===v&&x.s!==c[c.length-1].s&&c.some(y=>y.s===x.s&&y.viu===c[c.length-1].v))){R.voltou.push(k);continue}
  if(v!==c[c.length-1].v){R.velhaCalada.push(k);err.push(`${k}: a base ficou com ${v}, a última edição foi ${c[c.length-1].v}, sem aviso`);continue}
  if(vaivem||k==='exec')continue;const viu=new Set();let i=c.length-1;while(i>=0&&!viu.has(i)){viu.add(i);const w=c[i].viu,de=i;i=-1;for(let j=de-1;j>=0;j--)if(c[j].v===w){i=j;break}}
  const dono=c[c.length-1].s;c.forEach((x,j)=>{if(x.s!==dono&&!viu.has(j)&&x.v!==v&&x.v!==x.viu&&!c.slice(j+1).some(y=>y.viu===x.v)){R.perdaCalada.push(k);err.push(`${k}: a edição ${x.v} se perdeu sem aviso`)}})}
 for(const n of N){if(n.t==='volta')continue;const c=campo.get(n.g);if(!(c&&new Set(c.map(x=>x.s)).size>1))err.push('aviso falso de conflito: '+J([n.g,n.txt]))}   /* 'volta' é a dúvida declarada */
 return{err,notas:E.map(notas),E,...R}}
/* ---------- os outros editores que usam a foto: posto, área, checklist, item e tabela do catálogo da limpeza ----------
   A tela é imitada: pinta com o que a página tem, o campo tocado mantém o digitado, salvar manda o registro inteiro. Valores que vão e voltam */
const EDITORES={posto:{k:'posto',id:'OP1-A',f:['nota','area'],op:it=>({k:'posto',it})},area:{k:'area',id:'embalagem',f:['nome'],op:it=>({k:'area',it})},chk:{k:'chk',id:'CK-1',f:['titulo','frequencia'],op:it=>({k:'chk',it:{ativo:true,...it}})},
 item:{k:'cil.item',id:'SEG-01',f:['min','crit'],op:it=>({k:'cil',t:'item',it})},tabela:{k:'cil.item',id:'SEG-01',f:['min','crit'],op:it=>({k:'cil',t:'item',it}),tabela:1}};
async function sequenciaEditor(semente,{passos=26,roteiro=null,vaivem=semente%2===0}={}){
 const rnd=prng(semente),r=n=>Math.floor(rnd()*n),um=L=>L[r(L.length)],relogio={t:Date.parse('2026-12-23T10:00:00Z')},P=pasta(),log=[],err=[],E=[],qual=um(Object.keys(EDITORES)),ed=EDITORES[qual],nE=1+r(2);
 for(let s=0;s<nE;s++)E.push(estacao('Estação '+(s+1),P,relogio,prng(semente*7+s+1)));for(const e of E)await e.abrir();
 const J=x=>JSON.stringify(x??null),um0=ed.k==='chk'?{id:ed.id,titulo:'V0',frequencia:'turno',ativo:true}:null;E[0].commit(um0?{k:'chk',it:um0}:{k:'ponto',it:{id:'1',nome:'Um'}});await E[0].salvar();for(const e of E)await e.abrir();
 const al={k:ed.k,id:ed.id},op0=ed.op({id:ed.id}),tela=(e,D)=>{e.ctx.x=[D,op0,al];return JSON.parse(vm.runInContext('JSON.stringify(velhaTela(...x)||{})',e.ctx))},
  val=(e,D,k)=>{const v=tela(e,D)[k];return v===''?null:v??null},campo=new Map(),chave=g=>ed.tabela?ed.id+'|'+g:g;
 const pinta=e=>{const t=e.ed;if(!t)return;t.F=vm.runInContext('(i,a)=>velhaFoto(i,a)',e.ctx)(ed.id,t.F);if(ed.tabela)t.F.tabela=1;for(const k of ed.f)if(!(k in t.toc))t.v[k]=val(e,e.S.data,k)};
 const gerar=()=>{const dt=r(3000),s=r(nE),x=r(100),k=um(ed.f);
  if(x<8)return{t:'abre',s,dt};if(x<42)return{t:'digita',s,dt,k,v:k==='min'?(vaivem?5+r(3):100+r(1e6)):vaivem?'V'+r(3):'V'+r(1e6)};if(x<62)return{t:'salva',s,dt};if(x<78)return{t:'rele',s,dt};if(x<94)return{t:'grava',s,dt};if(x<97)return{t:'F5',s,dt};return{t:'ilegivel',s,dt}};
 const executa=async a=>{const s=a.s,e=E[s];if(!e)return'';
  if(a.t==='abre'){e.ed={F:null,toc:{},v:{}};pinta(e);return'abre '+qual}
  if(a.t==='digita'){if(!e.ed){e.ed={F:null,toc:{},v:{}};pinta(e)}const t=e.ed;if(!(a.k in t.toc))t.toc[a.k]=t.v[a.k];if(e.ctx.velhaToque)e.ctx.velhaToque(t.F,chave(a.k));t.v[a.k]=a.v;return`digita ${a.k} = ${a.v}`}
  if(a.t==='salva'){const t=e.ed;if(!t)return'';const it={id:ed.id,...t.v},antes=Object.fromEntries(ed.f.map(k=>[k,val(e,e.S.data,k)]));e.S.commit(ed.op(JSON.parse(J(it))),{silencio:true,foto:t.F});clearTimeout(e.S.t);
   for(const k of Object.keys(t.toc)){const v=val(e,e.S.data,k);if(J(v)!==J(t.v[k]))err.push(`${e.nome}: a tela disse salvo com ${k} = ${J(t.v[k])} e a fila ficou com ${J(v)}`);if(!campo.has(k))campo.set(k,[]);campo.get(k).push({s,v:J(t.v[k]),viu:J(t.toc[k]),nada:J(t.v[k])===J(t.toc[k])&&J(t.v[k])===J(antes[k])})}t.toc={};pinta(e);
   for(const k of ed.f)if(J(t.v[k])!==J(val(e,e.S.data,k)))err.push(`${e.nome}: depois de salvo a tela mostra ${k} = ${J(t.v[k])} e a fila tem outro`);return'salva '+J(it)}
  if(a.t==='rele'){await e.S.reload();await e.quieto();pinta(e);return'a página relê a base'}
  if(a.t==='grava'){await e.salvar();return'grava'}if(a.t==='F5'){relogio.t+=50;await e.abrir();e.ed=null;return'F5'}
  P.ilegivel=!P.ilegivel;return P.ilegivel?'base ilegível':'base volta'};
 const acoes=[];for(let i=0;i<(roteiro?roteiro.length:passos);i++){const a=roteiro?roteiro[i]:gerar();relogio.t+=a.dt||0;const feito=await executa(a);if(feito){acoes.push(a);log.push(`${acoes.length-1} · ${E[a.s].nome}: ${feito}`)}}
 P.ilegivel=false;for(let volta=0;volta<6;volta++){for(const e of E){relogio.t+=50;await e.abrir();await e.salvar()}let ok=true;for(const e of E)if(e.S.queue.length||await e.perdidas())ok=false;if(ok)break}
 return{log,acoes,qual,nE,vaivem,...confereFim({campo,val:k=>val(E[0],P.base(),k),E,err,vaivem,k:ed.k})}}
export {sequenciaEditor,sequenciaForm,incoerente,notas,sequencia,menor,estacao,pasta,prng};
