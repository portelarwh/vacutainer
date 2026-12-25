// EQ-ARV-06 · filtro Área na Linha do tempo da Produção: só aparece com árvore no cadastro e funciona como o filtro Máquina, para a subárvore.
// Confere: sem árvore, o modelo é o mesmo; com árvore, linhas e ocorrências só da área; área de uma máquina só = filtro Máquina; o export da
// Produção (OEE, estados) não muda com a árvore. Dados fictícios, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs'), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T18:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee');
    const f = await quadro(page, 'Módulo Produção'); await f.waitForFunction(() => typeof App !== 'undefined' && App.tl && Store.S.db);
    await f.evaluate(() => { App.tl.date = '2026-11-10'; go('timeline'); }); await f.waitForSelector('[data-tlf="machineId"]'); await f.waitForSelector('#tloCv');
    assert.equal(await f.locator('[data-tlf="area"]').count(), 0, 'sem árvore, sem filtro');
    const lab = () => f.locator('.tlo-lab .r b').allInnerTexts(), todas = await lab(); assert.ok(todas.length > 5);
    const oc = () => f.evaluate(() => { const T = document.querySelector('#tloBody').innerText; return T; });
    const semArvore = await oc(), calc = () => f.evaluate(() => { const x = Exports.build(Store.S.db); const limpa = JSON.parse(JSON.stringify(x, (k, v) => /geradoEm|savedAt|atualizadoEm/.test(k) ? undefined : v)); return JSON.stringify(limpa); }), antes = await calc();
    await f.evaluate(() => { const c = JSON.parse(JSON.stringify(vacCad())), P = { EQ11: 'EQ10', EQ13: 'EQ11', EQ04: 'EQ03' }; for (const e of c.equipamentos) if (P[e.codigo]) e.pai = P[e.codigo]; vacDemo.salvar('cad', c); if (Store.S.cadDoc) Store.S.cadDoc = c; render(); });
    await f.waitForSelector('[data-tlf="area"]'); assert.equal(await calc(), antes, 'a árvore não muda nenhum número publicado pela Produção'); assert.equal(await oc(), semArvore, 'sem escolher área, a tela é a mesma');
    assert.deepEqual(await f.locator('[data-tlf="area"] option').evaluateAll(L => L.map(o => o.value)), ['', 'EQ03', 'EQ10', 'EQ11']);
    await f.selectOption('[data-tlf="area"]', 'EQ10'); await f.waitForFunction(() => document.querySelectorAll('.tlo-lab .r').length === 3); assert.deepEqual((await lab()).sort(), ['EQ10', 'EQ11', 'EQ13']);
    assert.deepEqual(await f.locator('[data-tlf="machineId"] option').count(), 4, 'a lista de máquinas acompanha a área');
    await f.selectOption('[data-tlf="area"]', 'EQ03'); await f.waitForFunction(() => document.querySelectorAll('.tlo-lab .r').length === 2);
    const r = await f.evaluate(() => { const L = Store.S.db.machines, id = c => L.find(m => m.code === c).id, a = 1e6, ev = {}; const base = { ...TLV_TESTE() }; function TLV_TESTE() { const d = Timeline.tm('2026-11-10T06:00'); return { a: d, b: d + 1440, lineId: 'line_vac' }; }
      const n = m => JSON.stringify([m.rows.map(r => [r.m.code, r.segs.length, r.evs.length]), m.t, m.nOcorr, m.soma, m.maiorPerda && m.maiorPerda.min]), M = f => n(Timeline.modelo(Store.S.db, { ...base, ...f }));
      return { um: M({ maquinas: new Set([id('EQ03')]) }) === M({ machineId: id('EQ03') }), sem: M({}) === M({ maquinas: null }), dois: Timeline.modelo(Store.S.db, { ...base, maquinas: new Set([id('EQ03'), id('EQ04')]) }).rows.length }; });
    assert.deepEqual(r, { um: true, sem: true, dois: 2 });
    for (const w of [1366, 800]) { await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(200); const d = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(d <= 1, 'rolagem lateral em ' + w); }
    await f.click('#tlLimpar'); await f.waitForFunction(n => document.querySelectorAll('.tlo-lab .r').length === n, todas.length); assert.equal(await f.locator('[data-tlf="area"]').inputValue(), '');
    assert.deepEqual(erros, []); console.log('timeline-area: ok');
  } catch (e) { console.error('FALHA timeline-area:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
