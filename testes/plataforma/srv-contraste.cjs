// Plataforma 3.1.6 · SRV-CONTRASTE (relato do responsável, 01/12/2026): na barra do servidor (Produção › Lançamento), o trecho "sem caixa > 10 min"
// era uma hachura cinza a 35% sobre transparente e quase não aparecia sobre a cor do catálogo. Prova: a faixa e a legenda usam listras na cor da
// tinta alternadas com a superfície, com borda na tinta (contraste em qualquer catálogo e no tema escuro). Só aparência. Demonstração.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const box = document.createElement('div'); box.innerHTML = '<div class="srv-track"><div class="srv-seg" style="left:0;width:100%;--cc:#b52f6d"></div><div class="srv-ev parada" style="left:40%;width:5%"></div></div><span class="srv-lg parada"></span>';
      document.body.appendChild(box);
      const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(), probe = document.createElement('i'); probe.style.color = ink; document.body.appendChild(probe);
      const inkRgb = getComputedStyle(probe).color, ev = getComputedStyle(box.querySelector('.srv-ev.parada')), lg = getComputedStyle(box.querySelector('.srv-lg.parada'));
      return { inkRgb, evBg: ev.backgroundImage, evBorda: parseFloat(ev.borderTopWidth), evCorBorda: ev.borderTopColor, lgBg: lg.backgroundImage, lgBorda: parseFloat(lg.borderTopWidth) };
    });
    assert.ok(r.evBg.includes(r.inkRgb) && r.evBorda >= 1 && r.evCorBorda === r.inkRgb, 'faixa "sem caixa" com listras e borda na cor da tinta: ' + JSON.stringify(r));
    assert.ok(!/0\.35\)/.test(r.evBg), 'sem a hachura cinza a 35%');
    assert.ok(r.lgBg.includes(r.inkRgb) && r.lgBorda >= 1, 'legenda igual à faixa');
    assert.deepEqual(erros, []);
    console.log('ok faixa "sem caixa > N min" com listras tinta/superfície e borda; legenda igual');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
