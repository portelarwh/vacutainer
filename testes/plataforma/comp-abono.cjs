// Plataforma 1.8.127 · COMP-ABONO (relato do responsável, 30/11/2026): fechar o turno com a última hora toda abonada ("Produção encerrada antes"
// até o fim do turno) dava "A compensação deixaria a última hora com meta -3.000 (capacidade 0)". Prova: a compensação vai para a última hora com
// capacidade, a soma das metas é a meta diária oficial e a hora abonada fica com meta 0; dia sem abono compensa na última hora como antes.
// Demonstração, dados fictícios, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const d = JSON.parse(JSON.stringify(db())), day = d.productionDays.filter(x => !x.deleted && x.shifts.some(s => s.intervals.length)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
      const ps = day.shifts.filter(s => s.intervals.length).pop(), ivs = ps.intervals, last = ivs[ivs.length - 1], pen = ivs[ivs.length - 2], code = d.downtimeCodes.find(c => c.deductsPlanned);
      const r0 = Engine.computeDay(d, day), metaIv = r0.flat.filter(x => x.rt && x.min > 0).pop();
      day.events.push({ id: 'ab-t', abono: true, codeId: code.id, start: pen.start + 13, end: last.end, minutes: null, productionShiftId: ps.id, note: 'Produção encerrada antes (fictício)' }); day._rev = (day._rev || 0) + 99;
      const r1 = Engine.computeDay(d, day), oficial = r1.comp ? r1.flat.filter(x => x.rt && x.min > 0).reduce((s, x) => s + x.metaAdjDec, 0) : null;
      return { semAbono: { aplicada: r0.comp.applied, naUltima: r0.comp.ivId === metaIv.iv.id }, msgs: r1.msgs.filter(m => /compensa/i.test(m.msg)).map(m => m.msg), aplicada: r1.comp.applied, alvo: r1.comp.ivId === pen.id, ultima: r1.flat.find(x => x.iv.id === last.id).metaOp,
        soma: r1.flat.reduce((s, x) => s + (x.metaOp || 0), 0), oficial: Math.ceil(oficial / 1000) * 1000 };
    });
    assert.deepEqual(r.semAbono, { aplicada: true, naUltima: true }, 'sem abono: compensa na última hora com meta, como antes');
    assert.deepEqual(r.msgs, [], 'sem erro de compensação com a última hora abonada');
    assert.ok(r.aplicada && r.alvo && r.ultima === 0, 'compensação na última hora com capacidade; a hora abonada fica com meta 0: ' + JSON.stringify(r));
    assert.equal(r.soma, r.oficial, 'a soma das metas é a meta diária oficial');
    console.log('ok última hora toda abonada: compensação na última hora com capacidade, soma = meta diária oficial, sem erro ao fechar');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
