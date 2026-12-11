// Plataforma 3.2.59 · Waste: SÓ importação em BRL entra em soma (pedido do responsável, 11/12/2026). Linha gravada em USD (ou outra moeda) numa importação antiga
// não soma em nada, nem convertida pela cotação: fica fora dos totais e aparece só nos avisos (Qualidade dos dados e "reimportar em BRL"). Reimportada em BRL, a ordem volta a somar.
// Dados fictícios da demonstração; nada é gravado na pasta.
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
      const soma = () => vigRows().reduce((a, x) => a + (rvtOf(x) || 0), 0), n = () => vigRows().length;
      const base = { soma: soma(), n: n() }, per = B.rows[0].per;
      B.imports.push({ id: 'usd1', tipo: 'KKBC_ORD', status: 'importado', data: '2026-11-27T10:00:00Z', periodos: [per] });
      const L = (id, ordem, moeda, cR) => ({ id, imp: 'usd1', ordem, per, prod: 'P1', cat: 'P1', comp: 'C1', cT: 100, cR, moeda });
      B.rows.push(L('u1', '990001', 'USD', 900), L('u2', '990002', 'EUR', 500), L('u3', '990003', 'BRL', 160), L('u5', '990009', 'BRL', 700), { ...L('u6', '990009', 'USD', 50), comp: 'C2' });   /* 990009 mista: sai inteira */
      _cv = { k: null, v: null };
      const dep = { soma: soma(), n: n(), ords: [...new Set(vigRows().map(x => x.ordem))].filter(o => /^99000/.test(o)) };
      const lista = ordensReimportarBRL().ordens.filter(o => /^99000/.test(o));
      const raw = vigRowsAll0().filter(x => /^99000/.test(x.ordem)).length;
      // visão em USD: converte só o que já é BRL; o USD gravado continua fora
      localStorage.setItem('perdas.moeda', 'USD'); _cv = { k: null, v: null };
      const usd = vigRows().filter(x => /^99000/.test(x.ordem)).map(x => x.ordem);
      localStorage.setItem('perdas.moeda', 'BRL'); _cv = { k: null, v: null };
      // reimportada em BRL (a linha antiga sai de vigência): volta a somar
      B.rows.find(x => x.id === 'u1').sup = true; B.rows.push(L('u4', '990001', 'BRL', 400)); _cv = { k: null, v: null };
      const rei = { soma: soma(), ords: [...new Set(vigRows().map(x => x.ordem))].filter(o => /^99000/.test(o)) };
      return { base, dep, lista, raw, usd, rei };
    });
    assert.deepEqual(r.dep.ords, ['990003'], 'só a ordem em BRL soma; USD, EUR e a ordem mista (990009) ficam de fora');
    assert.equal(r.dep.n, r.base.n + 1, 'uma linha a mais (a BRL)');
    assert.ok(Math.abs(r.dep.soma - (r.base.soma + 60)) < 1e-6, 'a soma cresce só com a linha BRL (160 − 100)');
    assert.deepEqual(r.lista.sort(), ['990001', '990002', '990009'], 'as ordens fora de BRL aparecem em "reimportar em BRL"'); assert.equal(r.raw, 5, 'as três continuam gravadas (nada é apagado)');
    assert.deepEqual(r.usd, ['990003'], 'vendo em USD, o que já era BRL é convertido e o USD gravado continua fora');
    assert.deepEqual(r.rei.ords.sort(), ['990001', '990003'], 'reimportada em BRL, a ordem volta a somar'); assert.ok(Math.abs(r.rei.soma - (r.base.soma + 60 + 300)) < 1e-6);
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok Waste soma só linhas em BRL: USD/EUR gravados ficam fora de todas as somas (inclusive na visão em USD), aparecem em reimportar e voltam ao somar quando reimportados em BRL');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
