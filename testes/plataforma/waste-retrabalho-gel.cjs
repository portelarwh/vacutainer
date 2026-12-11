// Plataforma 3.2.55 · Waste: ordem de retrabalho (ZPRW) em que o próprio produto (GEL P5A SST) entra como consumo no grupo Materials.
// A controladoria soma essa linha como componente (cT 0, cR 403.538,01, estrutura +403.538,01); só o crédito de entrega (grupo à parte,
// valores negativos) fica de fora. Antes o Waste tratava toda linha com comp = produto como entrega e a ordem fechava em −403.538 de MUV.
// Dados da ordem 110943631 (valores do KKBC_ORD), em memória.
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
    const r = await f.evaluate(() => {
      B.rows.forEach(x => x.sup = true); B.config.sign = 'sap';
      B.imports.push({ id: 'zz', tipo: 'KKBC_ORD', status: 'importado', data: '2026-11-27T10:00:00Z', periodos: ['2026-11'] });
      const L = (id, comp, cT, cR, dEstr) => ({ id, imp: 'zz', ordem: '110943631', per: '2026-11', prod: '0525AAB', cat: '0525AAB', comp, cT, cR, dEstr, dEmp: 0, moeda: 'BRL' });
      B.rows.push(L('g1', '0537AAK', 380903.95, 0, -380903.95), L('g2', '0540AAK', 102.77, 0, -102.77), L('g3', '0538AAK', 21408.71, 0, -21408.71),
        L('g4', '0539AAK', 1123.01, 0, -1123.01), L('g5', '0525AAB', 0, 403538.01, 403538.01),
        { id: 'g6', imp: 'zz', ordem: '110943631', per: '2026-11', prod: '0525AAB', cat: '0525AAB', comp: '0525AAB', cT: -403538.02, cR: -403538.02, qR: -3248000, moeda: 'BRL' });   /* crédito de entrega */
      _cv.k = null; localStorage.setItem('perdas.moeda', 'BRL');
      const o = aggOrders(vigRows().filter(x => x.ordem === '110943631'))[0];
      return { cT: +o.cTc.toFixed(2), cR: +o.cRc.toFixed(2), muv: +o.muv.toFixed(2), estr: +o.estr.toFixed(2), rvt: +o.rvt.toFixed(2), entrega: B.rows.filter(x => x.ordem === '110943631' && isDelivery(x)).map(x => x.id), qEnt: o.qEnt };
    });
    assert.equal(r.cT, 403538.44); assert.equal(r.cR, 403538.01);
    assert.equal(r.estr, -0.43); assert.equal(r.muv, -0.43); assert.equal(r.rvt, -0.43);
    assert.deepEqual(r.entrega, ['g6'], 'só o crédito de entrega fica fora');
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok retrabalho ZPRW: o gel consumido entra como componente (MUV −0,43 como na controladoria); só o crédito de entrega sai');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
