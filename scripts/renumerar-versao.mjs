// Troca o número provisório da plataforma de uma entrega por outro, num comando só (regra 3 de branches e PRs: o número é
// reservado pelo chat administrador e pode mudar antes do CI).
// Renumere antes de juntar a main: depois da junção, outra entrega pode ter o mesmo número (o script recusa NOVIDADES com ele duas vezes).
// Uso:
//   node scripts/renumerar-versao.mjs <de> <para>             troca e depois roda atualizar:metadados e o gerador da homologação
//   node scripts/renumerar-versao.mjs --verificar [<de>]      numa cópia da pasta, troca <de> → 3.2.999 → <de> e confere que a árvore
//                                                             volta idêntica (sem <de>, usa a VERSION atual)
// O que muda (só onde a entrega usa o número):
//   - Plataforma.html: VERSION (modulo/App), a 1ª entrada de NOVIDADES (motor/portal) e o aviso "plataforma <de> ou mais nova" do celular/cadastro;
//   - package.json e package-lock.json (raiz);
//   - homologacao/<de>.json vira <para>.json (com o número trocado dentro), e os HTML gerados de <de> saem e são gerados de novo;
//   - os .md da pasta (fora de node_modules, .git e .superpowers) que citam <de> junto com uma marca da entrega: MARCAS (o ID da
//     funcionalidade em FUNCIONALIDADES) ou os arquivos da homologação de <de>. O .md sem marca fica como está (é de outra entrega).
// O VERSOES de ferramenta/verificar guarda as versões dos módulos, não a da plataforma: não muda aqui.
// Recusa: <de> que não é a VERSION atual, NOVIDADES que não começa por <de> ou que tem <de> mais de uma vez, <para> que já está em
// NOVIDADES ou com .json de homologação.
import {readFileSync,writeFileSync,existsSync,readdirSync,renameSync,rmSync,mkdtempSync,cpSync,symlinkSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const VER=/^\d+\.\d+\.\d+$/;
// Marca da entrega em curso (Entrega 19, PARADA-UNICA). Na próxima entrega que usar o script, troque pelo ID dela.
export const MARCAS=['PARADA-UNICA'];
const FORA=new Set(['node_modules','.git','.superpowers','_site','test-results','playwright-report']);
const esc=v=>v.replace(/\./g,'\\.');
const num=v=>new RegExp('(?<![\\d.])'+esc(v)+'(?![\\d])','g');   // o número inteiro: 3.2.21 não casa com 3.2.213 nem com 13.2.21

const node=(args,raiz)=>execFileSync(process.execPath,args,{cwd:raiz,encoding:'utf8',maxBuffer:1<<28});
const bloco=(raiz,id)=>node(['scripts/bloco.mjs',id],raiz);
function gravaBloco(raiz,id,texto){
 const tmp=path.join(os.tmpdir(),'renumerar-'+process.pid+'.txt');
 try{writeFileSync(tmp,texto);node(['scripts/bloco.mjs',id,tmp],raiz);}finally{rmSync(tmp,{force:true});}
}
function troca1(texto,de,para,onde){
 const n=texto.split(de).length-1;
 if(n!==1)throw new Error(onde+': esperado 1 "'+de+'", achados '+n);
 return texto.replace(de,()=>para);
}
function mds(dir,lista=[]){
 for(const nome of readdirSync(dir)){
  if(FORA.has(nome))continue;
  const f=path.join(dir,nome),s=statSync(f);
  if(s.isDirectory())mds(f,lista);else if(nome.endsWith('.md'))lista.push(f);
 }
 return lista;
}

export function renumerar(de,para,{raiz=RAIZ,gerar=true,diz=console.log,marcas=MARCAS}={}){
 if(!VER.test(de)||!VER.test(para))throw new Error('Uso: node scripts/renumerar-versao.mjs <de> <para> (números como 3.2.213)');
 if(de===para)throw new Error('<de> e <para> são iguais');
 // Plataforma.html
 const app=bloco(raiz,'modulo/App');
 const atual=(app.match(/const VERSION = "([^"]+)";/)||[])[1];
 if(atual!==de)throw new Error('a VERSION atual é '+atual+', não '+de);
 const portal=bloco(raiz,'motor/portal');
 const topo=(portal.match(/const NOVIDADES=\[\s*\{v:'([^']+)'/)||[])[1];
 if(topo!==de)throw new Error('NOVIDADES começa por '+topo+', não por '+de);
 const vezes=portal.split("{v:'"+de+"'").length-1;
 if(vezes>1)throw new Error('NOVIDADES tem a versão '+de+' mais de uma vez ('+vezes+'): outra entrega já usa o número. Renumere antes de juntar a main; agora, separe as entradas à mão.');
 if(portal.includes("{v:'"+para+"'"))throw new Error('NOVIDADES já tem a versão '+para);
 const hjDe=path.join(raiz,'homologacao',de+'.json'),hjPara=path.join(raiz,'homologacao',para+'.json');
 if(existsSync(hjPara))throw new Error('homologacao/'+para+'.json já existe');
 gravaBloco(raiz,'modulo/App',troca1(app,'const VERSION = "'+de+'";','const VERSION = "'+para+'";','modulo/App'));
 gravaBloco(raiz,'motor/portal',troca1(portal,"const NOVIDADES=[\n {v:'"+de+"'","const NOVIDADES=[\n {v:'"+para+"'",'motor/portal'));
 const cad=bloco(raiz,'celular/cadastro'),aviso=new RegExp('(\\(plataforma )'+esc(de)+'( ou mais nova\\))','g');
 if(aviso.test(cad))gravaBloco(raiz,'celular/cadastro',cad.replace(aviso,'$1'+para+'$2'));
 else diz('Aviso "(plataforma '+de+' ou mais nova)" não encontrado no celular/cadastro: nada trocado ali.');
 const mudou=['Plataforma.html'];
 // package.json e lock: só a versão da raiz
 const pj=path.join(raiz,'package.json'),pl=path.join(raiz,'package-lock.json');
 writeFileSync(pj,troca1(readFileSync(pj,'utf8'),'"version": "'+de+'"','"version": "'+para+'"','package.json'));
 const lock=JSON.parse(readFileSync(pl,'utf8'));
 if(lock.version!==de||(lock.packages&&lock.packages['']&&lock.packages[''].version!==de))throw new Error('package-lock.json não está em '+de);
 let tl=readFileSync(pl,'utf8'),k=0;
 tl=tl.replace(new RegExp('"version": "'+esc(de)+'"','g'),m=>(k++<2?'"version": "'+para+'"':m));
 if(k<2)throw new Error('package-lock.json: esperadas 2 versões da raiz, achadas '+k);
 writeFileSync(pl,tl);mudou.push('package.json','package-lock.json');
 // homologação: o .json muda de nome e de número; os HTML de <de> saem e são gerados de novo
 let homolog=false;
 if(existsSync(hjDe)){
  writeFileSync(hjDe,readFileSync(hjDe,'utf8').replace(num(de),para));renameSync(hjDe,hjPara);homolog=true;
  for(const h of ['Homologacao-','Implantacao-'])rmSync(path.join(raiz,'homologacao',h+de+'.html'),{force:true});
  mudou.push('homologacao/'+para+'.json');
 }
 // documentação
 const marca=[...marcas,'Homologacao-'+de+'.html','Implantacao-'+de+'.html'];
 for(const f of mds(raiz)){
  const t=readFileSync(f,'utf8');
  if(!marca.some(m=>t.includes(m)))continue;   // o número sem a marca da entrega é de outra entrega
  const n=t.replace(num(de),para);
  if(n!==t){writeFileSync(f,n);mudou.push(path.relative(raiz,f));}
 }
 if(gerar){
  node(['scripts/verificar.mjs','--atualizar'],raiz);
  if(homolog)node(['scripts/homologacao.mjs',para],raiz);
 }
 diz('Plataforma '+de+' → '+para+': '+mudou.join(', ')+(homolog?'; homologação gerada':'')+'.');
 return mudou;
}

function hashes(raiz){
 const m=new Map();
 const anda=dir=>{for(const nome of readdirSync(dir)){if(FORA.has(nome))continue;const f=path.join(dir,nome),s=statSync(f);
  if(s.isDirectory())anda(f);else m.set(path.relative(raiz,f),createHash('sha256').update(readFileSync(f)).digest('hex'));}};
 anda(raiz);return m;
}

// Prova de ida e volta, numa cópia (a pasta de trabalho não muda).
export function verificar(de,{raiz=RAIZ,meio='3.2.999',diz=console.log}={}){
 if(!de)de=(bloco(raiz,'modulo/App').match(/const VERSION = "([^"]+)";/)||[])[1];
 const tmp=mkdtempSync(path.join(os.tmpdir(),'renumerar-'));
 try{
  cpSync(raiz,tmp,{recursive:true,filter:src=>!FORA.has(path.basename(src))});
  if(existsSync(path.join(raiz,'node_modules')))symlinkSync(path.join(raiz,'node_modules'),path.join(tmp,'node_modules'),'dir');
  const antes=hashes(tmp);
  renumerar(de,meio,{raiz:tmp,diz});
  const html=readFileSync(path.join(tmp,'Plataforma.html'),'utf8');
  if(!html.includes('const VERSION = "'+meio+'";'))throw new Error('a ida não trocou a VERSION');
  if(!html.includes("{v:'"+meio+"'"))throw new Error('a ida não trocou NOVIDADES');
  if(JSON.parse(readFileSync(path.join(tmp,'package.json'),'utf8')).version!==meio)throw new Error('a ida não trocou o package.json');
  const meioH=hashes(tmp),diferentes=[...antes.keys()].filter(f=>antes.get(f)!==meioH.get(f));
  renumerar(meio,de,{raiz:tmp,diz});
  const depois=hashes(tmp),dif=[...new Set([...antes.keys(),...depois.keys()])].filter(f=>antes.get(f)!==depois.get(f)).sort();
  if(dif.length)throw new Error('a volta não deu a mesma árvore: '+dif.join(', '));
  diz('ok renumerar '+de+' → '+meio+' → '+de+': árvore idêntica ('+antes.size+' arquivos; a ida mudou '+diferentes.length+').');
  return {arquivos:antes.size,mudados:diferentes.length};
 }finally{rmSync(tmp,{recursive:true,force:true});}
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const a=process.argv.slice(2);
 try{
  if(a[0]==='--verificar')verificar(a[1]);
  else renumerar(a[0],a[1]);
 }catch(e){console.error(e.message);process.exitCode=1;}
}
