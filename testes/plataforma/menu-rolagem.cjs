// Menus da casca (Mais, TV) e rolagem (22/12/2026). Dados fictícios (demonstração), America/Sao_Paulo, 768 × 700. Prova:
//  1. um evento de rolagem sem deslocamento do botão (rolagem que chega depois da abertura: clique que rola até o botão, toque durante a
//     rolagem por inércia no tablet) não fecha o menu; antes fechava (teste tela, CI do #368: 0 itens no lugar de 4);
//  2. rolagem de verdade, que tira o botão do lugar, fecha o menu, como antes.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await (await browser.newContext({ viewport: { width: 768, height: 700 }, timezoneId: 'America/Sao_Paulo' })).newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00-03:00'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/gel');
    const g = await quadro(p, 'Módulo Gestão de Gel'); await g.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const mais = p.locator('.engine-commands button[aria-haspopup="menu"]').filter({ hasText: /Mais/ }), menu = p.getByRole('menu', { name: /Mais/ });
    const abrir = async () => { await mais.scrollIntoViewIfNeeded(); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await mais.click(); await menu.waitFor(); };
    const quadros = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

    await abrir();
    const y0 = await p.evaluate(() => scrollY);
    await p.evaluate(() => { document.dispatchEvent(new Event('scroll')); window.dispatchEvent(new Event('scroll')); }); await quadros(); await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => scrollY), y0, 'nada rolou');
    assert.equal(await menu.isVisible(), true, 'rolagem sem deslocamento do botão não fecha o menu');
    assert.equal(await p.getByRole('menuitem').count(), 4);
    console.log('ok rolagem sem deslocamento do botão: o menu Mais continua aberto, com 4 itens');

    assert.ok(await p.evaluate(() => document.documentElement.scrollHeight > innerHeight + 200), 'a página rola');
    const antes = await mais.boundingBox();
    await p.evaluate(() => window.scrollBy(0, scrollY > 150 ? -150 : 150)); await quadros(); await p.waitForTimeout(200);
    const depois = await mais.boundingBox();
    assert.notEqual(Math.round(depois.y), Math.round(antes.y), 'o botão saiu do lugar');
    assert.equal(await menu.count(), 0, 'rolagem de verdade fecha o menu');
    assert.equal(await mais.getAttribute('aria-expanded'), 'false');
    console.log('ok rolagem de verdade (o botão saiu do lugar): o menu fecha');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  } finally { await browser?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
