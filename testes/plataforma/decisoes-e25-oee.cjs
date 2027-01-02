// Entrega 25 · D03 e D04 (autorizadas pelo responsável em 01/01/2027, item A14), com dados fictícios e resultados escritos à mão.
//  D03 turno inteiro sem meta de OEE sai da conta da meta do dia; parte do turno, ou o dia inteiro, sem meta: a meta do dia continua "—". Produção, capacidade e OEE não mudam.
//      Reimportar a planilha só com o T1 não apaga o T2; a prévia lista o que ficou e "Tirar do dia" tira a linha apagada de propósito.
//  D04 na virada do mês o Plano corta à meia-noite, como o OEE: os dois meses somam o total lançado.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), falhas = [];
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const confere = (n, fn) => { try { fn(); console.log('ok   ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + String(e.message).split('\n').slice(0, 12).join(' ')); } };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), p = await b.newPage({ viewport: { width: 1366, height: 768 } }), erros = []; p.on('pageerror', e => erros.push(e.message));
  try {
    await p.clock.setFixedTime(new Date('2027-01-20T12:00:00')); await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const o = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame(); await o.waitForFunction(() => window.vacPagina?.pronto());
    const R = await o.evaluate(() => {
      let n = 0; const B = db(), modelo = B.productionDays.find(d => !d.deleted && d.shifts.length > 1), cats = B.catalogs.filter(c => !c.deleted && c.active !== false && Engine.resolveTarget(B, '2026-12-20', c.id, modelo.machineId, modelo.lineId)).map(c => c.id), [cA, cB] = cats, alvo = c => Engine.resolveTarget(B, '2026-12-10', c, modelo.machineId, modelo.lineId).target;
      // gabarito: 1.000 peças/h; catálogo A com OEE 80%, catálogo B sem meta de OEE
      const meta = (c, oee) => ({ ...alvo(c), id: 'm' + c, catalogId: c, familyId: null, machineId: null, oee, pph: 1000, intervalBoard: null, dailyTarget: null, validFrom: '2026-01-01', validTo: null });
      B.targets = [meta(cA, .8), meta(cB, null)]; B.calendar = [];
      const turno = (k, a, z, good, cat = cA) => ({ ...structuredClone(modelo.shifts[0]), id: 's' + (++n), shiftId: 'sh_t' + (k + 1), snap: { code: 'T' + (k + 1), name: (k + 1) + 'º turno', start: U.hhmm(a), end: U.hhmm(z) }, initialCatalogId: cat, scrap: 0, summary: null, sqdcp: undefined, off: false, offType: null, status: 'em lançamento',
        intervals: (() => { const L = []; for (let i = a; i < z;) { const f = Math.min(z, (Math.floor(i / 60) + 1) * 60); L.push({ id: 'i' + (++n), start: i, end: f, catalogId: null, good: good(i, f), note: '', kind: 'padrão' }); i = f; } return L; })() });
      const dia = (date, turnos) => ({ ...structuredClone(modelo), id: 'd' + (++n), date, _rev: 1, status: 'fechado', demo: false, origin: 'manual', scrapMode: 'shift', scrapDay: null, foraTurno: undefined, modoLanc: undefined, events: [], shifts: turnos, sqdcpTurnos: undefined });
      const poe = L => { B.productionDays = L; Engine.bumpConfig(); }, g = q => () => q;
      const le = d => { const x = Engine.computeDay(B, d), r = x.r; return { oee: +r.oee.toFixed(4), boa: r.good, cap: r.cap, meta: r.oeeTarget, metaOp: r.metaOp, at: r.attain, dif: r.devMeta, sem: r.semOee, semAt: r.semAttain, cor: r.metaCor ?? null, oficial: x.officialDaily, aviso: x.msgs.filter(m => /sem meta de OEE/.test(m.msg)).map(m => m.msg), fora: foraMetaTxt(r) }; };
      const out = { d03: {}, d04: {} };
      // T1 6h–11h, T2 11h–16h: 5.000 de capacidade e 4.000 de meta cada um
      const caso = (k, L) => { poe([dia('2026-12-10', L)]); out.d03[k] = le(B.productionDays[0]); };
      if (typeof foraMetaTxt === 'undefined') globalThis.foraMetaTxt = () => '';
      caso('normal', [turno(0, 360, 660, g(900)), turno(1, 660, 960, g(700))]);
      caso('t2sem', [turno(0, 360, 660, g(900)), turno(1, 660, 960, g(700), cB)]);
      const pub = Exports.build(B, '2026-12-15').porDia[0]; out.pub = { meta: pub.oeeMeta, metaOp: pub.metaOp, capSemMeta: pub.capSemMeta, boaSemMeta: pub.boaSemMeta, metaCor: pub.metaCor };
      caso('todos', [turno(0, 360, 660, g(900), cB), turno(1, 660, 960, g(700), cB)]);
      const t2 = turno(1, 660, 960, g(700)); t2.intervals[3].catalogId = cB; caso('parte', [turno(0, 360, 660, g(900)), t2]);
      // período: o dia com T2 sem meta + um dia normal; e com um dia todo sem meta
      const d1 = dia('2026-12-10', [turno(0, 360, 660, g(900)), turno(1, 660, 960, g(700), cB)]), d2 = dia('2026-12-11', [turno(0, 360, 660, g(900)), turno(1, 660, 960, g(700))]), d3 = dia('2026-12-12', [turno(0, 360, 660, g(900), cB)]);
      const per = L => { poe(L); const r = Engine.periodResult(B, L); return [+r.oee.toFixed(4), r.oeeTarget, r.metaOp, r.attain == null ? null : +r.attain.toFixed(4)]; }; out.per = per([d1, d2]); out.perSem = per([d1, d2, d3]);
      // D04: 31/12 com T1 6h–14h30 e T3 22h30–6h; 01/01 com T1. T3: 3.000 antes da meia-noite (22h30–24h) e 12.000 depois
      const t3 = () => turno(2, 1350, 1800, (a, z) => a < 1440 ? (z - a) / 30 * 1000 : 2000), d31 = () => dia('2026-12-31', [turno(0, 360, 660, g(900)), t3()]), d01 = () => dia('2027-01-01', [turno(0, 360, 660, g(800))]);
      const mes = m => { const P = { id: 'p' + m, month: m, lineId: modelo.lineId, versions: [{ n: 1, items: [{ catalogId: cA, qty: 9e5 }] }], exc: [], extra: [], orders: [{ id: 'o', order: '1', lot: '', catalogId: cA, qty: 9e5, start: m + '-01' }] }, q = Engine.monthPlanResult(B, P, '2027-01-20'); return [q.real, Math.round([...Engine.orderProgress(B, P).byOrder.values()].reduce((a, x) => a + x.produced, 0)), Engine.aggregate(B, B.productionDays.filter(d => d.date.startsWith(m))).good]; };
      poe([d31(), d01()]); out.d04.virada = { dez: mes('2026-12'), jan: mes('2027-01') }; poe([d31()]); out.d04.semDia1 = { dez: mes('2026-12'), jan: mes('2027-01') };
      // sorteio: a soma dos dois meses é o lançado e cada mês do plano é o mês do OEE
      let s = 7; const rnd = m => (s = (s * 1103515245 + 12345) % 2147483648) % m; out.d04.ruins = 0;
      for (let c = 0; c < 60; c++) { const q = () => rnd(9) ? 1 + rnd(7000) : null; poe([dia('2026-12-31', [turno(0, 360, 870, q), turno(2, rnd(2) ? 1350 : 1367, 1800, q)]), dia('2027-01-01', [turno(0, 360, 870, q), turno(2, 1350, 1800, q)])].concat(rnd(2) ? [dia('2027-01-02', [turno(0, 360, 870, q)])] : []));
        const [a, z] = [mes('2026-12'), mes('2027-01')], bruto = B.productionDays.reduce((t, d) => t + d.shifts.reduce((x, y) => x + y.intervals.reduce((v, i) => v + (i.good || 0), 0), 0), 0); if (Math.abs(a[0] + z[0] - bruto) > .01 || Math.abs(a[0] - a[2]) > .01 || Math.abs(z[0] - z[2]) > .01 || Math.abs(a[1] + z[1] - bruto) > 4) out.d04.ruins++; }
      // reimportação
      poe([]); const row = (line, shift, good) => ({ line, date: '2026-12-10', dateRaw: '10/12/2026', shift, machine: 'SST', catalog: B.catalogs.find(c => c.id === cA).code, good, scrap: 0, pphTarget: 1000, oeeTarget: .8, plannedMin: 300, extra: 0, abono: 0 }), op = { lineId: modelo.lineId, machineId: modelo.machineId, by: 'x' };
      poe(Importers.planRelatorio(B, { rows: [row(2, '1', 4000), row(3, '2', 3000)] }, { ...op, importId: 'i1' }).days); const antes = structuredClone(B.productionDays[0]);
      const so1 = x => Importers.planRelatorio(B, { rows: [row(2, '1', 4500)] }, { ...op, importId: 'i2', ...x }), A = so1(), res = d => d.shifts.map(x => [x.snap.code, x.summary.segments.reduce((a, s) => a + s.good, 0)]), id2 = antes.shifts.find(x => x.snap.code === 'T2').shiftId;
      out.imp = { fica: res(A.days[0]), igual: JSON.stringify(A.days[0].shifts.find(x => x.shiftId === id2)) === JSON.stringify(antes.shifts.find(x => x.shiftId === id2)), lista: (A.ficam || []).map(x => [x.date, x.boa, x.sai]), aviso: A.issues.map(x => x.msg).filter(x => /não veio/.test(x)),
        tira: res(so1({ tirar: ['2026-12-10|' + id2] }).days[0]), semMudar: Importers.planRelatorio(B, { rows: [row(2, '1', 4000)] }, { ...op, importId: 'i3' }).unchanged.length };
      // as paradas importadas de cada turno continuam nele depois de reimportar, e "Tirar do dia" leva as do turno que sai
      { const c = B.downtimeCodes.find(x => !x.deleted && (x.impact || {}).deducts !== true) || B.downtimeCodes[0], d0 = B.productionDays[0]; d0.events = ['T1', 'T2'].map((t, i) => ({ id: 'ep' + t, codeId: c.id, start: null, end: null, minutes: 11 + i, intervalId: null, productionShiftId: d0.shifts.find(x => x.snap.code === t).id, importId: 'p1', importSrc: 'PARADAS', manual: true })); const aMao = (id, t) => ({ id, codeId: c.id, start: null, end: null, minutes: 7, intervalId: null, productionShiftId: d0.shifts.find(x => x.snap.code === t).id, manual: true, note: 'à mão' });
        const soltas = d => d.events.filter(e => !d.shifts.some(x => x.id === e.productionShiftId)).map(e => e.id), duas = Importers.planRelatorio(B, { rows: [row(2, '1', 4500), row(3, '2', 3500)] }, { ...op, importId: 'i4' }).days[0], erro = d => Engine.computeDayRaw(B, d, { inteiro: true }).r && Engine.computeDay(B, d).msgs.filter(m => /sem intervalo associado/.test(m.msg || m.text || m.txt || JSON.stringify(m))).length;
        out.imp.paradas = { soltas: soltas(duas), tira: (poe([structuredClone(duas)]), so1({ tirar: ['2026-12-10|' + id2] }).days[0].events.map(e => e.id)) }; { const g = structuredClone(d0); g.events.push(aMao('maoT1', 'T1'), aMao('maoT2', 'T2')); poe([g]); out.imp.paradas.fica = so1().days[0].events.map(e => e.id).sort(); poe([d0]); } try { out.imp.paradas.erro = erro(duas); } catch (e) { out.imp.paradas.erro = String(e); } }
      window.__parsed = { rows: [row(2, '1', 4500)], headerRow: 1, missing: [], unknown: [] };
      return out;
    });
    confere('D03 reimportar mantém as paradas no turno delas; "Tirar do dia" leva só as do turno que sai', () => assert.deepEqual(R.imp.paradas, { soltas: [], tira: ['epT1'], erro: 0, fica: ['epT1', 'epT2', 'maoT2'] }));
    confere('D03 dia com meta nos dois turnos não muda: OEE 80%, meta 80% e 8.000', () => assert.deepEqual([R.d03.normal.oee, R.d03.normal.meta, R.d03.normal.metaOp, R.d03.normal.fora], [.8, .8, 8000, '']));
    confere('D03 T2 sem meta: meta do dia = a do T1 (80%, 4.000); atendimento 4.500 ÷ 4.000; produção 8.000 e OEE 80% de todos', () => { const x = R.d03.t2sem; assert.deepEqual([x.oee, x.boa, x.cap, x.meta, x.metaOp, x.at, x.dif], [.8, 8000, 10000, .8, 4000, 1.125, 500]); });
    confere('D03 a cor da produção usa só os turnos com meta (sem verde falso) e a tela diz qual turno ficou fora', () => { const x = R.d03.t2sem; assert.ok(Math.abs(x.boa / x.cor - x.at) < 1e-9); assert.equal(x.aviso.length, 1); assert.match(x.fora, /10\/12 T2/); });
    confere('D03 exports: campos opcionais com a capacidade e as peças fora da meta', () => assert.deepEqual(R.pub, { meta: .8, metaOp: 4000, capSemMeta: 5000, boaSemMeta: 3500, metaCor: 7111.11 }));
    confere('D03 dia inteiro sem meta, ou parte do turno sem meta: a meta continua em branco', () => { for (const k of ['todos', 'parte']) assert.deepEqual([R.d03[k].oee, R.d03[k].meta, R.d03[k].metaOp, R.d03[k].at, R.d03[k].sem], [.8, null, null, null, 'sem'], k); });
    confere('D03 período: 12.000 de meta e 80%; com um dia todo sem meta, "—"', () => { assert.deepEqual(R.per, [.8, .8, 12000, +(12500 / 12000).toFixed(4)]); assert.deepEqual(R.perSem.slice(1), [null, null, null]); });
    confere('D04 31/12 com 3º turno e 01/01: Dez 7.500, Jan 16.000, soma 23.500, no Plano, nas ordens e no OEE', () => assert.deepEqual(R.d04.virada, { dez: [7500, 7500, 7500], jan: [16000, 16000, 16000] }));
    confere('D04 sem o lançamento do dia 1º, tudo fica em dezembro (como no OEE)', () => assert.deepEqual(R.d04.semDia1, { dez: [19500, 19500, 19500], jan: [0, 0, 0] }));
    confere('D04 60 viradas sorteadas: nada se perde nem dobra', () => assert.equal(R.d04.ruins, 0));
    confere('D03 reimportar só o T1: T1 novo e T2 como estava, com aviso', () => { assert.deepEqual(R.imp.fica, [['T1', 4500], ['T2', 3000]]); assert.equal(R.imp.igual, true); assert.deepEqual(R.imp.lista, [['2026-12-10', 3000, false]]); assert.equal(R.imp.aviso.length, 1); assert.match(R.imp.aviso[0], /fica como estava \(3\.000 peças\)/); });
    confere('D03 linha apagada de propósito: marcada, sai; T1 igual e T2 ausente = nada a gravar', () => { assert.deepEqual(R.imp.tira, [['T1', 4500]]); assert.equal(R.imp.semMudar, 1); });
    // a prévia de verdade: caixa desmarcada, marcar refaz a prévia e importar tira o turno
    await o.evaluate(() => Cfg.importacao.relPreview({ name: 'ficticia.xlsx' }, null, null, window.__parsed)).catch(e => console.log(e.message.slice(0, 200)));
    const cx = o.locator('[data-impsai]'); const vis = await cx.count();
    if (vis) { const ini = await cx.isChecked(); await cx.check(); const fim = [await cx.isChecked(), await cx.count(), await o.locator('#rGo').count()]; if (process.env.PRINTS) await p.screenshot({ path: process.env.PRINTS + '/d03-previa.png' }); /* outra estação muda o turno marcado entre a prévia e o clique: nada sai sem a pessoa ver o número novo */
      await o.evaluate(() => { db().productionDays[0].shifts[1].summary.segments[0].good = 3333; }); await o.click('#rGo'); await o.waitForTimeout(600); const nova = await o.evaluate(() => [db().productionDays[0].shifts.length, /3\.333/.test((document.querySelector('[data-impsai]') || { closest: () => ({ innerText: '' }) }).closest('tr').innerText), !!(document.querySelector('[data-impsai]') || {}).checked, db().imports.filter(x => x.sheet === 'RELATÓRIO').length]);
      confere('D03 prévia vencida: outra estação mudou o turno; não importa, mostra o número novo e mantém a marca', () => assert.deepEqual(nova, [2, true, true, 0]));
      await o.click('#rGo'); await o.waitForFunction(() => db().productionDays[0].shifts.length === 1, null, { timeout: 8000 }).catch(() => {});
      confere('D03 prévia: "Tirar do dia" começa desmarcado, marca e tira ao importar', () => { assert.equal(ini, false); assert.deepEqual(fim, [true, 1, 1]); }); assert.deepEqual(await o.evaluate(() => db().productionDays[0].shifts.map(x => x.snap.code)), ['T1']); }
    else confere('D03 prévia mostra a lista com "Tirar do dia"', () => assert.ok(vis));
    confere('sem erro na página', () => assert.deepEqual(erros, []));
  } finally { await b.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' falha(s)'); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
