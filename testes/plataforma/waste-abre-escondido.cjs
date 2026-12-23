// Juiz do #396 (23/12/2026): na demonstração, abrir o Waste pela 1ª vez, sair em 0 a 120 ms e voltar em até 10 s mostrava "Exibição · 0 de 0"
// na Visão geral: o desenho feito com o quadro escondido valia como "já desenhado" e a volta não desenhava de novo. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser; const falhas = [], erros = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
    browser = await chromium.launch(require('./chromium.cjs')());
    for (const ms of [0, 40, 80, 120, 'logo após desenhar']) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
      await p.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      if (typeof ms !== 'number') await p.addInitScript(() => { if (window !== top) { const r = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { setTimeout(() => r(f), 250); return 1; }; } });   // atrasa só a 1ª conta: a saída cai entre o desenho e ela (sem isso, 11 em 72 saídas)
      await p.goto(base + '?demo=1#/oee'); const fo = await require('./quadro-pronto.cjs')(p, 'Módulo Produção'); await fo.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
      await p.evaluate(() => { location.hash = '#/perdas'; });
      if (typeof ms === 'number') await p.waitForTimeout(ms);
      else await p.evaluate(() => new Promise(ok => { const i = setInterval(() => { try { if (document.querySelector('iframe[title="Módulo Waste"]').contentWindow.eval('ABRE.em > 0')) { clearInterval(i); ok(); } } catch (e) { } }, 4); }));   // desenhou visível; a conta dos cartões cai com o quadro escondido
      await p.evaluate(() => { location.hash = '#/oee'; });   // sai durante a 1ª abertura
      const h = await p.locator('iframe[title="Módulo Waste"]').elementHandle({ timeout: 60000 }), fw = await h.contentFrame();
      await fw.waitForFunction(() => typeof ABRE !== 'undefined' && !ABRE.on && ABRE.em > 0, null, { timeout: 60000, polling: 20 });   // a 1ª visita desenhou, escondida
      if (typeof ms !== 'number') await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#/perdas'; }); await p.waitForTimeout(typeof ms === 'number' ? 2500 : 1500);
      const txt = await fw.evaluate(() => [...document.querySelectorAll('.vg-exib-b')].filter(b => b.offsetParent).map(b => b.textContent.trim()));
      if (!txt.length || txt.some(t => /· 0 de 0/.test(t))) falhas.push(`saiu ${ms}${typeof ms === 'number' ? ' ms depois de abrir' : ''}: ${JSON.stringify(txt)}`); else console.log(`ok saiu ${ms}${typeof ms === 'number' ? ' ms depois de abrir' : ''}: ${txt.join(' | ')}`);
      await ctx.close();
    }
    { // EXIB-ESCONDIDO (juiz do #399, raro: 1 em 26 saídas aos 120 ms): a pílula contada com o quadro já escondido, antes de os cartões
      // estarem nos grupos, ficava "0 de 0" para sempre. Caso determinístico: com o quadro escondido entra uma área nova de cartões; na volta,
      // a pílula dela mostra os cartões.
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
      await p.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '?demo=1#/perdas'); const fw = await require('./quadro-pronto.cjs')(p, 'Módulo Waste');
      await fw.waitForFunction(() => [...document.querySelectorAll('.vg-exib-b')].some(b => b.offsetParent && / de [1-9]/.test(b.textContent)), null, { timeout: 60000 });
      await p.evaluate(() => { document.querySelector('iframe[title="Módulo Waste"]').style.display = 'none'; }); await p.waitForTimeout(100);
      await fw.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '<span data-vg-exibir="#t-sint"></span><div id="t-sint"><div class="vg-grade"><div class="card" data-vg-key="sint1"><h3>Cartão 1</h3></div><div class="card" data-vg-key="sint2"><h3>Cartão 2</h3></div></div></div>'; document.querySelector('main').prepend(d); });
      await p.waitForTimeout(600); await p.evaluate(() => { document.querySelector('iframe[title="Módulo Waste"]').style.display = ''; }); await p.waitForTimeout(1000);
      const txt = await fw.evaluate(() => document.querySelector('[data-vg-exibir="#t-sint"] .vg-exib-b')?.textContent.trim() || '');
      if (!/· 2 de 2/.test(txt)) falhas.push(`contagem feita com o quadro escondido: ${JSON.stringify(txt)}`); else console.log(`ok contagem feita com o quadro escondido: ${txt}`);
      await ctx.close();
    }
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-abre-escondido');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
