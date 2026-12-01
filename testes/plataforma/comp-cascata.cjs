// Plataforma 3.1.4 · COMP-CASCATA (relato do responsável, 01/12/2026; regra autorizada por ele: compensação em cascata): lançando o turno, a hora
// 14:00–15:00 dava "A compensação deixaria a última hora com meta -1.000 (capacidade 1.500)". As horas cheias (teto no milhar) somam mais que a meta
// diária oficial; o excesso era tirado só da última hora com capacidade, e uma hora com 1–2 min líquidos (abono "Produção encerrada antes" às 14:01)
// não comporta. Prova: o que a última hora não absorve passa para a hora anterior, e assim por diante; cada hora perde no máximo o próprio
// arredondamento (do teto ao piso do milhar), nenhuma fica negativa, a soma é a meta diária oficial; dia que já compensava numa hora fica idêntico.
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
    /* liq: minutos líquidos que sobram na penúltima hora; o abono vai dali até o fim do turno (a última hora fica toda abonada) */
    const caso = liq => f.evaluate(liq => {
      const d = JSON.parse(JSON.stringify(db())), day = d.productionDays.filter(x => !x.deleted && x.shifts.some(s => s.intervals.length)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
      const ps = day.shifts.filter(s => s.intervals.length).pop(), ivs = ps.intervals, last = ivs[ivs.length - 1], pen = ivs[ivs.length - 2], code = d.downtimeCodes.find(c => c.deductsPlanned);
      if (liq != null) day.events.push({ id: 'ab-c', abono: true, codeId: code.id, start: pen.start + liq, end: last.end, minutes: null, productionShiftId: ps.id, note: 'Produção encerrada antes (fictício)' });
      day._rev = 5000 + (liq || 0);
      const r = Engine.computeDay(d, day), W = r.flat.filter(x => x.rt && x.min > 0), ru = 1000;
      return { msgs: r.msgs.filter(m => /compensa/i.test(m.msg)).map(m => m.msg), aplicada: !!(r.comp && r.comp.applied), adjust: r.comp && r.comp.adjust,
        soma: W.reduce((s, x) => s + x.metaOp, 0), oficial: r.officialDaily, ajustadas: W.filter(x => x.compensated).map(x => x.iv.id),
        negativa: W.some(x => x.metaOp < 0), abaixoDoPiso: W.filter(x => x.metaOp < Math.floor(x.metaAdjDec / ru + 1e-7) * ru - 0.5).map(x => x.iv.id),
        metas: W.map(x => x.metaOp), razao: r.comp && r.comp.reason };
    }, liq);
    // 1) a hora com capacidade tem só 1 ou 2 min líquidos: sem erro, cascata
    for (const liq of [1, 2]) {
      const r = await caso(liq);
      assert.deepEqual(r.msgs.filter(m => /deixaria/.test(m)), [], `${liq} min: sem "a compensação deixaria a última hora com meta negativa": ` + JSON.stringify(r.msgs));
      assert.ok(r.aplicada, `${liq} min: compensação aplicada`);
      assert.equal(r.soma, r.oficial, `${liq} min: a soma das metas é a meta diária oficial`);
      assert.ok(!r.negativa, `${liq} min: nenhuma hora com meta negativa: ` + JSON.stringify(r.metas));
      assert.deepEqual(r.abaixoDoPiso, [], `${liq} min: cada hora perde no máximo o próprio arredondamento (não fica abaixo do piso do milhar)`);
      assert.ok(r.ajustadas.length >= 2, `${liq} min: o ajuste passa para a hora anterior (cascata): ` + JSON.stringify(r.ajustadas));
      assert.match(r.razao, /últimas horas/, `${liq} min: a nota explica a cascata`);
      console.log(`ok ${liq} min líquidos na última hora com capacidade: cascata em ${r.ajustadas.length} hora(s), soma = meta oficial (${r.oficial}), nenhuma negativa`);
    }
    // 2) dia que já compensava numa hora só fica igual (sem abono e com 13 min líquidos, o caso da 1.8.127)
    for (const liq of [null, 13]) {
      const r = await caso(liq);
      assert.ok(r.aplicada && r.ajustadas.length <= 1 && r.soma === r.oficial && r.msgs.every(m => !/deixaria/.test(m)), `${liq == null ? 'sem abono' : liq + ' min'}: compensa numa hora só, como antes: ` + JSON.stringify(r));
      assert.doesNotMatch(r.razao, /últimas horas/);
      console.log(`ok ${liq == null ? 'sem abono' : liq + ' min líquidos'}: compensação numa hora só, como antes`);
    }
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
