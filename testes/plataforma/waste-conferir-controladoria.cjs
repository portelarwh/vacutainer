// Plataforma 3.2.56 · Waste › Qualidade dos dados › Conferir com a controladoria: lê a aba "Waste Report" do Excel da controladoria e compara com o Waste
// por ordem e por componente. Fixture em memória: uma ordem igual, uma com o desvio de um componente alterado, uma só na controladoria e uma só no Waste.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows.length);
    const r = await f.evaluate(async () => {
      B.rows.forEach(x => x.sup = true); B.config.sign = 'sap';
      B.imports.push({ id: 'cc', tipo: 'KKBC_ORD', status: 'importado', data: '2026-11-27T10:00:00Z', periodos: ['2026-11'] });
      const L = (id, ordem, comp, cT, cR, dEstr, dEmp) => ({ id, imp: 'cc', ordem, per: '2026-11', prod: 'P1', cat: 'P1', comp, cT, cR, dEstr, dEmp, moeda: 'BRL' });
      B.rows.push(L('a1', '900001', 'C1', 100, 130, 20, 10), L('a2', '900001', 'C2', 50, 40, -5, -5),      /* igual nos dois */
        L('b1', '900002', 'C1', 200, 260, 40, 20), L('b2', '900002', 'C3', 10, 10, 0, 0),                    /* diferente em C1 */
        L('w1', '900004', 'C1', 30, 35, 5, 0));                                                              /* só no Waste */
      const serial = 46000 + 0, hd = ['SKU', 'DESCRIÇÃO', 'ORDEM DE PRODUÇÃO', 'SKU COMPONENTE', 'DESCRIÇÃO COMPONENTE', 'CUSTO TEÓRICO TOTAL (BRL)', 'CUSTO REAL TOTAL (BRL)', 'DESVIO DE ESTRUTURA (BRL)', 'DESVIO EMPREGADO (BRL)', 'DESVIO REAL VS TEÓRICO (BRL)', 'TIPO DE ORDEM', 'LINHA', 'DATA'];
      const nov = Math.round(Date.UTC(2026, 10, 15) / 864e5) + 25569;
      const lin = (o, c, cT, cR, e, m) => ['P1', 'Produto', o, c, '', cT, cR, e, m, cR - cT, 'ZP02', 'VACUTAINER', nov];
      const aoa = [hd, lin('900001', 'C1', 100, 130, 20, 10), lin('900001', 'C2', 50, 40, -5, -5), lin('900002', 'C1', 200, 250, 40, 5), lin('900002', 'C3', 10, 10, 0, 0), lin('900003', 'C9', 80, 60, -20, 0)];
      const X = await loadXLSX(), wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['x']]), 'Outra'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(aoa), 'Waste Report');
      const buf = X.write(wb, { type: 'array', bookType: 'xlsx' });
      await confArquivo(new File([buf], 'ctrl.xlsx'));
      const R = _confR;
      return { pers: R.pers, iguais: R.iguais, soC: R.soC.map(x => [x.ordem, x.s.muv]), soW: R.soW.map(x => [x.ordem, x.s.muv]), dif: R.dif.map(x => ({ o: x.ordem, dm: x.c.muv - x.w.muv, comps: x.comps.map(c => [c.comp, c.lado]) })),
        totC: R.totC.muv, totW: R.totW.muv, txt: document.querySelector('#confOut').textContent.replace(/\s+/g, ' '), csv: !document.querySelector('#confCsv').hidden, aoa: confAoa(R).length };
    });
    assert.deepEqual(r.pers, ['2026-11']); assert.equal(r.iguais, 1);
    assert.deepEqual(r.soC, [['900003', -20]]); assert.deepEqual(r.soW, [['900004', 5]]);
    assert.equal(r.dif.length, 1); assert.equal(r.dif[0].o, '900002'); assert.equal(r.dif[0].dm, -15, 'MUV da controladoria 45 contra 60 do Waste'); assert.deepEqual(r.dif[0].comps, [['C1', 'valor diferente']]);
    assert.match(r.txt, /Só na controladoria/); assert.match(r.txt, /Só no Waste/); assert.match(r.txt, /Ordens com valor diferente/); assert.ok(r.csv); assert.ok(r.aoa >= 5);
    assert.ok(!/NaN|undefined/.test(r.txt));
    // arquivo sem a aba / sem colunas: mensagem clara, nada de zero
    const e = await f.evaluate(async () => { const X = await loadXLSX(), wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['a', 'b']]), 'Waste Report'); await confArquivo(new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], 'x.xlsx')); return document.querySelector('#confOut').textContent });
    assert.match(e, /Colunas não encontradas/);
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok Conferir com a controladoria: iguais, diferentes (com componente), só de um lado e erro de colunas');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
