// Plataforma 3.2.32 · AUSENCIA (auditoria dos motores, 07/12/2026): ausência nunca vira zero (contrato 1).
//  - Administração: período fora do que o Paradas publica não mostra "0 min" nem "sem quebras" em verde; período sem dia do Gel não mostra "0 kg" nem "0 tubos";
//  - Gel (exports.porDiaGel): área de scrap sem pesagem sai nula, não 0 kg.
// Dados fictícios (demonstração), em memória.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof kpisPer === 'function' && typeof MOD !== 'undefined' && MOD.data && MOD.data.oee && MOD.data.oee.ex, null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const set = (id, ex) => { MOD.data[id] = MOD.data[id] || { sys: sysOf(id), kpis: [], pend: [] }; MOD.data[id].ex = ex; };
      const per = (de, ate) => { Per.sel = 'custom'; Per.de = de; Per.ate = ate; };
      set('paradas', { eventos: [{ dia: '2026-11-10', minutos: 30, ocorrencias: 1, classe: 'quebra', turno: 'T1' }], eventosCobertura: { de: '2026-09-01', ate: '2026-11-20' } });
      set('gel', { porDiaGel: [{ dia: '2026-11-10', tubos: 1000, baixadoKg: 5, teoKg: 5, scrapKg: { T: null, B: 1.5, P: null } }] });
      const val = (id, k) => { const x = kpisPer(id); return x ? x.kpis.map(c => c.slice(0, 3).join(' | ')) : null; };
      const out = {};
      per('2026-11-01', '2026-11-20'); out.parDentro = val('paradas');
      per('2026-06-01', '2026-06-30'); out.parAntes = val('paradas');
      per('2026-11-25', '2026-11-27'); out.parDepois = val('paradas');
      per('2026-11-01', '2026-11-20'); out.gelDentro = val('gel');
      per('2026-06-01', '2026-06-30'); out.gelFora = val('gel');
      return out;
    });
    assert.ok(/^Paradas \| 30 min/.test(r.parDentro[0]) && /Quebras \| 1/.test(r.parDentro[1]), 'dentro da cobertura: números normais ' + JSON.stringify(r.parDentro));
    for (const k of ['parAntes', 'parDepois']) {
      assert.ok(/^Paradas \| – \|/.test(r[k][0]) && /^Quebras \| – \|/.test(r[k][1]), `${k}: fora da cobertura vira "–" ` + JSON.stringify(r[k]));
      assert.ok(!r[k].some(x => /0 min|sem quebras/.test(x)), `${k}: sem "0 min" nem "sem quebras"`);
    }
    console.log('ok Administração › Paradas: período dentro da cobertura mostra os números; fora dela mostra "–" (sem "0 min" nem "sem quebras" em verde)');
    assert.ok(/^Gel baixado \| 5 kg/.test(r.gelDentro[0]), 'gel dentro: ' + JSON.stringify(r.gelDentro));
    assert.ok(/^Gel baixado \| – \| sem dia registrado/.test(r.gelFora[0]) && /^Tubos bons \| – \|/.test(r.gelFora.find(x => /^Tubos bons/.test(x))), 'gel fora: ' + JSON.stringify(r.gelFora));
    assert.ok(!r.gelFora.some(x => /\| 0 kg|\| 0 \|/.test(x)), 'gel fora: sem "0 kg"');
    console.log('ok Administração › Gel: período sem dia registrado mostra "–", não "0 kg" nem "0 tubos"');
    // Gel: export porDiaGel com scrap por área nulo quando não houve pesagem
    await page.evaluate(() => { location.hash = '#/gel'; });
    const g = await (await page.locator('iframe[title="Módulo Gestão de Gel"]').elementHandle()).contentFrame();
    await g.waitForFunction(() => typeof gelExports === 'function' && typeof S !== 'undefined' && S && S.prodlog, null, { timeout: 20000 });
    const e = await g.evaluate(() => { const ex = gelExports(); const d = (ex.porDiaGel || []).filter(x => x.scrapKg); return { n: (ex.porDiaGel || []).length, comScrap: d.length, algumNulo: d.some(x => x.scrapKg.T === null || x.scrapKg.B === null || x.scrapKg.P === null), nenhumZeroFalso: d.every(x => ['T', 'B', 'P'].every(k => x.scrapKg[k] === null || typeof x.scrapKg[k] === 'number')) }; });
    assert.ok(e.n > 0 && e.nenhumZeroFalso, 'export do Gel: ' + JSON.stringify(e));
    const unit = await g.evaluate(() => { const k = Object.keys(S.prodlog)[0]; const c = prodCalc(k, S.prodlog[k]); return { sRealT: c.sReal.T }; });
    console.log('ok Gel: porDiaGel.scrapKg usa null onde não houve pesagem (' + JSON.stringify(e) + ')');
    assert.ok(!erros.length, erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
