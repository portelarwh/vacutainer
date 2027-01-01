// Trava de merge: Codex, CI e parecer do juiz no mesmo commit, com a main verde e já contida no PR (docs/FLUXO-AGENTES.md, Rotina, passo 6).
// A proteção da main no GitHub exige o PR com todos os commits dela (strict); por isso conta commits, não arquivos.
// Uso: node scripts/conferir-merge.mjs NÚMERO. Só lê o GitHub, pelo gh. Sai com 1 se faltar qualquer item.
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const CODEX='chatgpt-codex-connector[bot]',CI='CI completo';
export function estadoCodex(comentarios){
 const c=comentarios.filter(x=>x.autor===CODEX&&x.texto.includes('codex-review-state')).at(-1);
 try{return JSON.parse(c.texto.match(/codex-review-state:v1 (\{.*?\}) -->/s)[1]).code_review??null;}catch{return null;}
}
// Só conta o comentário que começa com "Parecer do juiz"; citação no meio de outro não. Vale o último: um "devolver" posterior
// derruba o "aprovar", e o que começa assim fora do formato exato também (veredito null), para não valer o anterior em silêncio.
export function ultimoParecer(comentarios,dono){
 const t=comentarios.filter(x=>x.autor===dono&&/^[\s*_#>`]*parecer do juiz\b/i.test(x.texto)).at(-1)?.texto;
 if(t===undefined)return null;
 const m=t.match(/^Parecer do juiz: (aprovar|devolver|inconclusivo) ([0-9a-f]{40})[ \t]*(?:\r?\n|$)/);
 return {veredito:m?.[1]??null,commit:m?.[2]??null};
}
// O resumo do Codex não muda quando um achado é encerrado: aí valem as conversas do PR, todas resolvidas.
export function conferir({pr,comentarios,conversas,ciPr,ciMain,faltaDaMain,dono}){
 const x=estadoCodex(comentarios),p=ultimoParecer(comentarios,dono),s=pr.commit;
 return [
  ['PR aberto e fora do rascunho',pr.aberto&&!pr.rascunho],
  ['Codex terminou neste commit',x?.status==='completed'&&x.commit_sha===s],
  ['Codex e conversas sem achado em aberto',conversas.every(c=>c===true)&&x?.commit_sha===s&&(x.has_unresolved_findings===false||conversas.length>0)],
  [CI+' verde neste commit',ciPr==='success'],
  ['Juiz aprovou este commit',p?.veredito==='aprovar'&&p.commit===s],
  [CI+' verde na main',ciMain==='success'],
  ['PR já contém a main atual',faltaDaMain===0],
 ].map(([item,ok])=>({item,ok:ok===true}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const n=process.argv[2];
 if(!/^\d+$/.test(n??'')){console.error('Uso: node scripts/conferir-merge.mjs NÚMERO');process.exit(1);}
 const R='repos/portelarwh/vacutainer',gh=(u)=>JSON.parse(execFileSync('gh',['api',R+u],{encoding:'utf8',maxBuffer:64<<20}));
 const ci=(sha)=>gh(`/commits/${sha}/check-runs?check_name=${encodeURIComponent(CI)}&filter=latest`).check_runs.sort((a,b)=>a.id-b.id).at(-1)?.conclusion??null;
 const conversasDo=(n)=>{try{return gh(`/pulls/${n}/ccr/review_threads`).map(c=>c.resolved);}catch{console.error('Não li as conversas do PR (rota do ambiente do Claude Code). Não integrar sem conferir.');process.exit(1);}};
 const comentarios=[];
 for(let p=1;;p++){const l=gh(`/issues/${n}/comments?per_page=100&page=${p}`);comentarios.push(...l.map(c=>({autor:c.user.login,texto:c.body??''})));if(l.length<100)break;}
 const d=gh('/pulls/'+n),main=gh('/commits/main').sha,commit=d.head.sha;
 const r=conferir({pr:{commit,aberto:d.state==='open',rascunho:d.draft},comentarios,conversas:conversasDo(n),ciPr:ci(commit),ciMain:ci(main),faltaDaMain:gh(`/compare/${commit}...${main}`).ahead_by,dono:R.split('/')[1]});
 console.log(`PR ${n} · ${commit} · main ${main.slice(0,8)}`);
 for(const i of r)console.log((i.ok?'ok    ':'FALTA ')+i.item);
 const ok=r.every(i=>i.ok);console.log(ok?'Pode integrar, condicionado a este commit.':'Não integrar.');process.exit(ok?0:1);
}
