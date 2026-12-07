// Plataforma 3.2.32 · GEL-LOTES (auditoria dos motores, 07/12/2026): ordem com mais de um lote no PCP soma os lotes no resumo da ordem
// (antes o último lote sobrescrevia os outros) e o g/tubo da ordem usa os tubos de todos os lotes (antes, só os de um lote). Dados fictícios, em memória.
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
    await page.evaluate(() => { location.hash = '#/gel'; });
    const g = await (await page.locator('iframe[title="Módulo Gestão de Gel"]').elementHandle()).contentFrame();
    await g.waitForFunction(() => typeof gelOrdersCalc === 'function' && typeof S !== 'undefined' && S && S.config, null, { timeout: 20000 });
    const r = await g.evaluate(() => {
      const cat = (S.catalogs || [])[0], WO = '700000001';
      S.config.pcp = { lots: [{ id: 'T1', lot: 'LOTE-A', ord: WO, cat: cat && cat.id, size: 1000 }, { id: 'T2', lot: 'LOTE-B', ord: WO, cat: cat && cat.id, size: 1000 }, { id: 'T3', lot: 'LOTE-C', ord: '700000002', cat: cat && cat.id, size: 500 }], extras: {}, downs: {}, baselines: [], plans: [] };
      S.prodlog['2026-11-10'] = { orders: [{ cat: cat.id, t: 300 }], sB: 6 };
      pcpAttr = () => ({ T1: { days: { '2026-11-10': 100 }, prod: 100, first: '2026-11-10', end: '2026-11-11' }, T2: { days: { '2026-11-10': 200 }, prod: 200, first: '2026-11-12', end: '2026-11-13' }, T3: { days: {}, prod: 50, first: '2026-11-14', end: '2026-11-14' } });
      S.events.push({ type: 'sapx', kind: 'issue', wo: WO, kg: 1, lp: 'LPTESTE1', at: '2026-11-10T10:00:00' },
        { type: 'sapx', kind: 'issue', wo: '000' + WO, kg: 2, lp: 'LPTESTE2', at: '2026-11-12T10:00:00' });
      memoClear();
      const o = gelOrdersCalc().find(x => x.ordem === WO), o2 = gelOrdersCalc().find(x => x.ordem === '700000002');
      S.config.pcp.lots[1].ord = '000' + WO;
      memoClear();
      const exportadas = gelExports().ordens.filter(o => vacChaveOrdem(o.ordem) === WO);
      S.config.woMap = { [WO]: 'LOTE-A', ['000' + WO]: 'LOTE-B' };
      S.config.pcp.lots[0].ord = S.config.pcp.lots[1].ord = '';
      memoClear();
      const map = gelExports().ordens.filter(o => vacChaveOrdem(o.ordem) === WO);
      return { tubos: o.tubos, tamanho: o.tamanho, lotes: o.lotes, lote: o.lote, inicio: o.inicio, fim: o.fim, scrap: o.scrapKg, g: o.gPorTubo, exportadas, map, unico: { tubos: o2.tubos, lotes: o2.lotes || null } };
    });
    assert.equal(r.tubos, 300, 'tubos = soma dos lotes ' + JSON.stringify(r));
    assert.equal(r.tamanho, 2000, 'tamanho = soma dos lotes');
    assert.deepEqual(r.lotes, ['LOTE-A', 'LOTE-B'], 'lista de lotes');
    assert.equal(r.lote, 'LOTE-A', 'o campo lote continua o primeiro (não muda a ligação com outras páginas)');
    assert.equal(r.inicio, '2026-11-10'); assert.equal(r.fim, '2026-11-13');
    assert.equal(r.g, 10, 'g/tubo = 3 kg × 1000 ÷ 300 tubos (antes: ÷ 100 = 30) ' + r.g);
    assert.equal(r.scrap, 6, 'scrap = soma dos lotes');
    assert.equal(r.exportadas.length, 1, 'o export agrupa ordens equivalentes com e sem zeros');
    const ex = r.exportadas[0];
    assert.deepEqual([ex.ordem, ex.tubos, ex.tamanho, ex.consumoKg, ex.scrapKg, ex.gPorTubo], ['700000001', 300, 2000, 3, 6, 10]);
    assert.deepEqual(ex.lps, ['LPTESTE1', 'LPTESTE2'], 'as baixas do SAP das duas grafias chegam à mesma ordem');
    assert.deepEqual(r.map.map(x => [x.ordem, x.tubos, x.consumoKg, x.gPorTubo]), [['700000001', 300, 3, 10]], 'o de-para também associa os lotes quando as ordens equivalentes só estão no mapa');
    assert.deepEqual(r.unico, { tubos: 50, lotes: null }, 'ordem com um lote só: sem mudança');
    console.log('ok ordem com dois lotes: tubos 300 (soma), lotes A + B, início/fim abrangem os dois, g/tubo 10 (3 kg ÷ 300 tubos); ordem de um lote não muda');
    assert.ok(!erros.length, erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
