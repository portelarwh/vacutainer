// Plataforma 1.8.123 · PLANO-TURNO (jornada 5x2 a partir de 14/12/2026, autorizado pelo responsável em 30/11/2026). Demonstração, dados fictícios.
// Prova: com a vigência nova do turno sem sábado desde 14/12, o plano de dezembro (dias de trabalho segunda a sábado) tira os sábados 19 e 26
// dos dias disponíveis e não lhes dá volume; os sábados 5 e 12 continuam; dia extra marcado no sábado volta a contar; sem turnos, nada muda.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'UTC' }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee');
    const q = p.locator('iframe[title="Módulo Produção"]'); await q.contentFrame().locator('body').waitFor({ state: 'attached', timeout: 60000 });
    const f = await (await q.elementHandle()).contentFrame(); await f.waitForFunction(() => window.vacPagina?.pronto() && typeof Engine !== 'undefined', null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const d = JSON.parse(JSON.stringify(db())), lineId = (d.shifts.find(s => s.lineId) || {}).lineId || null;
      const plan = { id: 'pl_t', lineId, month: '2026-12', workdays: [1, 2, 3, 4, 5, 6], exc: [], extra: [], versions: [{ n: 1, items: [{ catalogId: d.catalogs[0].id, qty: 2000000 }] }] };
      const sab = cal => ['2026-12-05', '2026-12-12', '2026-12-19', '2026-12-26'].map(dt => { const x = cal.days.find(y => y.date === dt); return [x.avail, !!x.semTurno]; });
      const antes = Engine.planCalendar(plan, d), temSab = d.shifts.some(s => s.versions.some(v => v.weekdays.includes(6)));
      // jornada 5x2: as vigências com sábado terminam em 13/12; a nova, desde 14/12, sem sábado
      for (const s of d.shifts) { const nv = []; for (const v of s.versions) { if ((v.validTo || '9999') < '2026-12-14' || v.validFrom > '2026-12-13') continue; const w = JSON.parse(JSON.stringify(v)); v.validTo = '2026-12-13'; w.id = v.id + '_5x2'; w.validFrom = '2026-12-14'; w.weekdays = w.weekdays.filter(x => x !== 6); if (w.weekdays.length) nv.push(w); } s.versions.push(...nv); }
      const depois = Engine.planCalendar(plan, d), R = Engine.monthPlanResult(d, plan, '2026-11-27');
      const need = dt => R.needDia ? R.needDia[dt] || 0 : null;
      plan.extra = [{ date: '2026-12-19', reason: 'sábado extra (fictício)' }]; const extra = Engine.planCalendar(plan, d).days.find(x => x.date === '2026-12-19').avail;
      plan.extra = []; const semCad = Engine.planCalendar(plan, Object.assign({}, d, { shifts: [] })).nAvail;
      return { temSab, antes: sab(antes), nAntes: antes.nAvail, depois: sab(depois), nDepois: depois.nAvail, need19: need('2026-12-19'), need12: need('2026-12-12'), extra, semCad };
    });
    assert.ok(r.temSab, 'a demonstração tem turno no sábado');
    assert.deepEqual(r.antes, [[true, false], [true, false], [true, false], [true, false]], 'antes da 5x2 os quatro sábados contam');
    assert.deepEqual(r.depois, [[true, false], [true, false], [false, true], [false, true]], 'depois de 14/12 os sábados 19 e 26 saem (sem turno no cadastro)');
    assert.equal(r.nAntes - r.nDepois, 2, 'dois dias disponíveis a menos');
    assert.equal(r.need19, 0, 'sábado sem turno não recebe volume do plano'); assert.ok(r.need12 > 0, 'sábado antes da mudança recebe');
    assert.equal(r.extra, true, 'dia extra no sábado volta a contar'); assert.equal(r.semCad, r.nAntes, 'sem turnos no cadastro, o cálculo não muda');
    console.log('ok jornada 5x2: sábados 19 e 26 fora dos dias disponíveis e sem volume; 5 e 12 mantidos; dia extra conta; sem turnos nada muda');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
