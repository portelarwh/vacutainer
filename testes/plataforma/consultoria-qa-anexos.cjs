// Consultoria de QA, rodada 2 (20/12/2026), anexos da Manutenção: regressão das correções ANX-01 a ANX-04.
// Serve o bloco celular/manutencao do Plataforma.html desta árvore (sem cache), com o jsPDF e as marcas incorporados; dados fictícios, sem internet.
// ANX-01 PDF automático/manual não vai ao Drive sem as fotos neste celular · ANX-02 PNG leva as marcas da foto ·
// ANX-03 texto fora do WinAnsi vira equivalente no PDF · ANX-04 foto ausente aparece como "Foto não encontrada". Cada caso falhava na versão anterior.
// Uso: node testes/plataforma/consultoria-qa-anexos.cjs [prefixo-do-caso ...]
const { chromium, devices } = require('playwright'), path = require('path'), assert = require('assert/strict'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const H = require(path.join(ROOT, 'scripts/html.cjs'));
const APP = H.current().text('celular/manutencao'), JSPDF = H.load().text('biblioteca/jspdf'), MARCAS = H.current().text('comum/marcas');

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

const CASOS = {
  // ANX-01: atendimento recebido de colega chega sem as fotos; o PDF daqui sairia sem foto, com o mesmo nome, e trocaria o do Drive
  async 'ANX-01 PDF sem as fotos não vai ao Drive'(b, srv) {
    const C = await abrir(b, srv);
    const ctl = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(3); await pdfAutoVarrer();
      const auto = window.__pdfs.length; window.__pdfs.length = 0;
      await arquivoPdfLista([a]); await new Promise(r => setTimeout(r, 300));
      return { fotos: a.fotos.length, auto, manual: window.__pdfs.length };
    }, NOVO);
    assert.equal(ctl.fotos, 3, 'controle: 3 fotos no registro');
    assert.equal(ctl.auto, 1, 'controle: com as fotos no aparelho, o PDF automático é enviado'); assert.equal(ctl.manual, 1, 'controle: o PDF manual também');
    const C2 = await abrir(b, srv);
    const r = await C2.p.evaluate(async src => {
      const a = await (0, eval)(src)(3); const ids = a.fotos.map(f => f.id), guard = []; for (const id of ids) { guard.push(await FotoDB.ler(id)); await FotoDB.apagar(id); }
      const noAparelho = (await Promise.all(a.fotos.map(f => FotoDB.ler(f.id)))).filter(Boolean).length, falta = typeof fotosFaltam === 'function' ? await fotosFaltam(a) : null;
      await pdfAutoVarrer(); const auto = window.__pdfs.length;
      const f = await arquivoPdfLista([a]); await new Promise(r => setTimeout(r, 400));
      const manual = window.__pdfs.length, toast = (document.querySelector('.toast,#toast')||{}).textContent || document.body.innerText;
      /* revisão: a foto que chega depois não fica bloqueada; a varredura seguinte envia */
      for (let i = 0; i < ids.length; i++) await FotoDB.por(ids[i], guard[i]); window.__pdfs.length = 0; await pdfAutoVarrer();
      return { fotos: a.fotos.length, noAparelho, falta, auto, manual, gerou: !!f, toast, depois: window.__pdfs.length };
    }, NOVO);
    assert.equal(r.fotos, 3, '3 fotos no registro'); assert.equal(r.noAparelho, 0, '0 fotos no aparelho');
    assert.equal(r.auto, 0, 'PDF automático não envia nada ao Drive · enviados: ' + r.auto);
    assert.equal(r.manual, 0, 'arquivoPdfLista não chama k.pdf · enviados: ' + r.manual); assert.ok(r.gerou, 'o PDF ainda é gerado para o técnico'); assert.equal(r.falta, true, 'fotosFaltam acusa a foto que falta');
    assert.match(r.toast, /não está neste celular/, 'toast avisa que o PDF não vai ao Drive');
    assert.equal(r.depois, 1, 'com as fotos de volta, a varredura seguinte envia o PDF · enviados: ' + r.depois);
    assert.deepEqual(semRuido(C.erros.concat(C2.erros)), []); assert.deepEqual(C.externos.concat(C2.externos), []);
    await C.ctx.close(); await C2.ctx.close();
  },
  // ANX-02: o PNG (WhatsApp imagens / Salvar PNG) desenhava a foto crua; agora usa a foto com marcas (fotoSaida)
  async 'ANX-02 PNG leva as marcas da foto'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(1); const sem = await __img.conta(await pngRelatorio(a));
      a.fotos[0].marcas = [{ id: 'm1', t: 'ret', tp: 'seguranca', c: '#e53935', x1: 20, y1: 20, x2: 80, y2: 80, txt: '' }, { id: 'm2', t: 'seta', tp: 'seguranca', c: '#e53935', x1: 10, y1: 90, x2: 90, y2: 10, txt: '' }]; salvar();
      const comp = await __img.conta(await fotoSaida(a.fotos[0], await FotoDB.ler(a.fotos[0].id))), com = await __img.conta(await pngRelatorio(a));
      return { marcas: !!window.VAC_MARCAS, sem, comp, com };
    }, NOVO);
    assert.ok(r.marcas, 'bloco comum/marcas carregado'); assert.ok(r.comp > 500, 'fotoSaida compõe as marcas · ' + r.comp);
    assert.ok(r.com - r.sem > 300, 'o PNG tem pixels da cor da marca (sem marcas ' + r.sem + ', com marcas ' + r.com + ')');
    assert.deepEqual(semRuido(C.erros), []); assert.deepEqual(C.externos, []); await C.ctx.close();
  },
  // ANX-03: a fonte padrão do PDF (WinAnsi) trocava ≥ por "e, Ω por © etc.
  async 'ANX-03 PDF sem símbolos trocados'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(0, x => { x.sint = 'vibração ≥ 5 mm/s → Ω ✓ 😀'; });
      const t = await __img.txt(await gerarPdfLista([a])); return { t };
    }, NOVO);
    assert.ok(r.t.includes('>= 5 mm/s -> ohm OK'), 'texto equivalente no PDF: ' + (r.t.match(/vibra.{0,40}/) || ['(sintoma não achado)'])[0]);
    assert.ok(!r.t.includes('©'), 'sem © no lugar de Ω'); assert.ok(!r.t.includes('"e'), 'sem "e no lugar de ≥'); assert.ok(!/😀|\uD83D/.test(r.t), 'emoji removido');
    assert.deepEqual(semRuido(C.erros), []); assert.deepEqual(C.externos, []); await C.ctx.close();
  },
  // ANX-04: foto que sumiu do aparelho saía como quadro vazio; agora o PDF diz "Foto não encontrada"
  async 'ANX-04 foto ausente avisada no PDF'(b, srv) {
    const C = await abrir(b, srv);
    const r = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(2); const cheio = await __img.txt(await gerarPdfLista([a]));
      await FotoDB.apagar(a.fotos[1].id); const falta = await __img.txt(await gerarPdfLista([a]));
      return { cheio, falta };
    }, NOVO);
    const re = /Foto n.o encontrada/;
    assert.ok(!re.test(r.cheio), 'controle: com as 2 fotos não há aviso'); assert.ok(re.test(r.falta), 'PDF com 1 foto ausente traz "Foto não encontrada"');
    assert.match(r.falta, /neste celular/, 'e "neste celular"');
    assert.deepEqual(semRuido(C.erros), []); assert.deepEqual(C.externos, []); await C.ctx.close();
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
