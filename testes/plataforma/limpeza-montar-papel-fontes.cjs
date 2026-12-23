// Pacote A · A4: o A4 do Montar checklist não corta texto com nenhuma fonte instalada. A linha "Parcial … · Previsto … com N pessoas" era uma
// linha só, sem quebra, numa faixa de 6 mm, com a letra reduzida pela contagem de caracteres (medida pensada na largura da Arial): com a DejaVu
// Sans (a fonte que sobra onde não há Arial nem Liberation) o "Previsto 18h10 · 7h02 com 3 pessoas" saía do papel (limpeza-montar, linha 70,
// falhava em toda execução local com DejaVu e passava no CI, que tem a Liberation Sans no lugar da Arial). Mede as três mensagens de nível em
// cada fonte: nada passa da faixa nem da folha, e o "Previsto" fica inteiro dentro dela. Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
/* a da plataforma (sem forçar) e as instaladas aqui e no CI: largas (DejaVu), estreitas (Liberation/Arial), com serifa e monoespaçada */
const FONTES = ['', 'DejaVu Sans', 'Liberation Sans', 'Inter', 'FreeSans', 'DejaVu Serif', 'Liberation Serif', 'DejaVu Sans Mono', 'Liberation Mono'];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await ctx.newPage(), erros = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-07T02:30:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha?tab=cil');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await f.waitForSelector('.cil-subs'); await f.evaluate(() => { window.print = () => {}; });
    await f.click('[data-cilsub="montar"]'); await f.waitForSelector('#cilMt');
    for (const n of [1, 2, 3]) await f.click(`[data-mtc="*|${n}"]`); assert.equal(await f.$$eval('#cilMt [data-mtl]', L => L.length), 91);
    const falhas = []; let medidas = 0;
    for (const [caso, tira] of [['linha inteira', null], ['sem LIM-13', 'LIM-13'], ['sem LIM-13 e LIM-01', 'LIM-01']]) {
      if (tira) await f.click(`[data-mtrm="${tira}"]`);
      await f.click('#cilMtImp');
      for (const fonte of FONTES) {
        const r = await f.evaluate(fonte => {
          const pr = document.querySelector('#fmPrint'), st = document.createElement('style'); st.textContent = fonte ? `#fmPrint,#fmPrint *{font-family:"${fonte}"!important}` : ''; document.head.appendChild(st); pr.style.display = 'block';
          const o = { cort: [], fora: [], n: 0, previsto: 0 };
          for (const p of pr.querySelectorAll('.fm-pg')) {
            if (p.scrollWidth > p.clientWidth + 1) o.cort.push('folha ' + p.scrollWidth + '>' + p.clientWidth);
            for (const x of p.querySelectorAll('.fm-reg,.fm-c,.fm-c b,.cil-dg')) { o.n++; if (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1) o.cort.push(x.className + ' ' + x.scrollWidth + 'x' + x.scrollHeight + '>' + x.clientWidth + 'x' + x.clientHeight + ': ' + x.textContent.replace(/\s+/g, ' ').slice(0, 70)); }
            for (const row of p.querySelectorAll('.cil-parc')) { const R = row.getBoundingClientRect(); for (const c of row.children) { const q = c.getBoundingClientRect(); if (q.left < R.left - 1 || q.right > R.right + 1 || q.top < R.top - 1 || q.bottom > R.bottom + 1) o.fora.push(c.textContent.replace(/\s+/g, ' ').slice(0, 60) + ' [' + Math.round(q.left - R.left) + '..' + Math.round(q.right - R.left) + ' de ' + Math.round(R.width) + ']'); } if (/Previsto \d/.test(row.textContent)) o.previsto++; }
          }
          pr.style.display = ''; st.remove(); return o;
        }, fonte);
        medidas += r.n; assert.ok(r.previsto >= 1, caso + ': a linha do Previsto está no papel');
        for (const x of [...r.cort, ...r.fora]) falhas.push(caso + ' · ' + (fonte || 'fonte da plataforma') + ': ' + x);
      }
    }
    assert.deepEqual(falhas, [], 'texto cortado no papel:\n' + falhas.join('\n'));
    assert.deepEqual(erros, []);
    console.log('ok A4 do Montar sem corte em ' + FONTES.length + ' fontes (da plataforma, DejaVu, Liberation, Inter, FreeSans, com serifa e monoespaçadas) e nas três mensagens de nível: ' + medidas + ' caixas medidas');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
