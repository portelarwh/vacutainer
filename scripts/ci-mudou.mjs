// Diz ao workflow Testes o que mudou: docs=true quando o PR só tem documentação (CI-SO-DOCS) e testes=arquivos de teste novos ou alterados (CI-NOVOS-ANTES).
// Uso: node scripts/ci-mudou.mjs (no CI; escreve em GITHUB_OUTPUT). Precisa do commit atual e do pai dele (fetch-depth: 2).
// Na dúvida (fora de PR, lista vazia, git falhou), docs=false: roda tudo.
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
// Documentação = .md. Nenhum teste de navegador lê .md; build, unitários e auditoria dos documentos, que leem, rodam sempre.
export const soDocs=(arquivos)=>arquivos.length>0&&arquivos.every(a=>/\.md$/i.test(a));
export const testesDe=(arquivos)=>arquivos.filter(a=>/^testes\/(?:(?:plataforma|celular)\/)?[\w-]+\.c?js$/.test(a));
// L = linhas de git diff --name-status -z: renomeado conta os dois nomes, para código movido para .md não passar por documentação
export function ler(saida){
 const t=saida.split('\0').filter(Boolean),todos=[],vivos=[];
 for(let i=0;i<t.length;){const s=t[i++],de=t[i++];todos.push(de);if(/^[RC]/.test(s)){const para=t[i++];todos.push(para);vivos.push(para);}else if(s!=='D')vivos.push(de);}
 return {todos,vivos};
}
export function decidir(evento,saida){
 const {todos,vivos}=ler(saida);
 return {docs:evento==='pull_request'&&soDocs(todos),testes:testesDe(vivos)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 let saida='';
 try{saida=execFileSync('git',['diff','--name-status','-z','HEAD^1','HEAD'],{encoding:'utf8',maxBuffer:64<<20});}catch(e){console.log('Sem a diferença do PR: roda tudo. '+e.message.split('\n')[0]);}
 const r=decidir(process.env.GITHUB_EVENT_NAME,saida),linhas='docs='+r.docs+'\ntestes='+r.testes.join(' ')+'\n';
 process.stdout.write(linhas);if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,linhas);
}
