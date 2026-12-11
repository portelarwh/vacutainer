// Plataforma 3.2.62 · menu lateral da casca recolhível (pedido do responsável, 11/12/2026). Demonstração, dados fictícios. Prova:
//  1. o botão "Recolher o menu lateral" existe no desktop e recolhe para só ícones (64 px); o conteúdo ocupa o espaço (margem 64 px);
//  2. recolhido, cada item continua clicável e tem nome (title/aria-label); o selo de ações da Iniciativas continua visível;
//  3. o estado fica salvo por pessoa (vac.casca.menuRecolhido) e volta ao recarregar; expandir volta a 220 px com os textos;
//  4. no celular (≤760 px) o botão não aparece e o menu continua o de sempre; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage(), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    const url = 'http://127.0.0.1:' + srv.address().port + '/?demo=1#/inicio';
    await page.goto(url); await page.waitForSelector('.sidebar .nav-item');
    const larg = () => page.evaluate(() => ({ sb: Math.round(document.querySelector('.sidebar').getBoundingClientRect().width), ml: Math.round(parseFloat(getComputedStyle(document.querySelector('.main-shell')).marginLeft)) }));
    assert.deepEqual(await larg(), { sb: 220, ml: 220 }, 'começa expandido');
    assert.equal(await page.locator('.sidebar-collapse').getAttribute('aria-pressed'), 'false');

    await page.click('.sidebar-collapse'); await page.waitForTimeout(400);
    assert.deepEqual(await larg(), { sb: 64, ml: 64 }, 'recolhido: 64 px e conteúdo acompanha');
    assert.equal(await page.locator('.sidebar-collapse').getAttribute('aria-pressed'), 'true');
    const vis = await page.evaluate(() => [...document.querySelectorAll('.sidebar .nav-item')].map(b => ({ n: b.getAttribute('title') || b.getAttribute('aria-label') || '', txt: [...b.querySelectorAll('span')].some(s => s.offsetParent !== null && s.textContent.trim() && !s.classList.contains('nav-dot')), w: Math.round(b.getBoundingClientRect().width) })));
    assert.ok(vis.length >= 8 && vis.every(v => v.n && !v.txt && v.w > 30 && v.w <= 64), 'só ícones, todos com nome: ' + JSON.stringify(vis));
    assert.equal(await page.evaluate(() => { const c = document.querySelector('.nav-count'); return !c || (c.offsetParent !== null && c.getBoundingClientRect().right <= 66) }), true, 'selo de ações visível dentro do menu');
    await page.click('.sidebar .nav-item[title="Waste"]'); await page.waitForSelector('iframe[title="Módulo Waste"]', { timeout: 60000 });
    assert.equal((await larg()).sb, 64, 'continua recolhido ao navegar');
    assert.equal(await page.evaluate(() => localStorage.getItem('vac.casca.menuRecolhido')), '1');
    await page.screenshot({ path: process.env.SHOT || '/tmp/menu-recolhido.png' });
    console.log('ok recolher: 64 px, só ícones com nome, conteúdo acompanha, navegação funciona');

    await page.reload(); await page.waitForSelector('.sidebar .nav-item');
    assert.equal((await larg()).sb, 64, 'estado volta ao recarregar');
    await page.click('.sidebar-collapse'); await page.waitForTimeout(400);
    assert.deepEqual(await larg(), { sb: 220, ml: 220 });
    assert.ok(await page.locator('.sidebar .nav-item span:visible', { hasText: 'Waste' }).count() === 1, 'textos voltam');
    assert.equal(await page.evaluate(() => localStorage.getItem('vac.casca.menuRecolhido')), '0');
    console.log('ok estado salvo por pessoa; expandir volta a 220 px com os textos');

    await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(300);
    assert.equal(await page.locator('.sidebar-collapse').isVisible(), false, 'celular: sem o botão');
    assert.deepEqual(erros, []); console.log('ok celular sem o botão; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
