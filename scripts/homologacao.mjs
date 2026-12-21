// Checklist de homologação: página HTML interativa por versão, fora do produto (ver homologacao/LEIAME.md).
// Uso:
//   node scripts/homologacao.mjs nova            cria homologacao/<versão atual>.json (esqueleto a completar)
//   node scripts/homologacao.mjs [versão]        gera homologacao/Homologacao-<versão>.html de cada .json (ou só da versão)
//                                                e, se o .json tem o bloco "implantacao", também homologacao/Implantacao-<versão>.html
//   node scripts/homologacao.mjs --verificar     falha se algum HTML não bate com o seu .json
// A página não lê nem grava bases, não acessa a rede e guarda as respostas só no navegador.
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const PASTA=path.join(RAIZ,'homologacao');
const TIPOS=['teste','decisao','material','dev','pedido'];

export function validar(doc){
 const erros=[];
 if(!/^\d+\.\d+\.\d+$/.test(doc.versao||''))erros.push('versao inválida');
 if(!doc.titulo)erros.push('titulo vazio');
 if(!Array.isArray(doc.grupos)||!doc.grupos.length)erros.push('sem grupos');
 const gids=new Set();
 for(const g of doc.grupos||[]){
  if(!/^[a-z][a-z0-9-]*$/.test(g.id||''))erros.push('grupo com id inválido: '+g.id);
  if(gids.has(g.id))erros.push('grupo repetido: '+g.id);gids.add(g.id);
  if(!g.nome)erros.push('grupo sem nome: '+g.id);
  const ids=new Set();
  for(const it of g.itens||[]){
   const ref=g.id+':'+it.id;
   if(!it.id)erros.push('item sem id em '+g.id);
   if(ids.has(it.id))erros.push('item repetido: '+ref);ids.add(it.id);
   if(!TIPOS.includes(it.t))erros.push('tipo inválido em '+ref+': '+it.t);
   if(!it.tit)erros.push('item sem título: '+ref);
   if(it.t==='decisao'&&!(Array.isArray(it.op)&&it.op.length>=2))erros.push('decisão sem opções: '+ref);
  }
 }
 if(doc.implantacao)erros.push(...validarImplantacao(doc.implantacao));
 return erros;
}

// Roteiro de implantação: bloco opcional {passos:[{id,tit,como}], porAparelho:[{id,tit,como}]} no .json da versão.
export function validarImplantacao(imp){
 const erros=[];
 if(!imp||typeof imp!=='object')return ['implantacao inválida'];
 for(const k of ['passos','porAparelho']){
  if(imp[k]!=null&&!Array.isArray(imp[k])){erros.push('implantacao.'+k+' não é lista');continue}
  const ids=new Set();
  for(const p of imp[k]||[]){
   const ref=k+':'+(p.id||'?');
   if(!/^[A-Z][A-Z0-9-]*$/.test(p.id||''))erros.push('passo com id inválido: '+ref);
   if(ids.has(p.id))erros.push('passo repetido: '+ref);ids.add(p.id);
   if(!p.tit)erros.push('passo sem título: '+ref);
  }
 }
 if(!(imp.passos||[]).length&&!(imp.porAparelho||[]).length)erros.push('implantacao sem passos');
 return erros;
}

