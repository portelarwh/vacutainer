// Fluxo de entrega: a trava de merge exige tudo no mesmo commit, e equipe, modelo e esforço só estão escritos em docs/FLUXO-AGENTES.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {conferir} from '../../scripts/conferir-merge.mjs';
const A='a'.repeat(40),B='b'.repeat(40),dono='dono';
const codex=(sha,status='completed',aberto=false)=>({autor:'chatgpt-codex-connector[bot]',texto:`<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 ${JSON.stringify({code_review:{commit_sha:sha,has_unresolved_findings:aberto,status},security_review:{status:null}})} -->`});
const juiz=(v,sha,autor=dono)=>({autor,texto:`Parecer do juiz: ${v} ${sha}\n\nDetalhe.`});
const base=()=>({pr:{commit:A,aberto:true,rascunho:false},comentarios:[codex(A),juiz('aprovar',A)],conversas:[],ciPr:'success',ciMain:'success',faltaDaMain:0,dono});
const faltas=(m)=>conferir({...base(),...m}).filter(i=>!i.ok).map(i=>i.item);
test('tudo no mesmo commit libera o merge',()=>{
 assert.deepEqual(faltas({}),[]);
 assert.deepEqual(faltas({comentarios:[codex(A,'completed',true),juiz('aprovar',A)],conversas:[true]}),[],'achado encerrado');
});
test('parecer: só o comentário que é parecer conta, e o último vence mesmo fora do formato',()=>{
 const com=(...textos)=>faltas({comentarios:[codex(A),...textos.map(texto=>({autor:dono,texto}))]}).includes('Juiz aprovou este commit');
 const ok=`Parecer do juiz: aprovar ${A}`;
 for(const t of [ok,ok+'\r\n\r\nDetalhe.',ok+'\n\nAnterior: devolver'])assert.equal(com(t),false,t);
 for(const t of ['O formato é:\n'+ok,'```\n'+ok+'\n```','> '+ok,ok+' com ressalva',`Parecer do juiz: aprovar ${A.slice(0,7)}`])assert.equal(com(t),true,t);
 for(const t of [`Parecer do juiz: devolver ${A.slice(0,7)}`,`**Parecer do juiz: devolver ${A}**`,`Parecer do juiz: devolver ${A} por um ponto`,`Parecer do juiz: devolver ${A}\n\nAntes:\n${ok}`])assert.equal(com(ok,t),true,t);
 assert.equal(com(ok,'Vou integrar.\n'+ok),false,'comentário comum não derruba');
});
test('cada falta, sozinha, segura o merge',()=>{
 for(const [nome,m] of Object.entries({
  rascunho:{pr:{commit:A,aberto:true,rascunho:true}},fechado:{pr:{commit:A,aberto:false,rascunho:false}},
  'sem Codex':{comentarios:[juiz('aprovar',A)]},'Codex rodando':{comentarios:[codex(A,'in_progress'),juiz('aprovar',A)]},
  'Codex em commit antigo':{comentarios:[codex(B),juiz('aprovar',A)]},'achado em aberto':{comentarios:[codex(A,'completed',true),juiz('aprovar',A)]},
  'conversa em aberto':{conversas:[true,false]},'achado aberto em commit novo, com conversa':{comentarios:[codex(A,'completed',true),juiz('aprovar',A)],conversas:[false]},
  'sem parecer':{comentarios:[codex(A)]},'parecer de commit antigo':{comentarios:[codex(A),juiz('aprovar',B)]},
  'devolvido depois':{comentarios:[codex(A),juiz('aprovar',A),juiz('devolver',A)]},'parecer de outra conta':{comentarios:[codex(A),juiz('aprovar',A,'visitante')]},
  'CI vermelho':{ciPr:'failure'},'CI ausente':{ciPr:null},'main vermelha':{ciMain:'failure'},'main rodando':{ciMain:null},'main andou':{faltaDaMain:3},
 }))assert.notDeepEqual(faltas(m),[],nome);
});
test('equipe, modelo e esforço têm um dono só',()=>{
 const ler=(f)=>readFileSync(new URL('../../'+f,import.meta.url),'utf8');
 const fluxo=ler('docs/FLUXO-AGENTES.md');
 for(const t of ['Opus · alto','Sonnet · baixo','@codex review','**1 no CI**','scripts/conferir-merge.mjs'])assert.ok(fluxo.includes(t),'falta no fluxo: '+t);
 const mds=execFileSync('git',['ls-files','-z','*.md'],{cwd:new URL('../../',import.meta.url),encoding:'utf8'}).split('\0').filter(Boolean);
 const outros=['AGENTS.md','CLAUDE.md','PENDENCIAS.md','docs/COMECE-AQUI.md','docs/PLANO-ENTREGAS-2027.md','docs/auditoria/ROTEIRO-AGENTES.md',...mds.filter(f=>/^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f)&&!f.includes('/auditoria-motores/'))]; // ela define os seus, previsto no fluxo
 for(const f of outros){const m=ler(f).match(/\b(?:opus|sonnet|haiku|fable)\b|modelo mais capaz|(?:modelo|no) econômico|\d+ (?:PRs )?no CI\b|CI verde e (?:dupla|parecer)/i);assert.equal(m,null,`${f} repete regra do FLUXO-AGENTES: ${m?.[0]}`);}
 /* docs/guia-prompts.html (retirado) mandava fazer merge só com CI verde e um chat por assunto: ordem de trabalho não mora em página solta */
 const paginas=execFileSync('git',['ls-files','-z','docs/*.html'],{cwd:new URL('../../',import.meta.url),encoding:'utf8'}).split('\0').filter(Boolean);
 for(const f of paginas)assert.ok(!/\bmerge\b|dono do PR/i.test(ler(f)),f+' traz ordem de PR ou merge: isso mora no FLUXO-AGENTES');
 for(const f of mds)assert.ok(!/REQUIRED SUB-SKILL/.test(ler(f)),f+' manda seguir outro método');
 assert.ok(ler('AGENTS.md').includes('docs/FLUXO-AGENTES.md'));
});
