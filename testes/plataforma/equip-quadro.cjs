// Equipamentos 3.4.0 · EQ-QUADRO (matriz E-05 e E-06): o Quadro de saúde filtra por Todas / Críticas / Atenção / Saudáveis (com contagem) e agrupa por saúde ou pelo fluxo da Linha 360° (Comum, SST, EDTA).
// Demonstração (dados fictícios). Prova: as contagens batem com as peças; cada filtro mostra só aquela saúde; agrupar por fluxo cria os grupos, com a soma igual ao quadro (um equipamento em mais de um fluxo aparece em cada um); sem erro de JavaScript.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.sq-fq', { timeout: 30000 });
    const cont = async k => +(await f.locator('[data-fq="' + k + '"] b').innerText()), pecas = () => f.locator('.sq-t').count();
    const C = { todas: await cont('todas'), crit: await cont('crit'), warn: await cont('warn'), ok: await cont('ok') };
    assert.ok(C.todas >= 5 && C.crit + C.warn + C.ok === C.todas, 'contagens somam o total ' + JSON.stringify(C));
    assert.equal(await pecas(), C.todas, 'Todas = peças');
    for (const k of ['crit', 'warn', 'ok']) {
      await f.click('[data-fq="' + k + '"]'); await page.waitForTimeout(150);
      assert.equal(await pecas(), C[k], 'filtro ' + k + ' = contagem');
      assert.equal(await f.locator('.sq-t:not(.' + k + ')').count(), 0, 'só a saúde ' + k);
      assert.equal(await f.locator('[data-fq="' + k + '"]').getAttribute('aria-pressed'), 'true');
    }
    await f.click('[data-fq="todas"]');
    await f.selectOption('#sqAgr', 'fluxo'); await page.waitForTimeout(200);
    const grupos = await f.locator('.sq-gt').allInnerTexts();
    assert.ok(grupos.length >= 1 && grupos.some(g => /Fluxo (Comum|SST|EDTA)/.test(g)), 'grupos por fluxo: ' + grupos.join(' | '));
    const soma = await f.locator('.sq-t').count();
    assert.ok(soma >= C.todas, 'cada equipamento aparece ao menos uma vez (em mais de um fluxo, uma por fluxo)');
    await f.click('[data-fq="crit"]'); await page.waitForTimeout(150);
    assert.ok((await pecas()) >= C.crit, 'filtro e agrupamento juntos');
    await f.click('[data-fq="todas"]'); await f.selectOption('#sqAgr', 'saude'); await page.waitForTimeout(150);
    assert.equal(await f.locator('.sq-gt').count(), 0, 'por saúde: sem títulos de grupo'); assert.equal(await pecas(), C.todas);
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-quadro: ok');
  } catch (e) { console.error('FALHA equip-quadro:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
