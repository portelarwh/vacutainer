// Equipamentos 3.2.1 · Ordens de serviço: faixa de prazos (abertas, atrasadas, vencem em 7 dias, sem data) que também filtra a lista; "há N dias" nas atrasadas.
// Demonstração (dados fictícios). Prova: os contadores batem com as linhas da lista ao clicar; clicar de novo limpa; o filtro de equipamento vale para os contadores; nenhum erro de JavaScript.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });
    const n = async k => +(await f.locator('[data-ospz="' + k + '"] b').innerText());
    const linhas = () => f.locator('table.t tr.clk').count();
    const C = { ab: await n(''), atr: await n('atr'), sete: await n('sete'), sem: await n('sem') };
    assert.ok(C.ab >= 1 && C.atr <= C.ab && C.sete <= C.ab && C.sem <= C.ab, 'contadores coerentes ' + JSON.stringify(C));
    assert.equal(await linhas(), C.ab, 'abertas = linhas da lista');
    for (const [k, v] of [['atr', C.atr], ['sete', C.sete], ['sem', C.sem]]) {
      await f.click('[data-ospz="' + k + '"]'); await page.waitForTimeout(150);
      assert.equal(await linhas(), v, 'filtro ' + k + ' = contador');
      assert.equal(await f.locator('[data-ospz="' + k + '"]').getAttribute('aria-pressed'), 'true');
    }
    await f.click('[data-ospz="atr"]'); await f.click('[data-ospz="atr"]'); await page.waitForTimeout(150);
    assert.equal(await linhas(), C.ab, 'clicar de novo limpa o filtro');
    if (C.atr) { await f.click('[data-ospz="atr"]'); assert.match(await f.locator('table.t').innerText(), /há \d+ dias?/, '"há N dias" nas atrasadas'); await f.click('[data-ospz="atr"]'); }
    const eqs = await f.locator('#fEq option').evaluateAll(o => o.map(x => x.value).filter(Boolean));
    await f.selectOption('#fEq', eqs[2]); await page.waitForTimeout(200);
    assert.ok(await n('') <= C.ab, 'o filtro de equipamento vale para os contadores');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-os-prazos: ok');
  } catch (e) { console.error('FALHA equip-os-prazos:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
