// Plataforma 3.2.32 · EXCEL-SCRAP (auditoria dos motores, 07/12/2026): a aba Scrap do Excel mostra o mesmo scrap da aba Turnos (máquina + peças do Gel)
// e deixa vazio o scrap não informado (antes: só o da máquina, e 0 nos percentuais). Dados fictícios (demonstração), em memória.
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
    await page.evaluate(() => { location.hash = '#/oee'; });
    const f = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof Exporter !== 'undefined' && typeof db === 'function' && db().productionDays && db().productionDays.length, null, { timeout: 20000 });
    const r = await f.evaluate(() => {
      const D = db(), dias = D.productionDays.filter(d => !d.deleted && !d.demo && d.scrapMode !== 'day' && (d.shifts || []).some(s => !s.off && s.intervals && s.intervals.length)).slice(0, 12);
      const cmp = days => { const T = Exporter.tables(days); const turn = new Map(T['Turnos'].slice(1).map(x => [x[0] + '|' + x[1], x[10]])); let n = 0, dif = [];
        for (const x of T['Scrap'].slice(1)) { if (x[1] !== 'por turno') continue; n++; const t = turn.get(x[0] + '|' + x[2]); if (x[3] !== null && x[3] !== '' && x[3] !== t) dif.push([x[0], x[2], x[3], t]); } return { n, dif }; };
      const out = { geral: cmp(dias) };
      // scrap da máquina não informado e sem peças do Gel: vazio na aba Scrap
      const d0 = structuredClone(dias[0]);
      d0.shifts = [d0.shifts.find(s => !s.deleted && !s.off && !s.summary)];
      const [ps] = d0.shifts; ps.scrap = null; delete ps.gelScrap; d0._rev = 'scrap-ausente';
      const sr = Engine.computeDay(D, d0).shifts.find(s => s.ps === ps), T = Exporter.tables([d0]);
      const linha = T['Scrap'].slice(1).find(x => x[2] === ps.snap.name);
      out.nulo = { codigo: ps.snap.code, known: sr.agg.scrapKnown, scrap: linha.slice(3), turnos: [T.Turnos[1][10], T.Turnos[1][11], T.Turnos[1][18]], resumo: T.Resumo[1].slice(15, 18) };
      ps.scrap = 0; d0._rev = 'scrap-zero';
      const TZ = Exporter.tables([d0]);
      out.zero = [TZ.Scrap[1][3], TZ.Turnos[1][10], TZ.Resumo[1][16]];
      ps.scrap = 12345; d0._rev = 'y' + Math.random();
      const T2 = Exporter.tables([d0]), l2 = T2['Scrap'].slice(1).find(x => x[2] === ps.snap.name), t2 = T2['Turnos'].slice(1).find(x => x[1] === ps.snap.name);
      out.informado = { scrap: l2[3], turnos: t2[10], ehMaquinaMaisGel: l2[3] >= 12345 };
      return out;
    });
    assert.ok(r.geral.n > 0 && !r.geral.dif.length, 'Scrap = Turnos em todos os turnos: ' + JSON.stringify(r.geral));
    assert.equal(r.nulo.known, false);
    assert.deepEqual(r.nulo.scrap.filter((_, index) => index !== 1), [null, null, null, null, r.nulo.codigo]); assert.ok(r.nulo.codigo, 'a última coluna é o código do turno (entrega 24)');
    assert.deepEqual(r.nulo.turnos, [null, null, null]);
    assert.deepEqual(r.nulo.resumo, [null, null, null]);
    assert.deepEqual(r.zero, [0, 0, 0]);
    assert.ok(r.informado.scrap === r.informado.turnos && r.informado.ehMaquinaMaisGel, 'informado: ' + JSON.stringify(r.informado));
    console.log(`ok aba Scrap = aba Turnos em ${r.geral.n} turnos; scrap não informado fica vazio nas três abas e zero explícito permanece zero`);
    assert.ok(!erros.length, erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