export function gerarHtml(doc){
 const erros=validar(doc);
 if(erros.length)throw new Error('homologacao/'+doc.versao+'.json: '+erros.join('; '));
 const dados=JSON.stringify(doc).replace(/</g,'\\u003c');
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 return String.raw`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.titulo)}</title>
<!-- Gerado por scripts/homologacao.mjs a partir de homologacao/${esc(doc.versao)}.json. Não editar à mão. -->
<style>
:root{color-scheme:light dark;--bg:light-dark(#d5dbe0,#16191c);--card:light-dark(#fff,#20252a);--ink:light-dark(#0b0d0f,#eef1f3);--mut:light-dark(#4b5560,#a7b1ba);--ln:light-dark(#b9c2c9,#343b42);--red:#e8251a;--ok:light-dark(#11703a,#5fd08b);--par:light-dark(#8a5a00,#f0b64a);--sel:light-dark(#0b0d0f,#eef1f3);--seli:light-dark(#fff,#0b0d0f);--fonte:"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 var(--fonte);overflow-x:clip;padding-bottom:96px}
h1,h2,h3{font-family:var(--fonte);font-weight:700;line-height:1.15;margin:0}
.wrap{max-width:1240px;margin:0 auto;padding:0 16px}
header{background:#0b0d0f;color:#eef1f3;padding:28px 0 22px}
header h1{font-size:clamp(26px,4.6vw,42px)}
header p{color:#a7b1ba;margin:8px 0 0;max-width:70ch}
header a.lk{color:#eef1f3;font-weight:600;display:inline-flex;align-items:center;min-height:44px}
.top{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:24px;align-items:end}
.leit{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.leit div{background:#1c2126;border-radius:8px;padding:10px 12px}
.leit b{display:block;font:700 30px/1 var(--fonte)}
.leit span{font-size:13px;color:#a7b1ba}
.leit .f b{color:#ff5a4f}
.barra{height:10px;background:#2a3036;border-radius:99px;overflow:hidden;margin-top:14px;display:flex}
.barra i{display:block;height:100%}
.meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;padding:16px 0}
label{font-size:13px;color:var(--mut);display:block}
input,textarea{font:16px var(--fonte);color:var(--ink);background:var(--card);border:1px solid var(--ln);border-radius:8px;padding:10px;width:100%;margin-top:4px}
textarea{min-height:44px;resize:vertical}
:focus-visible{outline:3px solid var(--red);outline-offset:2px}
nav{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--ln)}
.scroll{overflow-x:auto;display:flex;gap:6px;padding:10px 0}
.chip{flex:none;border:1px solid var(--ln);background:var(--card);color:var(--ink);border-radius:99px;padding:10px 14px;font:600 14px var(--fonte);cursor:pointer;min-height:44px;display:inline-flex;align-items:center;gap:6px}
.chip.on{background:var(--sel);color:var(--seli);border-color:var(--sel)}
.chip small{font-weight:400;opacity:.8}
.filtros{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 10px;align-items:center}
.filtros input{max-width:260px;margin:0}
section{padding:22px 0 6px;scroll-margin-top:190px}
section>h2{font-size:26px}
section>p{color:var(--mut);margin:4px 0 12px}
.it{background:var(--card);border:1px solid var(--ln);border-radius:10px;padding:14px;margin:0 0 10px;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px}
.it.ok{border-left:6px solid var(--ok)}.it.par{border-left:6px solid var(--par)}.it.fal{border-left:6px solid var(--red)}.it.feito{border-left:6px solid var(--mut)}
.id{font:700 13px var(--fonte);color:var(--mut)}
.pr{font:700 12px var(--fonte);border-radius:4px;padding:1px 6px;margin-left:6px;border:1px solid var(--ln)}
.pr.P0,.pr.P1{background:var(--red);color:#fff;border-color:var(--red)}
.it h3{font-size:18px;margin:2px 0 6px}
.it p{margin:4px 0;font-size:15px}
.it p b{font-weight:600}
details summary{cursor:pointer;color:var(--mut);font-size:14px}
.seg{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.seg button{flex:1 1 auto;min-height:44px;border:1px solid var(--ln);background:var(--card);color:var(--ink);border-radius:8px;padding:8px 10px;font:600 14px var(--fonte);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--sel);color:var(--seli);border-color:var(--sel)}
.seg button.ok[aria-pressed=true]{background:var(--ok);border-color:var(--ok);color:#fff}
.seg button.fal[aria-pressed=true]{background:var(--red);border-color:var(--red);color:#fff}
.seg button.par[aria-pressed=true]{background:var(--par);border-color:var(--par);color:#fff}
.seg.col{flex-direction:column}.seg.col button{text-align:left}
.it.pedido{grid-template-columns:minmax(0,1fr)}
.it.pedido textarea{min-height:96px}
.rodape{position:fixed;left:0;right:0;bottom:0;background:#0b0d0f;color:#eef1f3;z-index:6}
.rodape .wrap{display:flex;gap:10px;align-items:center;padding-top:10px;padding-bottom:10px;flex-wrap:wrap}
.rodape span{flex:1;font-size:14px;color:#a7b1ba}
.bt{min-height:44px;border-radius:8px;border:0;padding:10px 16px;font:700 15px var(--fonte);cursor:pointer}
.bt.p{background:var(--red);color:#fff}.bt.s{background:#2a3036;color:#eef1f3}
.dlg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9;display:none;padding:16px}
.dlg.on{display:grid;place-items:center}
.dlg>div{background:var(--card);color:var(--ink);border-radius:12px;padding:18px;width:min(900px,100%);max-height:92vh;display:flex;flex-direction:column;gap:10px}
.dlg textarea{flex:1;min-height:50vh;font:13px/1.45 ui-monospace,Consolas,monospace}
.dlg .acoes{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.msg{font-size:14px;color:var(--ok)}
.vazio{color:var(--mut);padding:10px 0}
@media(max-width:760px){.top,.it{grid-template-columns:minmax(0,1fr)}.leit b{font-size:24px}.rodape span{flex:1 1 100%}.rodape .bt{flex:1}body{padding-bottom:130px}}
@media print{nav,.rodape,.seg button[aria-pressed=false]{display:none}body{padding:0}.it{break-inside:avoid}}
</style>
</head>
<body>
<header><div class="wrap top">
 <div><h1>${esc(doc.titulo)}</h1>
 <p>Marque cada item ao testar e escreva o que viu ou o que falta. As respostas ficam neste navegador. No fim, gere o relatório e mande para o Claude.</p>${doc.implantacao?'<p><a class="lk" href="Implantacao-'+esc(doc.versao)+'.html">Roteiro de implantação por aparelho →</a></p>':''}</div>
 <div><div class="leit" id="leit"></div><div class="barra" id="barra"></div></div>
</div></header>
<div class="wrap">
 <div class="meta">
  <div><label for="mTest">Quem testou (ID do cadastro)</label><input id="mTest" autocomplete="off"></div>
  <div><label for="mData">Data</label><input id="mData" type="date"></div>
  <div><label for="mAmb">Pasta / computador</label><input id="mAmb" placeholder="ex.: pasta de rede, PC da linha"></div>
  <div><label for="mNav">Navegador</label><input id="mNav" placeholder="ex.: Edge corporativo"></div>
  <div><label for="mCel">Celular(es)</label><input id="mCel" placeholder="ex.: ADM Android 13"></div>
 </div>
</div>
<nav><div class="wrap"><div class="scroll" id="grupos"></div>
 <div class="filtros"><button class="chip on" data-f="todos">Todos</button><button class="chip" data-f="sem">Sem resposta</button><button class="chip" data-f="acao">Falhou ou parcial</button><input id="busca" type="search" placeholder="Buscar ID ou texto" aria-label="Buscar"></div>
</div></nav>
<main class="wrap" id="lista"></main>
<div class="rodape"><div class="wrap"><span id="resumo"></span><button class="bt s" id="bLimpar">Limpar respostas</button><button class="bt p" id="bRel">Gerar relatório</button></div></div>
<div class="dlg" id="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><div>
 <h2 id="dlgT">Relatório técnico</h2>
 <p style="margin:0;color:var(--mut)">Copie e cole na conversa com o Claude, ou baixe o arquivo .md.</p>
 <textarea id="rel" readonly aria-label="Relatório"></textarea>
 <div class="acoes"><button class="bt p" id="bCopiar">Copiar</button><button class="bt s" id="bBaixar">Baixar .md</button><button class="bt s" id="bFechar">Fechar</button><span class="msg" id="msg" role="status"></span></div>
</div></div>
<div class="dlg" id="dlgL" role="dialog" aria-modal="true" aria-labelledby="dlgLT"><div style="max-width:420px">
 <h2 id="dlgLT">Apagar todas as respostas?</h2><p>As marcações e observações deste navegador serão apagadas.</p>
 <div class="acoes"><button class="bt p" id="bLsim">Apagar</button><button class="bt s" id="bLnao">Cancelar</button></div>
</div></div>
<script>
{
const DOC=${dados};
const G=DOC.grupos;
const K='vac-homolog-'+DOC.versao;
const OPT={teste:[['ok','OK','ok'],['par','Parcial','par'],['fal','Falhou','fal'],['nt','Não testei','']],material:[['vou','Vou enviar',''],['env','Enviado',''],['na','Não se aplica','']],dev:[['alta','Alta',''],['media','Média',''],['baixa','Baixa',''],['nao','Não fazer','']],pedido:[]};
const NOME={ok:'OK',par:'Parcial',fal:'Falhou',nt:'Não testei',vou:'Vou enviar',env:'Enviado',na:'Não se aplica',alta:'Alta',media:'Média',baixa:'Baixa',nao:'Não fazer'};
let S={meta:{},r:{}};
try{const x=JSON.parse(localStorage.getItem(K)||'null');if(x&&x.r)S=x}catch(e){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=i=>document.getElementById(i);
const todos=G.flatMap(g=>g.itens.map(it=>({...it,g:g.id,gn:g.nome})));
const marcaveis=todos.filter(it=>it.t!=='pedido');
const chave=it=>it.g+':'+it.id;
let filtro='todos',busca='',grupo='';
function salvar(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
function resp(it){return S.r[chave(it)]||{}}
function feito(it){const r=resp(it);return it.t==='pedido'?!!(r.n&&r.n.trim()):!!r.s}
function opcoes(it){if(it.t==='decisao')return it.op.map((o,i)=>['o'+i,o,'']);return OPT[it.t]}
function rotulo(it,v){if(!v)return '';if(it.t==='decisao'){const i=+v.slice(1);return it.op[i]||v}return NOME[v]||v}
function classe(it){if(it.t==='pedido')return 'pedido'+(feito(it)?' feito':'');const v=resp(it).s;if(!v)return '';if(v==='ok')return 'ok';if(v==='par')return 'par';if(v==='fal')return 'fal';return 'feito'}
function card(it){
 const r=resp(it),k=esc(chave(it)),op=opcoes(it),col=it.t==='decisao';
 const nota='<label for="n-'+k+'">'+(it.t==='pedido'?'Um pedido por linha':it.t==='decisao'?'Comentário':it.t==='dev'?'Observação':'O que viu / o que falta')+'</label><textarea id="n-'+k+'" data-n="1" rows="2">'+esc(r.n||'')+'</textarea>';
 return '<article class="it '+classe(it)+'" data-k="'+k+'"><div>'+
 '<div class="id">'+esc(it.id)+(it.prio?'<span class="pr '+esc(it.prio)+'">'+esc(it.prio)+'</span>':'')+(it.estado?' · '+esc(it.estado):'')+'</div>'+
 '<h3>'+esc(it.tit)+'</h3>'+
 (it.oque&&it.t!=='teste'?'<p>'+esc(it.oque)+'</p>':'')+
 (it.oque&&it.t==='teste'?'<details><summary>O que é</summary><p>'+esc(it.oque)+'</p></details>':'')+
 (it.como?'<p><b>Como testar:</b> '+esc(it.como)+'</p>':'')+
 (it.esp?'<p><b>Esperado:</b> '+esc(it.esp)+'</p>':'')+
 (it.t==='pedido'?nota+'</div>':'</div><div><div class="seg'+(col?' col':'')+'" role="group" aria-label="Resultado de '+esc(it.id)+'">'+
 op.map(([v,t,c])=>'<button type="button" class="'+c+'" data-v="'+v+'" aria-pressed="'+(r.s===v)+'">'+esc(t)+'</button>').join('')+
 '</div>'+nota+'</div>')+'</article>';
}
function passa(it){
 const r=resp(it);
 if(grupo&&it.g!==grupo)return false;
 if(filtro==='sem'&&feito(it))return false;
 if(filtro==='acao'&&!(r.s==='fal'||r.s==='par'))return false;
 if(busca){const t=(it.id+' '+it.tit+' '+(it.oque||'')+' '+(it.como||'')).toLowerCase();if(!t.includes(busca))return false}
 return true;
}
function desenhar(){
 $('lista').innerHTML=G.map(g=>{const its=g.itens.map(it=>({...it,g:g.id})).filter(passa);if(!its.length)return '';return '<section id="'+g.id+'"><h2>'+esc(g.nome)+'</h2><p>'+esc(g.desc||'')+'</p>'+its.map(card).join('')+'</section>'}).join('')||'<p class="vazio">Nada com este filtro.</p>';
 contar();
}
function contar(){
 const c={ok:0,par:0,fal:0,resp:0};
 for(const it of marcaveis){const s=resp(it).s;if(s){c.resp++;if(c[s]!=null)c[s]++}}
 const n=marcaveis.length||1;
 $('leit').innerHTML=[[c.resp+'/'+marcaveis.length,'respondidos',''],[c.ok,'OK',''],[c.par,'parciais',''],[c.fal,'falharam','f']].map(([b,s,f])=>'<div class="'+f+'"><b>'+b+'</b><span>'+s+'</span></div>').join('');
 const pc=x=>(100*x/n)+'%';
 $('barra').innerHTML='<i style="width:'+pc(c.ok)+';background:#5fd08b"></i><i style="width:'+pc(c.par)+';background:#f0b64a"></i><i style="width:'+pc(c.fal)+';background:#e8251a"></i><i style="width:'+pc(c.resp-c.ok-c.par-c.fal)+';background:#a7b1ba"></i>';
 const ped=todos.filter(it=>it.t==='pedido'&&feito(it)).length;
 $('resumo').textContent=c.resp+' de '+marcaveis.length+' respondidos · '+c.fal+' falharam · '+c.par+' parciais'+(ped?' · '+ped+' com pedidos novos':'');
 $('grupos').innerHTML='<button class="chip'+(grupo?'':' on')+'" data-g="">Todos os grupos</button>'+G.map(g=>{const f=g.itens.filter(it=>feito({...it,g:g.id})).length;return '<button class="chip'+(grupo===g.id?' on':'')+'" data-g="'+g.id+'">'+esc(g.nome)+' <small>'+f+'/'+g.itens.length+'</small></button>'}).join('');
}
$('lista').addEventListener('click',e=>{
 const b=e.target.closest('.seg button');if(!b)return;
 const art=b.closest('.it'),k=art.dataset.k,v=b.dataset.v;
 const r=S.r[k]||(S.r[k]={});r.s=r.s===v?'':v;r.t=new Date().toISOString();
 salvar();
 art.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===r.s)));
 art.className='it '+classe(todos.find(it=>chave(it)===k));
 contar();
});
$('lista').addEventListener('input',e=>{
 if(!e.target.dataset.n)return;const art=e.target.closest('.it'),k=art.dataset.k;
 (S.r[k]||(S.r[k]={})).n=e.target.value;salvar();
 const it=todos.find(x=>chave(x)===k);if(it.t==='pedido'){art.className='it '+classe(it);contar()}
});
$('grupos').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;grupo=b.dataset.g;desenhar();const alvo=grupo?$(grupo):$('lista');alvo&&alvo.scrollIntoView({block:'start'})});
document.querySelector('.filtros').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;filtro=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));desenhar()});
$('busca').addEventListener('input',e=>{busca=e.target.value.trim().toLowerCase();desenhar()});
['mTest','mData','mAmb','mNav','mCel'].forEach(i=>{const el=$(i);el.value=S.meta[i]||'';el.addEventListener('input',()=>{S.meta[i]=el.value;salvar()})});
if(!S.meta.mData){const d=new Date();$('mData').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');S.meta.mData=$('mData').value}
function linha(it){const r=resp(it);return '- **'+it.id+'** · '+it.tit+(r.s?' → **'+rotulo(it,r.s)+'**':'')+(r.n?'\n  - '+r.n.trim().replace(/\n+/g,'\n  - '):'')}
function relatorio(){
 const m=S.meta,L=[];
 L.push('# Relatório · '+DOC.titulo,'');
 L.push('- Testador: '+(m.mTest||'—'),'- Data: '+(m.mData||'—'),'- Pasta / computador: '+(m.mAmb||'—'),'- Navegador: '+(m.mNav||'—'),'- Celular(es): '+(m.mCel||'—'),'- Gerado em: '+new Date().toLocaleString('pt-BR'),'');
 L.push('## Resumo por grupo','','| Grupo | Itens | Respondidos | OK | Parcial | Falhou |','|---|---|---|---|---|---|');
 for(const g of G){const its=g.itens.map(it=>({...it,g:g.id}));const c=s=>its.filter(it=>resp(it).s===s).length;L.push('| '+g.nome+' | '+its.length+' | '+its.filter(feito).length+' | '+(c('ok')||'')+' | '+(c('par')||'')+' | '+(c('fal')||'')+' |')}
 L.push('');
 const ped=todos.filter(it=>it.t==='pedido'&&feito(it));
 L.push('## Pedidos novos ('+ped.length+')','');ped.forEach(it=>L.push(linha(it)));if(!ped.length)L.push('Nenhum.');L.push('');
 const fal=todos.filter(it=>resp(it).s==='fal'),par=todos.filter(it=>resp(it).s==='par');
 L.push('## Ação necessária: falhou ('+fal.length+')','');fal.forEach(it=>L.push(linha(it)));if(!fal.length)L.push('Nenhum.');L.push('');
 L.push('## Ação necessária: parcial ('+par.length+')','');par.forEach(it=>L.push(linha(it)));if(!par.length)L.push('Nenhum.');L.push('');
 const dec=todos.filter(it=>it.t==='decisao');
 if(dec.length){L.push('## Decisões','');dec.forEach(it=>L.push(linha(it)+(resp(it).s?'':' → sem resposta')));L.push('')}
 const mat=todos.filter(it=>it.t==='material');
 if(mat.length){L.push('## Material','');mat.forEach(it=>L.push(linha(it)+(resp(it).s?'':' → sem resposta')));L.push('')}
 const dev=todos.filter(it=>it.t==='dev');
 if(dev.length){L.push('## Prioridade de desenvolvimento','');
  for(const p of ['alta','media','baixa','nao']){const its=dev.filter(it=>resp(it).s===p);if(its.length){L.push('### '+NOME[p]);its.forEach(it=>L.push(linha(it)));L.push('')}}
  const devS=dev.filter(it=>!resp(it).s);if(devS.length)L.push('Sem prioridade: '+devS.map(it=>it.id).join(', '),'')}
 const ok=todos.filter(it=>resp(it).s==='ok');
 L.push('## Aprovados ('+ok.length+')','');ok.forEach(it=>L.push(linha(it)));L.push('');
 const nt=todos.filter(it=>resp(it).s==='nt');if(nt.length){L.push('## Não testados ('+nt.length+')','');nt.forEach(it=>L.push(linha(it)));L.push('')}
 const sem=todos.filter(it=>it.t==='teste'&&!resp(it).s);L.push('## Testes sem resposta ('+sem.length+')','',sem.map(it=>it.id).join(', ')||'Nenhum.','');
 L.push('---','Checklist de homologação '+DOC.versao+' ('+DOC.data+'). '+todos.length+' itens em '+G.length+' grupos.');
 return L.join('\n');
}
$('bBaixar').hidden=window.top!==window.self; // dentro de outro quadro o download é bloqueado: fica o Copiar
$('bRel').onclick=()=>{$('rel').value=relatorio();$('msg').textContent='';$('dlg').classList.add('on');$('bCopiar').focus()};
$('bFechar').onclick=()=>$('dlg').classList.remove('on');
$('bCopiar').onclick=async()=>{try{await navigator.clipboard.writeText($('rel').value);$('msg').textContent='Copiado.'}catch(e){$('rel').select();$('msg').textContent='Selecionado: use Ctrl+C.'}};
$('bBaixar').onclick=()=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('rel').value],{type:'text/markdown'}));a.download='homologacao-'+DOC.versao+'-'+(S.meta.mData||'hoje')+'.md';a.click();$('msg').textContent='Arquivo gerado.'}catch(e){$('msg').textContent='Não deu para baixar: use Copiar.'}};
$('bLimpar').onclick=()=>$('dlgL').classList.add('on');
$('bLnao').onclick=()=>$('dlgL').classList.remove('on');
$('bLsim').onclick=()=>{S={meta:{mData:S.meta.mData},r:{}};salvar();['mTest','mAmb','mNav','mCel'].forEach(i=>$(i).value='');$('dlgL').classList.remove('on');desenhar()};
addEventListener('keydown',e=>{if(e.key==='Escape'){$('dlg').classList.remove('on');$('dlgL').classList.remove('on')}});
desenhar();
}
</script>
</body>
</html>
`;
}

