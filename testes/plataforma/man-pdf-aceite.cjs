// ANX-09 (consultoria QA, 21/12/2026): PDF do atendimento da Manutenção com sobretítulo de marca, "Gerado em" no rodapé, duração num formato só
// (ficha = resumo; fim antes do início = "—") e bloco de aceite (técnico com nome impresso e produção), sem separar o bloco entre páginas.
// Serve só o bloco celular/manutencao (PLATAFORMA_HTML opcional para testar outra versão do arquivo); jsPDF injetado; dados fictícios, sem internet.
// Uso: node testes/plataforma/man-pdf-aceite.cjs [prefixo-do-caso ...]
const { chromium, devices } = require('playwright'), path = require('path'), assert = require('assert/strict'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const H = require(path.join(ROOT, 'scripts/html.cjs'));
const FONTE = process.env.PLATAFORMA_HTML ? H.fromHtml(require('fs').readFileSync(process.env.PLATAFORMA_HTML, 'utf8')) : H.current();
const APP = FONTE.text('celular/manutencao'), JSPDF = H.load().text('biblioteca/jspdf'), MARCAS = FONTE.text('comum/marcas');

// Fotos de teste (canvas) e leitura do texto do PDF (jsPDF não comprime: as strings ficam no fluxo, em latin1).
const GERADOR = `window.__img={async jpeg(w,h,cor,nome){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);
  return new File([await new Promise(r=>c.toBlob(r,'image/jpeg',.9))],nome||'foto.jpg',{type:'image/jpeg'})},
 async txt(blob){return new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer())).replace(/\\s+/g,' ')},
 async conta(blob){const bm=await createImageBitmap(blob),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const g=c.getContext('2d');g.drawImage(bm,0,0);
  const d=g.getImageData(0,0,bm.width,bm.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>150&&d[i+1]<110&&d[i+2]<110)n++;return n}};`;
// Drive simulado: registra cada PDF que o app tentaria enviar.
const BK = `window.__pdfs=[];window.VAC_LINHA_BK={destino:()=>'drive-fictício',itens:()=>{},pdf:async(b,nome)=>{window.__pdfs.push(nome);return{ok:true}}};`;

async function abrir(browser, srv) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true }), externos = [], erros = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
  await ctx.clock.install({ time: new Date('2026-12-15T10:00:00-03:00') });
  await ctx.addInitScript(GERADOR); await ctx.addInitScript(BK); await ctx.addInitScript(MARCAS);
  await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
  const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(() => localStorage.setItem('mm.passos', 'false'));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => typeof AT !== 'undefined');
  return { p, ctx, erros, externos };
}
// atendimento concluído e completo, com n fotos azuis; mod() ajusta antes de salvar
const NOVO = `async(n,mod)=>{const a=novo();a.eq='EQ01';a.tec='Técnico Teste';a.tecId='U7';a.tipo='corretiva';a.cond='linha';a.mf='MF01';a.ini='2026-12-15T08:00';a.fim='2026-12-15T09:00';a.sit='concluida';
  a.sint='Ruído';a.causa='Rolamento';a.acao='Troca do rolamento';AT.unshift(a);if(n)await anexarFotos(a,await Promise.all(Array.from({length:n},(_,i)=>__img.jpeg(1200,900,'#2050c0','f'+i+'.jpg'))));if(mod)mod(a);salvar();return a}`;
const semRuido = e => e.filter(x => !/404|Failed to load/.test(x));


// atendimento de 135 min (23:50 -> 02:05) para a ficha e o resumo; 2 atendimentos para ter capa
const DOIS = `async()=>{const mk=(id,ini,fim)=>{const a=novo();a.id=id;a.eq='EQ01';a.tec='Técnico Teste';a.tecId='U7';a.tipo='corretiva';a.cond='linha';a.mf='MF01';a.ini=ini;a.fim=fim;a.sit='concluida';a.sint='Ruído';a.causa='Rolamento';a.acao='Troca';return a};
  return [mk('a1','2026-12-14T23:50','2026-12-15T02:05'),mk('a2','2026-12-15T08:00','2026-12-15T07:30')]}`;
