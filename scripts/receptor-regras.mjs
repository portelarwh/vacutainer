// Copia as regras do checklist por turno (bloco celular/turno-regras de Plataforma.html) para o receptor do Drive, que é colado inteiro no Apps Script.
// Uso: node scripts/receptor-regras.mjs [--verificar]   (--verificar não grava e falha se a cópia estiver diferente)
import {readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import helpers from './html.cjs';
const INICIO='/* TURNO_REGRAS */',FIM='/* /TURNO_REGRAS */',ALVO=path.join(helpers.ROOT,'CELULAR/receptor-drive.gs');
function limites(gs){
 const a=gs.indexOf(INICIO),b=gs.indexOf(FIM);
 if(a<0||b<a||gs.indexOf(INICIO,a+1)>=0||gs.indexOf(FIM,b+1)>=0)throw new Error('O receptor precisa de um par de marcadores TURNO_REGRAS.');
 return [a+INICIO.length,b];
}
export function copiaNoReceptor(gs){const [a,b]=limites(gs);return gs.slice(a,b).trim();}
export function comRegras(gs,regras){
 if(regras.includes('TURNO_REGRAS'))throw new Error('O bloco das regras não pode conter o marcador TURNO_REGRAS.');
 const [a,b]=limites(gs);return gs.slice(0,a)+'\n'+regras.trim()+'\n'+gs.slice(b);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{
  const gs=readFileSync(ALVO,'utf8'),novo=comRegras(gs,helpers.load().text('celular/turno-regras'));
  if(process.argv.includes('--verificar')){if(novo!==gs)throw new Error('Regras do receptor diferentes do bloco celular/turno-regras. Rode: node scripts/receptor-regras.mjs');process.stdout.write('Regras do receptor iguais ao bloco.\n');}
  else if(novo===gs)process.stdout.write('Regras do receptor já estavam iguais ao bloco.\n');
  else{const tmp=ALVO+'.'+process.pid+'.tmp';try{writeFileSync(tmp,novo);renameSync(tmp,ALVO);}finally{rmSync(tmp,{force:true});}process.stdout.write('Regras copiadas para CELULAR/receptor-drive.gs.\n');}
 }catch(error){process.stderr.write(error.message+'\n');process.exitCode=1;}
}