export function gerarImplantacaoHtml(doc){
 const erros=doc.implantacao?validarImplantacao(doc.implantacao):['sem bloco implantacao'];
 if(erros.length)throw new Error('homologacao/'+doc.versao+'.json (implantacao): '+erros.join('; '));
 const dados=JSON.stringify({versao:doc.versao,linha:doc.linha||'',data:doc.data||'',passos:doc.implantacao.passos||[],porAparelho:doc.implantacao.porAparelho||[]}).replace(/</g,'\\u003c');
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const titulo='Implantação · plataforma '+doc.versao+(doc.linha?' · Linha '+doc.linha:'');
 return String.raw`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<!-- Gerado por scripts/homologacao.mjs a partir do bloco "implantacao" de homologacao/${esc(doc.versao)}.json. Não editar à mão. -->
<style>
:root{color-scheme:light dark;--bg:light-dark(#d5dbe0,#16191c);--card:light-dark(#fff,#20252a);--ink:light-dark(#0b0d0f,#eef1f3);--mut:light-dark(#4b5560,#a7b1ba);--ln:light-dark(#b9c2c9,#343b42);--red:#e8251a;--ok:light-dark(#11703a,#5fd08b);--na:light-dark(#6b7580,#7d8790);--fonte:"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 var(--fonte);overflow-x:clip;padding-bottom:96px}
h1,h2,h3{font-weight:700;line-height:1.15;margin:0}
.wrap{max-width:1240px;margin:0 auto;padding:0 16px}
header{background:#0b0d0f;color:#eef1f3;padding:28px 0 22px}
header h1{font-size:clamp(24px,4.2vw,38px)}
header p{color:#a7b1ba;margin:8px 0 0;max-width:70ch}
header a{color:#eef1f3;font-weight:600;display:inline-flex;align-items:center;min-height:44px}
.top{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:24px;align-items:end}
.leit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.leit div{background:#1c2126;border-radius:8px;padding:10px 12px}
.leit b{display:block;font:700 30px/1 var(--fonte)}
.leit span{font-size:13px;color:#a7b1ba}
.leit .f b{color:#ff5a4f}
.barra{height:10px;background:#2a3036;border-radius:99px;overflow:hidden;margin-top:14px;display:flex}
.barra i{display:block;height:100%}
section{padding:22px 0 6px}
section>h2{font-size:26px}
section>p{color:var(--mut);margin:4px 0 12px}
.ps{background:var(--card);border:1px solid var(--ln);border-left:6px solid var(--red);border-radius:10px;padding:12px 14px;margin:0 0 10px;display:flex;gap:12px;align-items:flex-start}
.ps.ok{border-left-color:var(--ok)}
.ps input{width:28px;height:28px;margin:8px 0 0;flex:none;accent-color:var(--ok)}
.ps label{display:block;cursor:pointer}
.ps h3{font-size:18px;margin:6px 0 4px}
.ps p{margin:2px 0;font-size:15px;color:var(--mut)}
.id{font:700 13px var(--fonte);color:var(--mut)}
.add{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
.add input{flex:1 1 220px;font:16px var(--fonte);color:var(--ink);background:var(--card);border:1px solid var(--ln);border-radius:8px;padding:10px;min-height:44px}
.chip{border:1px solid var(--ln);background:var(--card);color:var(--ink);border-radius:99px;padding:10px 14px;font:600 14px var(--fonte);cursor:pointer;min-height:44px;display:inline-flex;align-items:center;gap:6px}
.chip.on{background:var(--ink);color:var(--card);border-color:var(--ink)}
.tw{overflow-x:auto;background:var(--card);border:1px solid var(--ln);border-radius:10px}
table{border-collapse:collapse;width:100%}
th,td{border-bottom:1px solid var(--ln);padding:8px;text-align:left;vertical-align:middle}
th{font-size:13px;color:var(--mut);font-weight:700}
td.ap{font-weight:700;white-space:nowrap}
.cel{min-height:44px;min-width:104px;border-radius:8px;border:1px solid var(--red);background:transparent;color:var(--red);font:700 14px var(--fonte);cursor:pointer;padding:6px 10px}
.cel.feito{background:var(--ok);border-color:var(--ok);color:#fff}
.cel.na{background:transparent;border-color:var(--na);color:var(--na)}
.rm{min-height:44px;min-width:44px;border-radius:8px;border:1px solid var(--ln);background:transparent;color:var(--mut);cursor:pointer;font:700 16px var(--fonte)}
details{margin:10px 0 0}
details summary{cursor:pointer;color:var(--mut);font-size:14px;min-height:32px}
details p{margin:4px 0;font-size:15px}
.vazio{color:var(--mut);padding:10px 0}
.rodape{position:fixed;left:0;right:0;bottom:0;background:#0b0d0f;color:#eef1f3;z-index:6}
.rodape .wrap{display:flex;gap:10px;align-items:center;padding-top:10px;padding-bottom:10px;flex-wrap:wrap}
.rodape span{flex:1;font-size:14px;color:#a7b1ba}
.bt{min-height:44px;border-radius:8px;border:0;padding:10px 16px;font:700 15px var(--fonte);cursor:pointer}
.bt.p{background:var(--red);color:#fff}.bt.s{background:#2a3036;color:#eef1f3}
:focus-visible{outline:3px solid var(--red);outline-offset:2px}
.dlg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9;display:none;padding:16px}
.dlg.on{display:grid;place-items:center}
.dlg>div{background:var(--card);color:var(--ink);border-radius:12px;padding:18px;width:min(900px,100%);max-height:92vh;display:flex;flex-direction:column;gap:10px}
.dlg textarea{flex:1;min-height:50vh;font:13px/1.45 ui-monospace,Consolas,monospace;color:var(--ink);background:var(--card);border:1px solid var(--ln);border-radius:8px;padding:10px}
.dlg .acoes{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.msg{font-size:14px;color:var(--ok)}
@media(max-width:760px){.top{grid-template-columns:minmax(0,1fr)}.leit b{font-size:24px}.rodape span{flex:1 1 100%}.rodape .bt{flex:1}body{padding-bottom:130px}}
@media print{.rodape,.add,.rm{display:none}body{padding:0}}
</style>
</head>
<body>
<header><div class="wrap top">
 <div><h1>${esc(titulo)}</h1>
 <p>Marque o que já foi feito em cada aparelho. A lista de aparelhos vale para as próximas versões neste navegador. As marcações ficam só neste navegador.</p>
 <p><a href="Homologacao-${esc(doc.versao)}.html">← Checklist de homologação ${esc(doc.versao)}</a></p></div>
 <div><div class="leit" id="leit"></div><div class="barra" id="barra"></div></div>
</div></header>
<main class="wrap">
 <section id="gerais"><h2>Passos gerais</h2><p>Feitos uma vez, para todos os aparelhos.</p><div id="passos"></div></section>
 <section id="aparelhos"><h2>Aparelhos</h2><p>Toque na célula para mudar: Falta → Feito → Não se aplica.</p>
  <div class="add"><input id="novo" maxlength="40" placeholder="Nome do aparelho, ex.: ADM Android" aria-label="Nome do aparelho"><button class="bt p" id="bAdd" type="button">Adicionar</button><button class="chip" id="bFalta" type="button" aria-pressed="false">Só quem falta</button></div>
  <div id="quadro"></div><div id="comos"></div></section>
</main>
<div class="rodape"><div class="wrap"><span id="resumo"></span><button class="bt p" id="bRel" type="button">Gerar relatório</button></div></div>
<div class="dlg" id="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><div>
 <h2 id="dlgT">Relatório de implantação</h2>
 <p style="margin:0;color:var(--mut)">Copie e cole na conversa com o Claude, ou baixe o arquivo .md.</p>
 <textarea id="rel" readonly aria-label="Relatório"></textarea>
 <div class="acoes"><button class="bt p" id="bCopiar" type="button">Copiar</button><button class="bt s" id="bBaixar" type="button">Baixar .md</button><button class="bt s" id="bFechar" type="button">Fechar</button><span class="msg" id="msg" role="status"></span></div>
</div></div>
<script>
{
const DOC=${dados};
const K='vac-implantacao-'+DOC.versao,KA='vac-implantacao-aparelhos',SEP='\u0001';
const NOME={'':'Falta',feito:'Feito',na:'Não se aplica'},PROX={'':'feito',feito:'na',na:''};
const ler=(k,d)=>{try{const x=JSON.parse(localStorage.getItem(k)||'null');return x==null?d:x}catch(e){return d}};
let S=ler(K,{passos:{},cel:{}});if(!S.passos)S.passos={};if(!S.cel)S.cel={};
let AP=ler(KA,[]);if(!Array.isArray(AP))AP=[];
let soFalta=false;
const salvar=()=>{try{localStorage.setItem(K,JSON.stringify(S));localStorage.setItem(KA,JSON.stringify(AP))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=i=>document.getElementById(i);
const val=(a,p)=>S.cel[a+SEP+p]||'';
const falta=a=>DOC.porAparelho.some(p=>!val(a,p.id));
function desenhar(){
 $('passos').innerHTML=DOC.passos.map(p=>'<div class="ps'+(S.passos[p.id]?' ok':'')+'"><input type="checkbox" id="p-'+esc(p.id)+'" data-p="'+esc(p.id)+'"'+(S.passos[p.id]?' checked':'')+'><label for="p-'+esc(p.id)+'"><span class="id">'+esc(p.id)+'</span><h3>'+esc(p.tit)+'</h3>'+(p.como?'<p>'+esc(p.como)+'</p>':'')+'</label></div>').join('')||'<p class="vazio">Sem passos gerais nesta versão.</p>';
 const lista=AP.filter(a=>!soFalta||falta(a));
 $('quadro').innerHTML=!DOC.porAparelho.length?'<p class="vazio">Sem passos por aparelho nesta versão.</p>':!AP.length?'<p class="vazio">Adicione os aparelhos acima.</p>':!lista.length?'<p class="vazio">Nenhum aparelho com passo faltando.</p>':
  '<div class="tw"><table><thead><tr><th>Aparelho</th>'+DOC.porAparelho.map(p=>'<th>'+esc(p.id)+' · '+esc(p.tit)+'</th>').join('')+'<th><span class="id">Tirar</span></th></tr></thead><tbody>'+
  lista.map(a=>'<tr><td class="ap">'+esc(a)+'</td>'+DOC.porAparelho.map(p=>{const v=val(a,p.id);return '<td><button type="button" class="cel '+v+'" data-a="'+esc(a)+'" data-c="'+esc(p.id)+'" aria-label="'+esc(a)+', '+esc(p.tit)+': '+NOME[v]+'">'+NOME[v]+'</button></td>'}).join('')+'<td><button type="button" class="rm" data-rm="'+esc(a)+'" aria-label="Tirar '+esc(a)+' da lista">✕</button></td></tr>').join('')+'</tbody></table></div>';
 $('comos').innerHTML=DOC.porAparelho.map(p=>p.como?'<details><summary>Como fazer: '+esc(p.id)+' · '+esc(p.tit)+'</summary><p>'+esc(p.como)+'</p></details>':'').join('');
 $('bFalta').classList.toggle('on',soFalta);$('bFalta').setAttribute('aria-pressed',String(soFalta));
 contar();
}
function contar(){
 const tot=DOC.passos.length+AP.length*DOC.porAparelho.length;let f=0,na=0;
 DOC.passos.forEach(p=>{if(S.passos[p.id])f++});
 AP.forEach(a=>DOC.porAparelho.forEach(p=>{const v=val(a,p.id);if(v==='feito')f++;else if(v==='na')na++}));
 const rest=tot-f-na,n=tot||1,pc=x=>(100*x/n)+'%';
 $('leit').innerHTML=[[f+na+'/'+tot,'resolvidos',''],[AP.filter(falta).length+'/'+AP.length,'aparelhos com falta',''],[rest,'faltam','f']].map(([b,s,c])=>'<div class="'+c+'"><b>'+b+'</b><span>'+s+'</span></div>').join('');
 $('barra').innerHTML='<i style="width:'+pc(f)+';background:#5fd08b"></i><i style="width:'+pc(na)+';background:#7d8790"></i>';
 $('resumo').textContent=f+' feitos · '+na+' não se aplicam · '+rest+' faltam';
}
$('passos').addEventListener('change',e=>{const id=e.target.dataset.p;if(!id)return;S.passos[id]=e.target.checked;salvar();desenhar()});
$('quadro').addEventListener('click',e=>{
 const c=e.target.closest('[data-c]');
 if(c){const k=c.dataset.a+SEP+c.dataset.c,v=PROX[S.cel[k]||''];if(v)S.cel[k]=v;else delete S.cel[k];salvar();desenhar();const n=document.querySelector('[data-a="'+CSS.escape(c.dataset.a)+'"][data-c="'+CSS.escape(c.dataset.c)+'"]');if(n)n.focus();return}
 const r=e.target.closest('[data-rm]');if(r){AP=AP.filter(a=>a!==r.dataset.rm);salvar();desenhar()}
});
function adicionar(){const v=$('novo').value.trim().replace(/\s+/g,' ');if(!v)return;if(!AP.includes(v))AP.push(v);$('novo').value='';salvar();desenhar();$('novo').focus()}
$('bAdd').onclick=adicionar;$('novo').addEventListener('keydown',e=>{if(e.key==='Enter')adicionar()});
$('bFalta').onclick=()=>{soFalta=!soFalta;desenhar()};
function relatorio(){
 const L=['# Relatório · Implantação da plataforma '+DOC.versao+(DOC.linha?' e do Linha '+DOC.linha:''),'','- Gerado em: '+new Date().toLocaleString('pt-BR'),''];
 L.push('## Passos gerais','');DOC.passos.forEach(p=>L.push('- ['+(S.passos[p.id]?'x':' ')+'] **'+p.id+'** · '+p.tit));if(!DOC.passos.length)L.push('Nenhum.');L.push('');
 if(DOC.porAparelho.length){
  L.push('## Aparelhos ('+AP.length+')','');
  if(AP.length){L.push('| Aparelho | '+DOC.porAparelho.map(p=>p.id+' · '+p.tit).join(' | ')+' |','|---|'+DOC.porAparelho.map(()=>'---|').join(''));AP.forEach(a=>L.push('| '+a+' | '+DOC.porAparelho.map(p=>NOME[val(a,p.id)]).join(' | ')+' |'))}else L.push('Nenhum aparelho na lista.');
  L.push('');
  const fx=AP.filter(falta);L.push('## Faltam ('+fx.length+')','');fx.forEach(a=>L.push('- **'+a+'**: '+DOC.porAparelho.filter(p=>!val(a,p.id)).map(p=>p.id).join(', ')));if(!fx.length)L.push('Nenhum.');L.push('');
 }
 L.push('---','Roteiro de implantação '+DOC.versao+' ('+DOC.data+').');
 return L.join('\n');
}
$('bBaixar').hidden=window.top!==window.self; // dentro de outro quadro o download é bloqueado: fica o Copiar
$('bRel').onclick=()=>{$('rel').value=relatorio();$('msg').textContent='';$('dlg').classList.add('on');$('bCopiar').focus()};
$('bFechar').onclick=()=>$('dlg').classList.remove('on');
$('bCopiar').onclick=async()=>{try{await navigator.clipboard.writeText($('rel').value);$('msg').textContent='Copiado.'}catch(e){$('rel').select();$('msg').textContent='Selecionado: use Ctrl+C.'}};
$('bBaixar').onclick=()=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('rel').value],{type:'text/markdown'}));a.download='implantacao-'+DOC.versao+'.md';a.click();$('msg').textContent='Arquivo gerado.'}catch(e){$('msg').textContent='Não deu para baixar: use Copiar.'}};
addEventListener('keydown',e=>{if(e.key==='Escape')$('dlg').classList.remove('on')});
desenhar();
}
</script>
</body>
</html>
`;
}

