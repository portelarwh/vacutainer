// Nome usado e não declarado (no-undef) nos motores, no código comum e no celular. O ESLint não lê o Plataforma.html,
// e um nome que só existe dentro de outro bloco só quebra quando a tela passa por aquela linha. Só lê o código.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {Linter} from 'eslint';
const {load}=createRequire(import.meta.url)('../../scripts/html.cjs');
// Nomes do navegador que o código usa. Lista curta de propósito: a completa traz name, status, event, top…, que esconderiam erro.
const NAVEGADOR=`AbortController AbortSignal addEventListener alert atob Blob BroadcastChannel btoa caches cancelAnimationFrame clearInterval clearTimeout ClipboardItem
 CompressionStream confirm console createImageBitmap crypto CSS CustomEvent DecompressionStream devicePixelRatio dispatchEvent document DOMException
 Event fetch File FileReader FormData frameElement getComputedStyle getSelection HashChangeEvent history HTMLInputElement IDBKeyRange Image indexedDB
 innerHeight innerWidth IntersectionObserver localStorage location matchMedia MouseEvent MutationObserver navigation navigator Notification Option
 parent performance PopStateEvent print prompt queueMicrotask removeEventListener requestAnimationFrame ResizeObserver Response scrollBy scrollTo
 scrollX scrollY sessionStorage setInterval setTimeout Storage StorageEvent structuredClone SVGElement TextDecoder TextEncoder URL URLSearchParams
 window XMLSerializer`.split(/\s+/).filter(Boolean);
// Nomes que outro bloco põe na página em tempo de uso, com a origem.
const POSTOS={vacCodigo:'casca (modulo/core)',XLSX:'biblioteca/xlsx',define:'cabeçalho UMD, atrás de typeof',module:'cabeçalho UMD, atrás de typeof',
 VAC_LINHA:'celular/linha, antes dos módulos',VAC_PERF:'celular/linha, antes dos módulos',irVersoes:'motor/portal, só quando a página é a Administração'};
const SO_EM={'motor/gel':['App']};   /* vacAtual: atrás de typeof e da página da Administração */
const LINTER=new Linter();
const nomesDoTopo={meta:{schema:[]},create:c=>({Program(n){for(const v of c.sourceCode.getScope(n).variables)if(v.defs.length)c.report({node:n,message:v.name})}})};
function checa(codigo,regra,globais=[]){
 return LINTER.verify(codigo,[{plugins:{vac:{rules:{topo:nomesDoTopo}}},languageOptions:{ecmaVersion:2022,sourceType:'script',globals:Object.fromEntries(globais.map(n=>[n,'writable']))},linterOptions:{reportUnusedDisableDirectives:'off',noInlineConfig:true},rules:{[regra]:'error'}}]);
}
// todos os <script> da página dividem o mesmo escopo global; o que vai para window também vale
const scripts=texto=>/<script/i.test(texto)?[...texto.matchAll(/<script(?![^>]*\btype="(?!text\/javascript))[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n;\n'):texto;
const declarados=codigo=>{const m=checa(codigo,'vac/topo');assert.ok(!m.some(x=>x.fatal),JSON.stringify(m.find(x=>x.fatal)));return[...m.map(x=>x.message),...[...codigo.matchAll(/\b(?:window|globalThis|self|root)\.(\w+)\s*=(?!=)/g)].map(x=>x[1])]};
export const foraDeEscopo=(codigo,globais=[])=>checa(codigo,'no-undef',[...NAVEGADOR,...Object.keys(POSTOS),...globais]).map(x=>`linha ${x.line}: ${x.message}`);
test('a checagem acusa o nome que só existe dentro de outro bloco',()=>{
 assert.equal(foraDeEscopo('const E=(()=>{const soma=1;return{soma}})();const x=soma;').length,1);
 assert.deepEqual(foraDeEscopo('const E=(()=>{const soma=1;return{soma}})();const x=E.soma;if(typeof naoExiste!=="undefined")x;'),[]);
});
const app=load(), ids=[...app.sources.keys()], REF=/@@vac:([\w/.-]+)@@/g;
const B=Object.fromEntries(ids.filter(id=>/^(motor|comum|celular)\/|^modulo\/core\/(oee-hoje|inic-no-dia|gel-no-dia|parada-unica)$/.test(id)&&!/-css$|visual$/.test(id)).map(id=>{
 const codigo=scripts(app.text(id).replace(REF,'null'));return[id,{codigo,nomes:declarados(codigo)}]}));
const incluidos=(id,v=new Set())=>{for(const m of app.text(id).matchAll(REF))if(B[m[1]]&&!v.has(m[1])){v.add(m[1]);incluidos(m[1],v)}return[...v]};
for(const id in B)test('sem nome fora de escopo: '+id,()=>{
 // o bloco incluído por outros (comum) usa, atrás de typeof, nomes das páginas que o incluem
 const donos=Object.keys(B).filter(x=>x===id||incluidos(x).includes(id)), paginas=new Set(donos.flatMap(x=>[x,...incluidos(x)]));
 assert.deepEqual(foraDeEscopo(B[id].codigo,[...paginas].flatMap(x=>B[x].nomes).concat(SO_EM[id]||[])),[]);
});
