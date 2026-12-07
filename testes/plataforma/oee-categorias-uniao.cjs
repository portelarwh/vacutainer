// Plataforma 3.2.32 · UNIAO-CATEGORIAS (auditoria dos motores O-03, autorizado pelo responsável em 07/12/2026): o mesmo minuto não conta em duas categorias.
// Descontada, Disponibilidade (A) e Performance (P) dividem uma união com prioridade descontada > A > P; a informativa não tira tempo das outras. Dados fictícios (demonstração).
const assert = require('node:assert/strict');
const { abrir } = (() => { const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
  return { async abrir(fn) { const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const b = await chromium.launch(require('./chromium.cjs')()), p = await b.newPage({ viewport: { width: 1440, height: 900 } }), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.clock.setFixedTime(new Date('2026-11-09T15:00:00Z')); await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const q = p.locator('iframe[title="Módulo Produção"]'); await q.contentFrame().locator('body').waitFor({ state: 'attached', timeout: 30000 }); const f = await (await q.elementHandle()).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && typeof Engine !== 'undefined' && db().productionDays.length, null, { timeout: 30000 });
    try { return await fn(f, erros); } finally { await b.close(); srv.close(); } } }; })();
abrir(async (f, erros) => {
  const r = await f.evaluate(() => { const d = db(), base = d.productionDays.find(x => !x.deleted), clone = o => JSON.parse(JSON.stringify(o));
    const imp = k => ({ deducts: k === 'd', a: k === 'a', p: k === 'p', q: false, pareto: true, report: true });
    const ev = (k, s, e) => ({ id: 'x' + k + s + '_' + e, codeId: 'dc_fme', start: s, end: e, minutes: null, equipmentId: 'mac_eq03', note: 'x', impact: imp(k) });
    const medir = evs => { const x = clone(base); evs.forEach(e => x.events.push(e)); const res = Engine.computeDayRaw(d, x), g = res.agg; return { d: g.deductMin, a: g.aMin, p: g.pMin, info: g.infoMin, msgs: res.msgs.map(m => m.msg) }; };
    return { base: medir([]),
      deductA: medir([ev('d', 480, 540), ev('a', 510, 570)]), deductAInv: medir([ev('a', 510, 570), ev('d', 480, 540)]),
      aP: medir([ev('p', 600, 660), ev('a', 630, 690)]), aPInv: medir([ev('a', 630, 690), ev('p', 600, 660)]),
      info: medir([ev('i', 700, 760), ev('a', 720, 780)]), separadas: medir([ev('d', 480, 510), ev('a', 600, 630), ev('p', 700, 730)]) }; });
  // base: 07:00–07:30 = 30 min de A
  assert.equal(r.base.a, 30); assert.equal(r.base.d, 0);
  assert.equal(r.deductA.d, 60, 'descontada 08:00–09:00 inteira: ' + JSON.stringify(r.deductA));
  assert.equal(r.deductA.a, 30 + 30, 'A 08:30–09:30: só 09:00–09:30 (30) conta; o trecho descontado não conta de novo (antes 90)');
  assert.deepEqual([r.deductAInv.d, r.deductAInv.a], [r.deductA.d, r.deductA.a], 'a ordem de lançamento não muda o resultado');
  assert.equal(r.aP.a, 30 + 60, 'A 10:30–11:30 vence P: 60 min de A'); assert.equal(r.aP.p, 30, 'P 10:00–11:00: só 10:00–10:30 (30) conta (antes 60)');
  assert.deepEqual([r.aPInv.a, r.aPInv.p], [r.aP.a, r.aP.p], 'ordem de lançamento: A antes de P ou P antes de A dá o mesmo');
  assert.equal(r.info.a, 30 + 60, 'a informativa não tira minutos da A'); assert.equal(r.info.info, 60, 'informativa: 60 min próprios');
  assert.deepEqual([r.separadas.d, r.separadas.a, r.separadas.p], [30, 30 + 30, 30], 'sem coincidência: cada categoria soma o seu (nada muda)');
  assert.ok(r.deductA.msgs.some(m => /coincide com outra já contada/.test(m)), 'avisa a parte que não soma de novo');
  assert.ok(!r.separadas.msgs.some(m => /coincide com outra/.test(m)), 'sem aviso quando não há coincidência');
  assert.deepEqual(erros, []); console.log('ok categorias não contam o mesmo minuto: descontada > A > P (independe da ordem), informativa à parte, sem coincidência não muda');
}).catch(e => { console.error(e); process.exit(1); });
