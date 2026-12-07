// Plataforma 3.2.32 · RVT-RELATORIO (auditoria dos motores, 07/12/2026): o "Desv. real × teórico" do relatório mensal
// (resumoPeriodo e a tabela por tipo de ordem) é o mesmo número do painel: Σ (custo real − custo teórico) sem a linha de entrega.
// Antes somava o desvio com a linha de entrega e o desvio do SAP (painel 30, relatório 35). Dados fictícios, em memória.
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
      B.imports.push({ id: 'qq', tipo: 'KKBC_ORD', status: 'importado', data: '2026-11-27T10:00:00Z', periodos: ['2026-11'] });
      B.rows.push({ id: 'q1', imp: 'qq', ordem: '700000001', per: '2026-11', prod: 'PROD1', cat: 'PROD1', comp: 'C1', cT: 100, cR: 130, dSap: 25, dEstr: 0, dEmp: 0, moeda: 'BRL', qT: 10, qR: 10 },
        { id: 'q2', imp: 'qq', ordem: '700000001', per: '2026-11', prod: 'PROD1', cat: 'PROD1', comp: 'PROD1', dSap: 10, moeda: 'BRL' });   /* linha de entrega com desvio do SAP */
      _cv.k = null; localStorage.setItem('perdas.moeda', 'BRL');
      const R = resumoPeriodo('2026-11', '2026-11'), o = R.ords[0], T = porTipoOrdem('2026-11', '2026-11');
      return { painel: +o.rvt.toFixed(2), relatorio: +R.liq.toFixed(2), porTipo: +T.tot.liq.toFixed(2), custo: +(T.tot.cR - T.tot.cT).toFixed(2) };
    });
    assert.deepEqual(r, { painel: 30, relatorio: 30, porTipo: 30, custo: 30 }, JSON.stringify(r));
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok relatório mensal = painel = custo real − custo teórico (30), sem a linha de entrega nem o desvio do SAP da entrega');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
