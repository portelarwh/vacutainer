// Mapa aberto por cima da ficha do Equipamentos (25/12/2026): um endereço da mesma página (#/equip?tab=os) fecha o Mapa e abre a aba pedida; antes o destino se perdia.
// O Voltar do navegador continua fechando só o Mapa. Dados fictícios (demonstração), sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), erros = []; page.on('pageerror', e => erros.push(e.message)); await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
    await page.addInitScript(() => { if (window === top) addEventListener('hashchange', e => { if (!window.__atrasa || !e.isTrusted) return; e.stopImmediatePropagation(); setTimeout(() => dispatchEvent(new HashChangeEvent('hashchange', { oldURL: e.oldURL, newURL: e.newURL })), 300); }, true); });
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?tab=equip'); const f = await require('./quadro-pronto.cjs')(page, 'Módulo Equipamentos');
    const aba = t => f.waitForFunction(t => App.tab === t, t, { timeout: 8000 }).catch(async () => assert.equal(await f.evaluate(() => App.tab), t, 'aba do Equipamentos')), fechado = () => page.waitForFunction(() => !window.vacAppHost.sobre() && !document.querySelector('.module-sobre'), null, { timeout: 8000 });
    const abrir = async () => { assert.equal(await page.evaluate(() => window.vacAppHost.sobrepor('linha', 'foco=EQ02&sobre=1', 'equip')), true); await page.locator('.module-sobre iframe:not(.abrindo)').waitFor({ timeout: 60000 }); await page.waitForTimeout(500); };
    await aba('equip'); await abrir(); await page.evaluate(() => { location.hash = '#/equip?tab=os'; }); await fechado(); await aba('os'); await page.waitForTimeout(1500); assert.equal(await f.evaluate(() => App.tab), 'os', 'a aba pedida fica'); assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=os\b/);
    console.log('ok endereço da mesma página com o Mapa aberto: fecha e abre a aba pedida');
    await page.evaluate(() => history.back()); await aba('equip'); await page.waitForTimeout(500); assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip\b/); assert.equal(await page.evaluate(() => window.vacAppHost.sobre()), null);
    console.log('ok Voltar desse endereço: a aba de antes, sem o Mapa');
    /* SOBRE-VOLTAR-PERDIDO: com a página ocupada, o hashchange chega depois do segundo popstate (o Voltar que pula a entrada do Mapa fechado). Aqui ele é atrasado de propósito */
    await abrir(); await page.evaluate(() => { location.hash = '#/equip?tab=os'; }); await fechado(); await aba('os'); await page.waitForTimeout(1500);
    await page.evaluate(() => { window.__atrasa = true; history.back(); }); await aba('equip'); await page.waitForTimeout(500); assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip\b/); await page.evaluate(() => { window.__atrasa = false; });
    console.log('ok Voltar com a página ocupada (hashchange atrasado): não se perde');
    /* o mesmo saindo de página sem endereço de módulo (Início, Importações) e de outro módulo, com e sem atraso */
    for (const destino of ['#/inicio', '#/importacoes', '#/oee?tab=launch']) for (const atrasa of [false, true]) {
      await abrir(); await page.evaluate(d => { location.hash = d; }, destino); await fechado(); await page.waitForTimeout(1500); assert.equal(await page.locator('iframe[title="Módulo Equipamentos"]').isVisible(), false, destino);
      await page.evaluate(a => { window.__atrasa = a; history.back(); }, atrasa); await page.waitForTimeout(1500); await page.evaluate(() => { window.__atrasa = false; });
      assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip\b/, 'endereço, saindo de ' + destino); assert.equal(await page.locator('iframe[title="Módulo Equipamentos"]').isVisible(), true, 'a tela volta ao Equipamentos, saindo de ' + destino + (atrasa ? ' com atraso' : '')); assert.equal(await f.evaluate(() => App.tab), 'equip');
    }
    console.log('ok Voltar de Início, Importações e Produção, com e sem atraso');
    await abrir(); await page.evaluate(() => history.back()); await fechado(); await page.waitForTimeout(500); assert.equal(await f.evaluate(() => App.tab), 'equip'); assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip\b/);
    console.log('ok Voltar com o Mapa aberto: só fecha');
    assert.deepEqual(erros, []); console.log('ok casca-sobre-endereco');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
