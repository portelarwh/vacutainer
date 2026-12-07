// Plataforma 3.2.32 · decisões do responsável (07/12/2026), auditoria dos motores:
//  - G-02: LP sem preço vigente e sem valor do SAP tem valor AUSENTE (null), não zero; soma ignora o ausente; sem nenhum valor, o total é ausente ("–");
//  - G-04: perdas de 99% ou mais não geram gel (antes o piso de 0,01 multiplicava até 100x) e avisam;
//  - O-05: Administração, OEE do período sem capacidade publicada fica ausente (antes: média ponderada pela produção boa).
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/gel');
    const g = await (await page.locator('iframe[title="Módulo Gestão de Gel"]').elementHandle({ timeout: 60000 })).contentFrame();
    await g.waitForFunction(() => typeof lpValue === 'function' && typeof gelKg === 'function' && typeof S !== 'undefined' && S && S.prodlog, null, { timeout: 30000 });
    const r = await g.evaluate(() => {
      const out = {}, pa = window.priceAt, pp = vacGel.procAt;
      try {
        window.priceAt = () => null;                                   // sem preço vigente
        out.semTudo = lpValue({ qtyKg: 100 });                         // sem valor SAP
        out.comSap = lpValue({ qtyKg: 100, value: 250 });
        out.sapZero = lpValue({ qtyKg: 100, value: 0 });               // zero informado é zero (não é ausência)
        out.statNenhum = stockStats([{ qtyKg: 10 }, { qtyKg: 20 }], '2026-11-27').value;
        out.statMisto = stockStats([{ qtyKg: 10 }, { qtyKg: 20, value: 300 }], '2026-11-27').value;
        out.somaValor = somaValor([{ qtyKg: 5 }], lpValue);
        const cab = 'LP;Batch;Material;LP Quantity;Unit of Measure;Batch Expiry Date';
        const base = '10001;LOTE-A;GEL-A;50;KG;12/31/2027';
        const valor = ';LP Inventory Value';
        out.importado = [cab + '\n' + base, cab + valor + '\n' + base + ';', cab + valor + '\n' + base + ';0', cab + valor + '\n' + base + ';150'].map(texto => {
          const rows = parseText(texto);
          return [rows[0].value, stockStats(rows, '2026-11-27').value];
        });
        const lp = { ...D.act[0], lp: 'LP-SEM-VALOR', batch: 'LOTE-SEM-VALOR', material: 'GEL-A', value: null, _slack: -1, _remain: 30, qtyKg: 50 };
        const ativos = D.act, materiais = D.matList;
        try {
          D.act = [lp]; D.matList = [{ material: lp.material, rate: 1, elig: [lp] }];
          S.lps.set(lp.lp, lp); ui.lotView = 'lote';
          const parse = h => new DOMParser().parseFromString(h, 'text/html');
          const risco = [...parse(renderVal()).querySelectorAll('.stat')].find(c => c.querySelector('.l')?.textContent.includes('Valor SAP em risco'));
          const lote = [...parse(renderLotes()).querySelectorAll('tr')].find(row => row.textContent.includes(lp.batch));
          openDetail(lp.lp);
          const detalhe = [...document.querySelectorAll('dt')].find(d => d.textContent.trim() === 'Valor SAP');
          out.telasLP = [risco.querySelector('.v').textContent, lote.children[9].textContent, detalhe.nextElementSibling.textContent];
        } finally { closeModal(); S.lps.delete(lp.lp); D.act = ativos; D.matList = materiais; }
        window.priceAt = () => 2;                                      // com preço: kg × preço
        out.comPreco = lpValue({ qtyKg: 100, value: 1 });
        window.priceAt = pa;
        // G-04: perdas
        vacGel.procAt = () => ({ pT: 60, pB: 30, pP: 10 });         // 100%
        out.gel100 = gelKg(1000, '2026-11-20', '');
        vacGel.procAt = () => ({ pT: 99, pB: 0, pP: 0 });
        out.gel99 = gelKg(1000, '2026-11-20', '');
        vacGel.procAt = () => ({ pT: 2, pB: 2, pP: 1 });
        out.gel5 = gelKg(1000, '2026-11-20', '');
        const k = Object.keys(S.prodlog)[0];
        vacGel.procAt = () => ({ pT: 60, pB: 30, pP: 10 });
        const c = prodCalc(k, S.prodlog[k]); out.calc = { teo: c.teo, aviso: c.semPerdas };
        ui.rgDate = k; ui.rgDraft = null; ui.rgDays = 'all'; memoClear();
        const doc = new DOMParser().parseFromString(renderProd(), 'text/html');
        out.telaProd = {
          aviso: doc.querySelector('#rgResult [data-gel-perdas]')?.textContent,
          previsto: doc.querySelector('input[data-rg="sT"]')?.placeholder,
          periodo: [...doc.querySelectorAll('.stat')].find(c => c.querySelector('.l')?.textContent === 'Gel teórico')?.querySelector('.v').textContent
        };
      } finally { window.priceAt = pa; vacGel.procAt = pp; }
      return out;
    });
    assert.equal(r.semTudo, null, 'G-02: sem preço e sem valor SAP = ausente (não 0): ' + JSON.stringify(r));
    assert.equal(r.comSap, 250, 'valor SAP usado quando não há preço');
    assert.equal(r.sapZero, 0, 'zero informado continua zero');
    assert.equal(r.statNenhum, null, 'total do estoque sem nenhum valor = ausente');
    assert.equal(r.statMisto, 300, 'total ignora o LP sem valor e soma os demais');
    assert.equal(r.somaValor, null, 'somaValor sem nenhum valor = ausente');
    assert.equal(r.comPreco, 200, 'com preço vigente: kg × preço');
    assert.deepEqual(r.importado, [[null, null], [null, null], [0, 0], [150, 150]], 'a importação distingue coluna ausente e célula vazia de zero explícito');
    assert.deepEqual(r.telasLP, ['—', '—', '—'], 'risco, lote e detalhe preservam ausência');
    console.log('ok G-02: LP sem preço e sem valor SAP é ausente (não zero); total ignora o ausente; sem nenhum valor o total é ausente');
    assert.equal(r.gel100, null, 'G-04: perdas 100% não geram gel: ' + r.gel100);
    assert.equal(r.gel99, null, 'perdas 99% não geram gel');
    assert.ok(r.gel5 != null && r.gel5 > 0, 'perdas de 5% continuam calculando: ' + r.gel5);
    assert.ok(r.calc.teo == null && /99% ou mais/.test(r.calc.aviso || ''), 'prodCalc: sem teórico e com aviso: ' + JSON.stringify(r.calc));
    assert.match(r.telaProd.aviso, /99% ou mais/, 'registro abre com o aviso');
    assert.equal(r.telaProd.previsto, '', 'campo de scrap segue editável sem preencher teórico');
    assert.equal(r.telaProd.periodo, '—', 'teórico do período ausente não vira zero');
    console.log('ok G-04: perdas de 99% ou mais não geram gel teórico e avisam; perdas normais seguem calculando');
    // O-05: Administração
    await page.evaluate(() => { location.hash = '#/portal'; });
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof oeePer === 'function' && typeof Per !== 'undefined', null, { timeout: 60000 });
    const o = await f.evaluate(() => {
      const ex = { porDia: [{ dia: '2026-11-10', boa: 1000, oee: 0.8, oeeMeta: 0.85 }, { dia: '2026-11-11', boa: 2000, oee: 0.6, oeeMeta: 0.85 }] };   // sem cap
      const ex2 = { porDia: [{ dia: '2026-11-10', boa: 1000, cap: 2000, metaDec: 1700 }] };
      const a = oeePer(ex, '2026-11-01', '2026-11-30'), b = oeePer(ex2, '2026-11-01', '2026-11-30');
      return { semCap: [a.oee, a.meta, a.boa], comCap: [b.oee, b.meta] };
    });
    assert.deepEqual(o.semCap, [null, null, 3000], 'O-05: sem capacidade não há OEE do período (nada de média ponderada): ' + JSON.stringify(o));
    assert.deepEqual(o.comCap, [0.5, 0.85], 'com capacidade: boa ÷ cap e meta ÷ cap (inalterado)');
    console.log('ok O-05: sem capacidade publicada o OEE do período fica ausente; com capacidade não muda');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
