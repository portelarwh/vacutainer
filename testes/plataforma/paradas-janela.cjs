// Paradas 3.1.0 · EQ-LINHA-TEMPO (E-18): o link #janela=EQUIPAMENTO|DE|ATE|EVENTO abre o Paradas na lista de paradas já filtrada no equipamento e no período,
// com a parada marcada aberta (EVENTO é opcional). Demonstração (dados fictícios); o link é o mesmo que o Equipamentos monta.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    const base = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';
    // o Equipamentos monta o link; abrir pelo link
    await page.goto(base + '#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.sq-viz', { timeout: 30000 });
    await f.click('[data-viz="tempo"]'); await page.waitForTimeout(300);
    await f.click('.tl-t button.tl-s.eD >> nth=0'); await page.waitForTimeout(200);
    const href = await f.locator('.tl-pn a.pri').getAttribute('href');
    assert.match(decodeURIComponent(href), /janela=/);
    await page.goto(href); await page.reload();
    const p = await (await page.locator('iframe[title="Módulo Paradas"]').elementHandle({ timeout: 60000 })).contentFrame();
    await p.waitForFunction(() => typeof F !== 'undefined' && F.eq, null, { timeout: 30000 });
    const est = await p.evaluate(() => ({ eq: F.eq, de: F.de, ate: F.ate, rota: App.route }));
    assert.equal(est.eq, 'EQ03', 'filtra o equipamento'); assert.equal(est.de, '2026-11-10'); assert.equal(est.ate, '2026-11-10');
    // a parada marcada abre (só quando o link traz o evento)
    const evento = decodeURIComponent(href).split('|')[3];
    if (evento) { await p.waitForSelector('.mod-bg, .mod, [role="dialog"]', { timeout: 15000 }); assert.ok(await p.locator('.mod-bg, .mod, [role="dialog"]').count() >= 1, 'parada marcada aberta (' + evento + ')'); }
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('paradas-janela: ok');
  } catch (e) { console.error('FALHA paradas-janela:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