const arquivoHtml=v=>path.join(PASTA,'Homologacao-'+v+'.html');
const arquivoImp=v=>path.join(PASTA,'Implantacao-'+v+'.html');
const ler=f=>JSON.parse(readFileSync(f,'utf8'));
export function versoes(){return existsSync(PASTA)?readdirSync(PASTA).filter(f=>/^\d+\.\d+\.\d+\.json$/.test(f)).map(f=>f.slice(0,-5)).sort():[];}
export function doc(v){return ler(path.join(PASTA,v+'.json'));}

// Esqueleto da versão atual: novidades da plataforma viram itens de teste; pendências prontas para conferir e
// decisões em aberto vêm do PENDENCIAS.md. Completar "como" e "esp" à mão antes de gerar o HTML.
function nova(){
 const html=readFileSync(path.join(RAIZ,'Plataforma.html'),'utf8');
 const bloco=html.match(/const NOVIDADES=\[\s*\{v:'([\d.]+)',d:'([\d-]+)',itens:\[([\s\S]*?)\]\}/);
 if(!bloco)throw new Error('NOVIDADES não encontrado em Plataforma.html');
 const [,versao,data,corpo]=bloco;
 const destino=path.join(PASTA,versao+'.json');
 if(existsSync(destino))throw new Error(destino+' já existe; edite-o.');
 const linha=html.match(/VERSAO\s*=\s*'(\d+\.\d+\.\d+)'/)?.[1]||'';
 const nov=[...corpo.matchAll(/\['([^']+)','((?:[^'\\]|\\.)*)'\]/g)].map((m,i)=>({id:'NOV-'+String(i+1).padStart(2,'0'),t:'teste',tit:m[2].replace(/\\'/g,"'"),como:'',esp:''}));
 const limpa=s=>s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*/g,'').replace(/`/g,'').replace(/\s+/g,' ').trim();
 const campo=(t,r)=>{const i=t.indexOf('**'+r+':**');if(i<0)return '';let x=t.slice(i+r.length+5);const j=x.search(/\*\*[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^*]{1,40}:\*\*/);if(j>=0)x=x.slice(0,j);return limpa(x)};
 const pend=[];
 for(const l of readFileSync(path.join(RAIZ,'PENDENCIAS.md'),'utf8').split('\n')){
  if(!/^\| [A-Z][A-Za-z0-9 /-]*\|/.test(l))continue;
  const c=l.split('|').map(x=>x.trim());if(['ID','Branch','Sessão'].includes(c[1]))continue;
  let prio='',estado,texto;if(/^P\d$/.test(c[2])){prio=c[2];estado=c[3];texto=c[4]}else{estado=c[2];texto=c[3]}
  if(!texto)continue;
  const oque=campo(texto,'O que é')||limpa(texto);
  pend.push({id:c[1],prio,estado:limpa(estado),oque:oque.slice(0,420),falta:campo(texto,'Falta').slice(0,420)});
 }
 const pronto=i=>/aguardando conferência|aguardando a homologação|aguardando aceite|aguardando validação|Pendente de teste|falta conferir/i.test(i.estado);
 const conv=i=>({id:i.id,t:'teste',prio:i.prio,tit:i.oque.split(/(?<=[a-z]{3})[.;](?=\s)/)[0].slice(0,110),oque:i.oque,como:i.falta||'Conferir com dados reais.',estado:i.estado});
 const doc={versao,linha,data,titulo:'Homologação da plataforma '+versao+(linha?' e do Linha '+linha:''),grupos:[
  {id:'novidades',nome:'Novidades da '+versao,desc:'O que mudou nesta versão.',itens:nov},
  {id:'pedidos',nome:'Pedidos novos',desc:'Escreva aqui o que quer mudar ou criar. Um pedido por linha.',itens:[
   {id:'PED-LIN',t:'pedido',tit:'Linha no celular'},{id:'PED-PLAT',t:'pedido',tit:'Plataforma'}]},
  {id:'conferir',nome:'Prontos para conferir',desc:'Do PENDENCIAS.md.',itens:pend.filter(pronto).map(conv)},
  {id:'decisoes',nome:'Decisões suas',desc:'Do PENDENCIAS.md.',itens:pend.filter(i=>/aguardando decisão/i.test(i.estado)).map(i=>({id:i.id,t:'decisao',tit:conv(i).tit,oque:i.oque,op:['Manter como está','Mudar (descrever)','Preciso de mais informação']}))},
 ].filter(g=>g.itens.length)};
 writeFileSync(destino,JSON.stringify(doc,null,1)+'\n');
 console.log('Criado '+path.relative(RAIZ,destino)+': complete "como" e "esp" e rode node scripts/homologacao.mjs '+versao);
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 try{
  if(args[0]==='nova')nova();
  else if(args.includes('--verificar')){
   const difere=(f,t)=>!existsSync(f)||readFileSync(f,'utf8')!==t;
   const ruins=versoes().filter(v=>{const d=doc(v);return difere(arquivoHtml(v),gerarHtml(d))||(d.implantacao&&difere(arquivoImp(v),gerarImplantacaoHtml(d)))});
   if(ruins.length){console.error('Checklist desatualizado: '+ruins.join(', ')+'. Rode node scripts/homologacao.mjs');process.exit(1)}
   console.log('Checklists de homologação em dia: '+versoes().join(', '));
  }else{
   for(const v of args.length?args:versoes()){const d=doc(v);writeFileSync(arquivoHtml(v),gerarHtml(d));console.log('Gerado homologacao/Homologacao-'+v+'.html');
    if(d.implantacao){writeFileSync(arquivoImp(v),gerarImplantacaoHtml(d));console.log('Gerado homologacao/Implantacao-'+v+'.html')}}
  }
 }catch(e){console.error(e.message);process.exit(1)}
}
