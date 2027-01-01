// Tempo de cada passo de test:plataforma, medido no CI. A divisão em fatias usa estes tempos (scripts/testar-plataforma.mjs --fatia).
// 01/01/2027: medidos com 3 por vez e multiplicados por 0,88 para 2 por vez (com 3, cada passo levou 1,31 vez o tempo de quando rodava sozinho; com 2, estimado em 1,15). A próxima medição troca a estimativa.
// Atualizar: node scripts/tempos-testes.mjs <pasta com os logs dos jobs "testes" de UMA execução verde>. Passo sem tempo medido conta a mediana.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
export const ARQ=path.join(path.dirname(fileURLToPath(import.meta.url)),'tempos-testes.json');
export const lerTempos=()=>JSON.parse(readFileSync(ARQ,'utf8'));
export const PISO_S=1;   // todo passo gasta algo para abrir o Node
// tempo medido do passo; sem medida, a mediana
export const segundos=(nome,tempos=lerTempos())=>{const v=Object.values(tempos).sort((a,b)=>a-b);return Math.max(PISO_S,tempos[nome]??(v.length?v[v.length>>1]:PISO_S));};
// Divide em m fatias equilibradas: do passo mais demorado ao mais rápido, cada um na fatia mais leve até ali. Devolve, por fatia, os índices em ordem.
// Com paralelo K, um passo comum ocupa 1/K da máquina; o de sozinhos ocupa a máquina inteira. s = tempo previsto da fatia.
export function dividir(nomes,m,tempos=lerTempos(),{paralelo=1,sozinhos=new Set()}={}){
 const L=nomes.map((n,i)=>({i,s:segundos(n,tempos)/(sozinhos.has(n)?1:paralelo)})).sort((a,b)=>b.s-a.s||a.i-b.i);
 const F=Array.from({length:m},()=>({s:0,L:[]}));
 for(const p of L){let k=0;for(let j=1;j<m;j++)if(F[j].s<F[k].s)k=j;F[k].s+=p.s;F[k].L.push(p.i);}
 return F.map(f=>({s:f.s,indices:f.L.sort((a,b)=>a-b)}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const dir=process.argv[2];if(!dir){console.error('uso: node scripts/tempos-testes.mjs <pasta com os logs>');process.exit(2);}
 const T={};
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.log')))for(const m of readFileSync(path.join(dir,f),'utf8').matchAll(/^(?:\S+Z )?passo (.+): (\d+) s\r?$/gm))T[m[1]]=Math.max(T[m[1]]||0,+m[2]);
 const n=Object.keys(T).length;if(!n){console.error('nenhum "passo <nome>: <n> s" nos logs');process.exit(1);}
 writeFileSync(ARQ,JSON.stringify(Object.fromEntries(Object.entries(T).sort(([a],[b])=>a<b?-1:1)),null,1)+'\n');
 console.log(n+' passos, '+Math.round(Object.values(T).reduce((a,b)=>a+b,0)/60)+' min no total');
}
