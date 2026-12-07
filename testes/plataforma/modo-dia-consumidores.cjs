// Plataforma 3.2.32 · MODO-DIA (auditoria dos motores, 07/12/2026): o dia lançado por dia (modoLanc 'dia', lancDia.good) chega a quem consome:
//  - Plano do mês: o total do dia entra no realizado, pelo catálogo do dia;
//  - Ordens do plano: com uma única ordem aberta no catálogo recebe o total; com mais de uma fica "a atribuir" (nenhuma ordem é escolhida);
//  - exports: porDiaCatalogo leva o total do dia (sem turno) e quantidade em branco é ausência (fora do mês), não OEE 0%;
//  - Gestão de Gel: lê o total do dia pelo catálogo do dia.
// Dados fictícios (demonstração), tudo em memória.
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
    await f.waitForFunction(() => typeof Engine !== 'undefined' && typeof db === 'function' && db().productionDays && db().productionDays.length, null, { timeout: 20000 });
    const r = await f.evaluate(() => {
      const D = db(), out = {};
      const d0 = D.productionDays.find(d => !d.deleted && !d.demo && (d.shifts || []).some(s => !s.off && s.intervals && s.intervals.length) && Engine.planFor(D, d.date.slice(0, 7), d.lineId));
      const plan = Engine.planFor(D, d0.date.slice(0, 7), d0.lineId), cat = D.catalogs.find(c => !c.deleted && c.active !== false);
      const orig = JSON.parse(JSON.stringify(d0)), touch = () => { d0._rev = 'm' + Math.random(); };
      const R0 = Engine.monthPlanResult(D, plan, '2026-12-31'), hh = Engine.computeDay(D, d0).r.good || 0;
      out.hh = { real: R0.real, diaGood: hh };
      d0.modoLanc = 'dia'; d0.lancDia = { good: 800000, catalogId: cat.id }; touch();
      const R1 = Engine.monthPlanResult(D, plan, '2026-12-31');
      out.dia = { delta: R1.real - R0.real, perDia: R1.perDay[d0.date], fam: !!R1.rows.length };
      out.dia.catReal = Object.fromEntries(R1.rows.flatMap(x => x.cats).filter(c => c.cat.id === cat.id).map(c => [c.cat.id === cat.id ? 'cat' : '', c.real]));
      // ordens do plano: uma só ordem aberta no catálogo → recebe; duas → "a atribuir"
      const mkPlan = n => ({ ...plan, orders: Array.from({ length: n }, (_, i) => ({ id: 'ox' + i, order: '90000000' + i, catalogId: cat.id, qty: 2000000, start: d0.date, end: d0.date })) });
      const G1 = Engine.orderProgress(D, mkPlan(1)), G2 = Engine.orderProgress(D, mkPlan(2));
      out.ordem1 = { ox0: G1.byOrder.get('ox0').produced, aAtribuir: G1.aAtribuir[cat.id] || 0 };
      out.ordem2 = { ox0: G2.byOrder.get('ox0').produced, ox1: G2.byOrder.get('ox1').produced, aAtribuir: G2.aAtribuir[cat.id] || 0 };
      out.janelas = [{ endReal: U.addDays(d0.date, -1), endSrc: 'manual' }, { startReal: U.addDays(d0.date, 1), startSrc: 'manual' }].map(janela => {
        const p = mkPlan(2);
        Object.assign(p.orders[1], janela);
        const r = Engine.orderProgress(D, p);
        return [r.byOrder.get('ox0').produced, r.byOrder.get('ox1').produced, r.aAtribuir[cat.id] || 0];
      });
      // exports
      const ex = Exports.build(D, d0.date);
      out.exp = { cat: (ex.porDiaCatalogo || []).filter(x => x.dia === d0.date), porDia: (ex.porDia || []).find(x => x.dia === d0.date), planoReal: ex.planoMes && ex.planoMes.realizado, codigo: cat.code };
      // em branco = ausência, não OEE 0%
      out.ausencia = [null, '', '  ', 0].map(good => {
        d0.lancDia = { good, catalogId: cat.id }; touch();
        const exp = Exports.build(D, d0.date);
        const pdb = exp.porDia.find(x => x.dia === d0.date);
        const nd = (exp.porMes.find(x => x.mes === d0.date.slice(0, 7)) || {}).dias || 0;
        return [!!pdb.semLancamento, pdb.boa, pdb.oee, nd];
      });
      Object.assign(d0, orig); touch();
      d0.modoLanc = 'dia'; d0.lancDia = { good: 800000, catalogId: cat.id }; touch();
      out.exportJson = JSON.stringify(Exports.build(D, d0.date).porDiaCatalogo.filter(x => x.dia === d0.date));
      Object.assign(d0, orig); delete orig.modoLanc; if (!orig.modoLanc) delete d0.modoLanc; touch();
      out.dia0 = d0.date; out.cod = cat.code;
      return out;
    });
    assert.ok(Math.abs(r.dia.delta - (800000 - r.hh.diaGood)) < 1, `Plano do mês: o realizado ganha o total do dia (delta ${r.dia.delta}, dia por hora ${r.hh.diaGood})`);
    assert.equal(r.dia.perDia, 800000, 'perDay do dia = 800.000');
    assert.equal(r.dia.catReal.cat, 800000 + 0, 'o catálogo do dia recebe o total no plano por catálogo (' + JSON.stringify(r.dia.catReal) + ')');
    console.log(`ok Plano do mês: dia lançado por dia entra no realizado (+${r.dia.delta}) e no catálogo do dia`);
    assert.deepEqual(r.ordem1, { ox0: 800000, aAtribuir: 0 }, 'uma ordem: recebe o total ' + JSON.stringify(r.ordem1));
    assert.deepEqual(r.ordem2, { ox0: 0, ox1: 0, aAtribuir: 800000 }, 'duas ordens: nenhuma é escolhida ' + JSON.stringify(r.ordem2));
    assert.deepEqual(r.janelas, [[800000, 0, 0], [800000, 0, 0]], 'ordens fora da janela real não tornam o dia ambíguo');
    console.log('ok ordens do plano: uma ordem aberta recebe o total; duas ordens abertas = "a atribuir" (nenhuma recebe)');
    assert.ok(r.exp.cat.length === 1 && r.exp.cat[0].boa === 800000 && r.exp.cat[0].turno === null && String(r.exp.cat[0].catalogo) === String(r.cod) && r.exp.cat[0].lancadoPorDia === true, 'porDiaCatalogo: ' + r.exportJson);
    assert.ok(r.exp.porDia && r.exp.porDia.lancadoPorDia && r.exp.porDia.boa === 800000, 'porDia continua com o total do dia');
    assert.ok(r.exp.planoReal >= 800000, 'planoMes.realizado do export inclui o dia: ' + r.exp.planoReal);
    console.log('ok exports: porDiaCatalogo com o total do dia (sem turno) e planoMes.realizado com o dia');
    const [nulo, vazio, espacos, zero] = r.ausencia;
    assert.deepEqual(nulo.slice(0, 3), [true, null, null], 'quantidade em branco é ausente');
    assert.deepEqual([vazio, espacos], [nulo, nulo], 'texto vazio em base vigente tem o mesmo efeito de null');
    assert.deepEqual(zero, [false, 0, 0, nulo[3] + 1], 'zero informado permanece no mês e no dia');
    console.log('ok quantidade do dia em branco: semLancamento, sem boa e sem OEE (não entra como 0%)');
    // Gestão de Gel: lê o total do dia pelo catálogo do dia
    await page.evaluate(() => { location.hash = '#/gel'; });
    const g = await (await page.locator('iframe[title="Módulo Gestão de Gel"]').elementHandle()).contentFrame();
    await g.waitForFunction(() => typeof GelProd !== 'undefined' && typeof S !== 'undefined' && S, null, { timeout: 20000 });
    const gl = await g.evaluate(([dia, code, json]) => { const d = { porDiaCatalogo: JSON.parse(json), porDiaTurno: [] }; GelProd.oee = { d, geradoEm: 'x' }; const c = (S.catalogs || []).find(x => String(x.num) === String(code));
      const rec = GelProd.rec(dia, { turnos: [], cats: d.porDiaCatalogo }); return { temDia: GelProd.temDia(dia), cats: GelProd.catsDia(dia), orders: rec.orders, conhecido: !!c }; }, [r.dia0, r.cod, r.exportJson]);
    assert.ok(gl.temDia && gl.cats && gl.cats.length === 1 && gl.cats[0].boa === 800000, 'Gel catsDia: ' + JSON.stringify(gl));
    if (gl.conhecido) assert.ok(gl.orders.length === 1 && gl.orders[0].t === 800000, 'Gel rec.orders: ' + JSON.stringify(gl.orders));
    console.log('ok Gestão de Gel: reconhece o dia pelo catálogo do dia e soma os 800.000 tubos' + (gl.conhecido ? '' : ' (catálogo da demonstração fora do cadastro do Gel: aparece com o aviso)'));
    assert.ok(!erros.length, 'sem erro de página: ' + erros.slice(0, 3).join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
