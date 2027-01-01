// Plataforma 3.2.55 · Waste: cor pela meta por padrão (WASTE-LEITURA, A12; "pelo sinal", negativo verde e positivo vermelho, é opção) e
// centavos por padrão nos cards e nas tabelas, cada um com seu botão e sua opção em Configuração. Dados da demonstração, em memória.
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
      localStorage.removeItem('perdas.cor'); localStorage.removeItem('perdas.cents'); localStorage.removeItem('perdas.centsTab');
      const pad = { cor: corMeta(), neg: corV(-5, 100), pos: corV(5, 1000), zero: corV(0, null), nan: corV(NaN, 1), cC: centsOn(), cT: tabCentsOn(), fC: fmtC(1234.5).replace(/\s/g,' '), fT: fmtR(1234.5).replace(/\s/g,' ') };
      localStorage.setItem('perdas.cor', 'sinal');
      const sinal = { neg: corV(-5, 100), pos: corV(5, 1000), zero: corV(0, null), nan: corV(NaN, 1) };
      localStorage.setItem('perdas.cor', 'meta');
      const meta = { neg: corV(-5, -10), pos: corV(5, 10), sem: corV(5, null) };
      localStorage.removeItem('perdas.cor');
      toggleCentsCards(); const semC = { c: centsOn(), t: tabCentsOn(), fC: fmtC(1234.5).replace(/\s/g,' '), fT: fmtR(1234.5).replace(/\s/g,' ') };
      toggleCentsCards(); toggleCents(); const semT = { c: centsOn(), t: tabCentsOn(), fC: fmtC(1234.5).replace(/\s/g,' '), fT: fmtR(1234.5).replace(/\s/g,' ') };
      toggleCents();
      return { pad, sinal, meta, semC, semT, volta: centsOn() && tabCentsOn() };
    });
    assert.deepEqual(r.pad, { cor: true, neg: 'good', pos: 'good', zero: '', nan: '', cC: true, cT: true, fC: 'R$ 1.234,50', fT: 'R$ 1.234,50' });
    assert.deepEqual(r.sinal, { neg: 'good', pos: 'bad', zero: 'good', nan: '' });
    assert.deepEqual(r.meta, { neg: 'bad', pos: 'good', sem: '' });
    assert.deepEqual(r.semC, { c: false, t: true, fC: 'R$ 1.235', fT: 'R$ 1.234,50' });
    assert.deepEqual(r.semT, { c: true, t: false, fC: 'R$ 1.234,50', fT: 'R$ 1.235' });
    assert.ok(r.volta);
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok Waste: cor pela meta por padrão, pelo sinal (negativo verde, positivo vermelho) como opção, centavos por padrão em cards e tabelas, cada um com seu botão');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
