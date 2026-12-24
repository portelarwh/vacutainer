// Copia para o receptor do Drive, que é colado inteiro no Apps Script, as regras puras de Plataforma.html que ele também usa:
// checklist por turno (celular/turno-regras) e avisos (celular/avisos-regras). Copia também a assinatura do Web Push (scripts/receptor-es256.js).
// Uso: node scripts/receptor-regras.mjs [--verificar]   (--verificar não grava e falha se alguma cópia estiver diferente)
import {readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import helpers from './html.cjs';
const ALVO=path.join(helpers.ROOT,'CELULAR/receptor-drive.gs');
export const COPIAS=[{marca:'TURNO_REGRAS',bloco:'celular/turno-regras'},{marca:'AVISOS_REGRAS',bloco:'celular/avisos-regras'},{marca:'AVISOS_ES256',arquivo:'scripts/receptor-es256.js'}];
function limites(gs,marca){
 const INICIO='/* '+marca+' */',FIM='/* /'+marca+' */',a=gs.indexOf(INICIO),b=gs.indexOf(FIM);
 if(a<0||b<a||gs.indexOf(INICIO,a+1)>=0||gs.indexOf(FIM,b+1)>=0)throw new Error('O receptor precisa de um par de marcadores '+marca+'.');
 return [a+INICIO.length,b];
}
export function copiaNoReceptor(gs,marca='TURNO_REGRAS'){const [a,b]=limites(gs,marca);return gs.slice(a,b).trim();}
export function comRegras(gs,regras,marca='TURNO_REGRAS'){
 for(const c of COPIAS)if(regras.includes(c.marca))throw new Error('O bloco das regras não pode conter o marcador '+c.marca+'.');
 const [a,b]=limites(gs,marca);return gs.slice(0,a)+'\n'+regras.trim()+'\n'+gs.slice(b);
}
// todas as cópias de uma vez: o texto novo e os blocos que estavam diferentes
export function atualizar(gs,texto){
 const difere=[];let novo=gs;
 for(const c of COPIAS){const antes=novo;novo=comRegras(novo,c.arquivo?readFileSync(path.join(helpers.ROOT,c.arquivo),'utf8'):texto(c.bloco),c.marca);if(novo!==antes)difere.push(c.bloco||c.arquivo);}
 return {novo,difere};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{
  const fonte=helpers.load(),{novo,difere}=atualizar(readFileSync(ALVO,'utf8'),b=>fonte.text(b));
  if(process.argv.includes('--verificar')){if(difere.length)throw new Error('Regras do receptor diferentes de '+difere.join(' e ')+'. Rode: node scripts/receptor-regras.mjs');process.stdout.write('Regras do receptor iguais aos blocos.\n');}
  else if(!difere.length)process.stdout.write('Regras do receptor já estavam iguais aos blocos.\n');
  else{const tmp=ALVO+'.'+process.pid+'.tmp';try{writeFileSync(tmp,novo);renameSync(tmp,ALVO);}finally{rmSync(tmp,{force:true});}process.stdout.write('Regras copiadas para CELULAR/receptor-drive.gs: '+difere.join(' e ')+'.\n');}
 }catch(error){process.stderr.write(error.message+'\n');process.exitCode=1;}
}
