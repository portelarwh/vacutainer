// APP-CEL fase 4 (28/11/2026; liberado pelo responsável, a TI aceita página pública só com o código): monta a página do app da linha
// (Linha no celular com Operação, Manutenção e Gestão) para publicar no GitHub Pages. Vai SÓ o código: nenhum cadastro é embutido (CFG_EMB fica
// null) e a configuração padrão dos dois apps (CFG0, que traz nomes de máquinas e catálogos de exemplo) é trocada por uma neutra; o
// cadastro entra no celular pelo QR ou arquivo da plataforma (Linha › Atualizar cadastro ou dia). A página é instalável (manifesto) e
// funciona sem internet depois da primeira abertura (service worker); ao abrir com internet, busca a versão nova.
//   node scripts/celular-site.mjs [pasta-de-saída]   (padrão: _site)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const H = require('./html.cjs');

// --arquivo produz o HTML avulso sem cadastro, sem manifesto nem instalação do site.
const arquivo = process.argv[2] === '--arquivo';
const saida = path.resolve(arquivo ? (process.argv[3] || 'CELULAR/gerado/Linha.html') : (process.argv[2] || '_site'));
const app = H.load(), texto = id => app.text(id);
// 3.2.178 · LINHA-INICIO: "Sobre a versão" mostra a data da versão da plataforma (1ª entrada de Novidades). É uma data, não o instante da montagem:
// a página sai igual a cada montagem (app-cel-padrao). versao.json leva também o instante da publicação (geradoEm), lido pelo Verificar agora.
const publicadoEm = (texto('motor/portal').match(/const NOVIDADES=\[\s*\{v:'[^']+',d:'(\d{4}-\d{2}-\d{2})'/) || [])[1] || '';
const versao = (texto('modulo/App').match(/const VERSION = "([^"]+)"/) || texto('dados/manifesto').match(/"version":\s*"([^"]+)"/) || [])[1] || 'dev';

const troca = (t, de, para, nome) => { if (t.split(de).length !== 2) throw new Error('marcador não encontrado (uma vez) em ' + nome + ': ' + de.slice(0, 50)); return t.replace(de, () => para); };
const neutro = (t, nome) => { const i = t.indexOf('const CFG0='), j = i >= 0 ? t.indexOf('};', i) : -1; if (j < 0) throw new Error('CFG0 não encontrado em ' + nome); return t.slice(0, i) + 'const CFG0=' + CFG0[nome] + ';' + t.slice(j + 2); };
const CFG0 = {
  'meu-turno': "{linha:'Linha',unidade:'mil',junta:45,turnos:[{c:'T1',n:'Turno 1',i:'06:00',f:'14:00'},{c:'T2',n:'Turno 2',i:'14:00',f:'22:00'},{c:'T3',n:'Turno 3',i:'22:00',f:'06:00'}],cats:[{c:'0001',n:'Produto de exemplo',meta:50,gel:0}],maqs:['Máquina 1','Máquina 2'],motivos:['Setup','Falha','Qualidade','Falta de material','Outro'],scrapGel:['Purga','Sobra no barril','Outros']}",
  'manutencao': "{linha:'Linha',maqs:[{c:'M1',n:'Máquina 1'},{c:'M2',n:'Máquina 2'}],modos:[{c:'F1',n:'Desgaste'},{c:'F2',n:'Ruptura'}],pessoas:[],rev:0}"
};
const seg = x => JSON.stringify(x).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const op = neutro(texto('celular/meu-turno'), 'meu-turno'), man = neutro(texto('celular/manutencao'), 'manutencao');
if (!/const CFG_EMB=\/\*CFG\*\/null\/\*CFG\*\//.test(op) || !/const CFG_EMB=\/\*CFG\*\/null\/\*CFG\*\//.test(man)) throw new Error('os apps devem sair sem cadastro embutido');
let h = texto('celular/linha');
h = troca(h, '/*MODS*/null/*MODS*/', '/*MODS*/' + seg({ op, man, ges: texto('celular/gestao'), chk: app.assemble('celular/checklist'), cad: texto('celular/cadastro'), meta: { linha: 'Linha no celular', ...(arquivo ? { exigeCadastro: true } : { site: true, ...(publicadoEm ? { publicadoEm } : {}) }), versao } }) + '/*MODS*/', 'linha');
h = troca(h, '/*JSQR*/null/*JSQR*/', '/*JSQR*/' + seg(texto('biblioteca/jsqr')) + '/*JSQR*/', 'linha');
h = troca(h, '/*JSPDF*/null/*JSPDF*/', '/*JSPDF*/' + seg(texto('biblioteca/jspdf')) + '/*JSPDF*/', 'linha');   // relatório em PDF da Manutenção
h = troca(h, '/*MARCAS*/null/*MARCAS*/', '/*MARCAS*/' + seg(texto('comum/marcas')) + '/*MARCAS*/', 'linha');   // paleta e desenho das marcas na foto (MARCAS-01)
h = troca(h, '/*AVREGRAS*/null/*AVREGRAS*/', '/*AVREGRAS*/' + seg(texto('celular/avisos-regras')) + '/*AVREGRAS*/', 'linha');   // regras dos avisos ao técnico
h = troca(h, '/*REGRAS*/null/*REGRAS*/', '/*REGRAS*/' + seg(texto('celular/turno-regras')) + '/*REGRAS*/', 'linha');   // regras do checklist por turno, as mesmas do receptor
if (arquivo) {
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, h);
  console.log('Linha sem cadastro embutido em ' + saida);
  process.exit(0);
}
// Linha 2.27.0 · Drive padrão (decisão do responsável, 15/12/2026), revisto na 2.40.4 (auditoria A5, 19/12/2026): os segredos do GitHub
// LINHA_DRIVE_URL e LINHA_DRIVE_TOKEN_LEITURA chegam pelo ambiente do workflow e vão para window.VAC_LINHA_PADRAO na página publicada (nunca no
// Git nem no --arquivo). Só leitura: o token de GRAVAÇÃO (LINHA_DRIVE_TOKEN) nunca vai para a página pública; chega ao celular só pelo QR privado.
// Link e leitura vão juntos; os valores nunca são impressos.
const DRV = ['LINHA_DRIVE_URL', 'LINHA_DRIVE_TOKEN_LEITURA'].map(k => [k, String(process.env[k] || '').trim()]);
const drvFalta = DRV.filter(([, v]) => !v).map(([k]) => k);
let drvPadrao = false;
if (String(process.env.LINHA_DRIVE_TOKEN || '').trim()) console.log('LINHA_DRIVE_TOKEN ignorado: o token de gravação não vai para a página publicada (só pelo QR privado).');
if (drvFalta.length && drvFalta.length < DRV.length) throw new Error('Drive padrão incompleto: falta ' + drvFalta.join(', ') + '. LINHA_DRIVE_URL e LINHA_DRIVE_TOKEN_LEITURA vão juntos.');
if (!drvFalta.length) {
  const [[, url], [, leitura]] = DRV;
  if (!/^https:\/\/script\.google\.com\/./.test(url)) throw new Error('LINHA_DRIVE_URL deve começar com https://script.google.com/');
  const i = h.indexOf('<script');
  if (i < 0) throw new Error('script do lançador não encontrado');
  h = h.slice(0, i) + '<script>window.VAC_LINHA_PADRAO=' + seg({ url, leitura }) + '</script>\n' + h.slice(i);
  drvPadrao = true;
}
h = troca(h, '<meta name="apple-mobile-web-app-capable" content="yes">', '<meta name="apple-mobile-web-app-capable" content="yes">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icone-apple-180.png">', 'linha');
h = troca(h, '</body>', `<script>/* página publicada: instala e funciona sem internet (sw.js); versão ${versao} */
if('serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)))navigator.serviceWorker.register('sw.js').catch(()=>{});
</script>
</body>`, 'linha');

// ícones: a logo enviada pelo responsável (07/12/2026), gerados por scripts/celular-icones.py e guardados em CELULAR/icones; o favicon pequeno vai embutido no linha.html
const pastaIcones = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../CELULAR/icones');
const ICONES = ['icone-192.png', 'icone-512.png', 'icone-maskable-512.png', 'icone-apple-180.png'];
for (const f of ICONES) if (!fs.existsSync(path.join(pastaIcones, f))) throw new Error('ícone ausente: CELULAR/icones/' + f + ' (rode scripts/celular-icones.py)');
const manifesto = { name: 'Linha no celular', short_name: 'Linha', start_url: './', scope: './', id: './', description: 'Apontamento da linha no celular: Operação, Manutenção, Indicadores e Checklist. Os dados ficam no aparelho.', display: 'standalone', background_color: '#F9F4F1', theme_color: '#0f1418', lang: 'pt-BR',   /* CEL-12: fundo da abertura = menu claro */
  icons: [{ src: 'icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
// rede primeiro (busca a versão nova quando há internet) e, sem rede, o que ficou guardado.
// A22 (auditoria 28/11/2026): no GitHub Pages a origem é a mesma para todos os sites do usuário, então a ativação só apaga os caches deste app
// (linha-*); só resposta 200 da própria origem vai para o cache (um 503 não substitui a cópia boa); a página (index.html) só responde por
// navegação, nunca no lugar de ícone, manifesto ou outro arquivo. 3.2.178 · LINHA-INICIO: versao.json vai sempre direto à rede, sem cópia
// guardada: "Verificar agora" só diz "em dia" com o site respondendo agora (cópia velha com o site fora diria "em dia" e apagaria o aviso de versão nova)
const sw = `const C='linha-${versao}',A=['./','index.html','manifest.webmanifest',${ICONES.map(f=>"'"+f+"'").join(',')}];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^linha-/.test(x)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/versao.json'))return;
 const guardada=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()));
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.type==='basic'){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}else if(!r.ok)return guardada().then(g=>g.type==='error'?r:g);return r}).catch(guardada))});
`;
fs.mkdirSync(saida, { recursive: true });
fs.writeFileSync(path.join(saida, 'index.html'), h);
fs.writeFileSync(path.join(saida, 'manifest.webmanifest'), JSON.stringify(manifesto, null, 1));
fs.writeFileSync(path.join(saida, 'sw.js'), sw);
for (const f of ICONES) fs.copyFileSync(path.join(pastaIcones, f), path.join(saida, f));
fs.writeFileSync(path.join(saida, 'versao.json'), JSON.stringify({ versao, geradoEm: new Date().toISOString() }));
fs.writeFileSync(path.join(saida, '.nojekyll'), '');
console.log(`Página do app da linha em ${saida} (plataforma ${versao}; ${Math.round(h.length / 1024)} KB; sem cadastro embutido; ${drvPadrao ? 'com Drive padrão' : 'sem Drive padrão'})`);