const CASOS = {
  async 'ANX-09a sobretítulo, Gerado em e duração única'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => {
      const [a1, a2] = await (0, eval)(src)(); const um = await __img.txt(await gerarPdfLista([a1])), dois = await __img.txt(await gerarPdfLista([a1, a2])), ro = await __img.txt(await gerarPdfRotina({ id: 'r1', data: '2026-12-15', tec: 'Técnico Teste', linhas: [{ id: 'l', eq: 'EQ01', tipo: 'outros', min: 30 }] }));
      return { um, dois, ro };
    }, DOIS);
    assert.ok(r.um.includes('LINHA VACUTAINER'), 'sobretítulo de marca no atendimento'); assert.match(r.um, /LINHA VACUTAINER . MANUTEN.{1,2}O/);
    assert.match(r.um, /Gerado em 15\/12\/2026 10:00/, 'Gerado em (hora local do aparelho) no rodapé'); assert.match(r.um, /p.gina 1 de 1/);
    assert.match(r.dois, /Gerado em 15\/12\/2026 10:00/); assert.ok((r.dois.match(/LINHA VACUTAINER/g) || []).length >= 3, 'marca na capa e em cada atendimento');
    assert.match(r.ro, /LINHA VACUTAINER/); assert.match(r.ro, /Gerado em 15\/12\/2026 10:00/, 'a Rotina segue o mesmo padrão');
    assert.match(r.um, /2h15/, 'ficha com a duração no formato do resumo'); assert.ok(!/135 min/.test(r.um), 'sem "135 min" na ficha');
    assert.ok(/2h15/.test(r.dois) && !/135 min/.test(r.dois), 'resumo e ficha no mesmo formato');
    assert.ok(!/-30 min/.test(r.dois), 'fim antes do início não mostra -30 min'); assert.match(r.dois, /07:30 . —/, 'fim antes do início: "—" como no resumo');
    assert.deepEqual(semRuido(C.erros), []); assert.deepEqual(C.externos, []); await C.ctx.close();
  },
  async 'ANX-09b rodapé não passa da margem com nome longo'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => {
      const [a1] = await (0, eval)(src)(); a1.osId = 'OS-1'; a1.eq = 'EQ01'; const J = jsPdf(); const doc = new J({ unit: 'mm', format: 'a4' }), tx = doc.text.bind(doc), larg = [];
      doc.text = (t, x, y, o) => { if (y > 285) larg.push([String(t), x, doc.getTextWidth(String(t)), o && o.align]); return tx(t, x, y, o) };
      const orig = window.jspdf.jsPDF; window.VAC_LINHA_JSPDF = () => function () { return doc }; 
      a1.id = 'x'.repeat(200); await gerarPdfLista([a1]); return larg.map(([t, x, w, al]) => ({ t, ini: al === 'right' ? x - w : x, fim: al === 'right' ? x : x + w }));
    }, DOIS);
    assert.ok(r.length >= 2, 'rodapé com duas partes'); for (const f of r) { assert.ok(f.ini >= 13.9 && f.fim <= 196.1, 'dentro da margem: ' + f.t.slice(0, 40) + ' ' + f.fim); }
    assert.ok(r.some(f => /p.gina 1 de/.test(f.t)), 'página x de y preservada com nome cortado'); await C.ctx.close();
  },
  async 'ANX-09c aceite com nome do técnico, inteiro e sem órfão'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => {
      const [a1] = await (0, eval)(src)(); const curto = await __img.txt(await gerarPdfLista([a1]));
      /* 9 fotos (3 linhas de 50 mm) empurram o aceite para o fim da página: ele precisa ir inteiro para a seguinte */
      const f = await Promise.all(Array.from({ length: 9 }, (_, i) => __img.jpeg(1200, 900, '#2050c0', 'f' + i + '.jpg'))); await anexarFotos(a1, f); AT.unshift(a1);
      const cheio = await gerarPdfLista([a1]); return { curto, cheio: await __img.txt(cheio) };
    }, DOIS);
    for (const t of [r.curto, r.cheio]) {
      assert.ok(t.includes('Aceite do atendimento'), 'bloco de aceite'); assert.equal((t.match(/Data: ____\/____\/______/g) || []).length, 2, 'Data nas duas linhas');
      assert.match(t, /Produ.{1,2}o \\?\(nome e assinatura\\?\)/, (t.match(/.{40}Produ.{60}/)||["sem Produ"])[0]); const i = t.indexOf('Aceite do atendimento'), resto = t.slice(i);
      assert.ok(/T.cnico/.test(resto) && resto.includes('Técnico Teste'), 'rótulo Técnico e nome do técnico abaixo da linha');
    }
    const pag = t => t.split(/\/Type \/Page\b(?!s)/).slice(1), pg = pag(r.cheio);
    const comAc = pg.filter(p => p.includes('Aceite do atendimento')); assert.equal(comAc.length, 1, 'aceite em uma só página');
    assert.ok(comAc[0].includes('Data: ____') && /Produ.{1,2}o /.test(comAc[0]) && comAc[0].includes('Técnico Teste'), 'a página do aceite tem o bloco inteiro (nada órfão)');
    assert.deepEqual(semRuido(C.erros), []); await C.ctx.close();
  },
  async 'ANX-05 pacote leva arq (nome do PDF) só com fotos'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => { const [a1] = await (0, eval)(src)(); const sem = pacote(a1); await anexarFotos(a1, [await __img.jpeg(800, 600, '#2050c0', 'f.jpg')]); const com = pacote(a1).arq; a1.porte = 'rapido'; return { sem: sem.arq, com, rapido: pacote(a1).arq, nome: nomeRelatorio(a1) }; }, DOIS);
    assert.equal(r.sem, undefined, 'sem fotos o pacote fica como antes'); assert.ok(r.nome.endsWith('.pdf')); assert.equal(r.com, r.nome, 'arq = nomeRelatorio(a)'); assert.equal(r.rapido, undefined, 'rápido não gera PDF automático: sem arq'); await C.ctx.close();
  },
  async 'ANX-09d prévia/impressão HTML espelha o PDF'(b, srv) {
    const C = await abrir(b, srv);
    const h = await C.p.evaluate(async src => { const [a1] = await (0, eval)(src)(); return relHtml(relModelo(a1), [], false, a1.id); }, DOIS);
    for (const t of ['LINHA VACUTAINER · MANUTENÇÃO', 'Aceite do atendimento', 'Produção (nome e assinatura)', 'Gerado em 15/12/2026 10:00', 'Data: ____/____/______', '2h15']) assert.ok(h.includes(t), t);
    await C.ctx.close();
  },
};

(async () => {
  const filtro = process.argv.slice(2), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(APP); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()); let falhas = 0;
  for (const [nome, fn] of Object.entries(CASOS)) {
    if (filtro.length && !filtro.some(f => nome.startsWith(f))) continue;
    try { await fn(browser, srv); console.log('ok   ' + nome); } catch (e) { falhas++; console.log('FALHA ' + nome.split(' ')[0] + ' · ' + String(e.message).split('\n')[0]); }
  }
  await browser.close(); srv.close();
  if (falhas) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
