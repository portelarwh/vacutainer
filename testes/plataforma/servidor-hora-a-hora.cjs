// Plataforma 3.2.38 · Servidor (MES) de ponta a ponta (verificação pedida em 07/12/2026): CSV com uma caixa a cada 2 min por 24 h (parada
// 10:00–10:40, troca de lote e catálogo às 14:00, virada da meia-noite) nos três formatos de data → prévia/importação → "Revisar sugestões" →
// Aplicar. Confere: cada hora do hora a hora recebe exatamente as caixas do arquivo naquele intervalo × peças por caixa, e o total do dia
// é o total de caixas × peças por caixa. Dados fictícios (demonstração, só na memória da página).
const assert = require('assert/strict');
const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
const html = fs.readFileSync(require('path').resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()); const page = await b.newPage({ viewport: { width: 1440, height: 1000 } }); const erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('teste'));
  await page.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
  await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
  await page.evaluate(() => { location.hash = '#/oee?tab=launch'; });
  const o = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame(); await o.waitForFunction(() => window.vacPagina?.pronto());
  for (const fmt of ['us', 'iso', 'dm']) {
  const r = await o.evaluate(async (fmt) => {
    const w = (ms = 300) => new Promise(r => setTimeout(r, ms)), out = {};
    const D = { us: '2026-11-25', iso: '2026-11-27', dm: '2026-11-23' }[fmt]   /* dias não vizinhos: com o lançamento do dia seguinte, a parte do 3º turno depois de 00:00 conta no total dele (TUR-07) */, p2 = n => String(n).padStart(2, '0');
    if (db().productionDays.some(x => !x.deleted && x.date === D)) return { erro: 'dia já existe' };
    const plans = db().monthPlans || []; const lotsPlan = [...ServerData.orderByLot(db(), 'line_vac').keys()]; out.lotsPlan = lotsPlan.slice(0, 3);
    const cats = db().catalogs.filter(c => !c.deleted).map(c => c.code); out.cats = cats.slice(0, 3);
    const L1 = 'T9' + fmt + '1', L2 = 'T9' + fmt + '2', C1 = cats[0], C2 = cats[1] || cats[0];
    const ts = (dd, h, m, s) => { if (fmt === 'iso') return `${dd} ${p2(h)}:${p2(m)}:${p2(s)}`; const [Y, M, Dd] = dd.split('-').map(Number);
      if (fmt === 'dm') return `${p2(Dd)}/${p2(M)}/${Y} ${p2(h)}:${p2(m)}:${p2(s)}`; const ap = h >= 12 ? 'PM' : 'AM', hh = h % 12 || 12; return `${M}/${Dd}/${Y} ${hh}:${p2(m)}:${p2(s)} ${ap}`; };
    const lines = ['Time,Catalogo,Lote,Caixa']; const boxes = [];
    lines.push(`${ts(D, 5, 59, 0)},${C1},${L1},`);
    let bx = 0, lot = L1;
    for (let k = 0; k < 720; k++) { const abs = 6 * 60 + k * 2; const day = abs >= 1440 ? (() => { const x = new Date(D + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); })() : D; const mm = abs % 1440, h = Math.floor(mm / 60), m = mm % 60;
      if (abs >= 600 && abs < 640) continue;                       // parada 10:00-10:40
      if (abs === 14 * 60) { lines.push(`${ts(day, h, m, 5)},${C2},${L2},`); lot = L2; bx = 0; }
      bx++; lines.push(`${ts(day, h, m, 30)},,,${bx}`); boxes.push({ abs: (day === D ? 0 : 1440) + mm + 0.5, lot }); }
    const text = lines.join('\n');
    const p = ServerData.parseCsv(text); out.dateOrder = p.dateOrder; out.range0 = p.rows[0].t;
    const an = ServerData.analyze(p, { gapMin: db().settings.serverGapMin || 10 }); ServerData.fillUnknown(an, db().server, 'line_vac');
    out.anBoxes = an.boxes; out.segs = an.segments.length; out.range = an.range;
    Srv.importData(an, { file: 'teste.csv', lines: p.lines, ignored: 0, lots: 2 }, { [L1]: 'normal', [L2]: 'normal' }); await w();
    App.sel.date = D; go('launch'); render(); await w(600);
    out.aviso = (document.querySelector('#srvTem') || {}).textContent || null;
    const mk = document.querySelector('#mkDay') || document.querySelector('#startProd'); out.mk = mk && mk.id; if (mk) mk.click(); await w(800);
    const day = db().productionDays.find(x => !x.deleted && x.date === D); if (!day) return { ...out, erro: 'dia não criado' };
    const res = Engine.computeDay(db(), day), S = ServerData.daySuggest(db(), day, res, db().settings), q = S.qty;
    out.qty = q; out.base = S.base; out.dsm = ServerData.dayStartMin(D);
    // esperado: caixas por intervalo [start,end) em minutos do dia
    out.ivs = S.ivs.map(x => { const exp = boxes.filter(b => b.abs >= x.start && b.abs < x.end).length; return { ps: (day.shifts.find(p => p.id === x.psId) || {}).snap?.name, ini: U.hhmm(x.start), fim: U.hhmm(x.end), off: x.off, n: x.n.normal, exp, sug: x.sug, st: x.st }; });
    // aplica pela tela: Revisar sugestões > marcar todos > aplicar
    const rv = document.querySelector('#srvRev'); out.rv = !!rv; if (rv) { rv.click(); await w(500); const ga = document.querySelector('#gAll'); if (ga && !ga.checked) ga.click(); document.querySelectorAll('[data-g]').forEach(c => { if (!c.checked && !c.disabled) c.click(); });
      document.querySelectorAll('[data-e]:checked').forEach(c => c.click()); document.querySelector('#rvGo').click(); await w(1200); out.aplicado = (document.querySelector('.modal h2, dialog h2') || {}).textContent; out.aplTxt = [...document.querySelectorAll('.modal p, dialog p')].map(x => x.textContent).join(' | ').slice(0, 300); document.querySelectorAll('[data-close]').forEach(x => x.click()); }
    const day2 = db().productionDays.find(x => x.id === day.id), res2 = Engine.computeDay(db(), day2);
    out.goods = day2.shifts.flatMap(ps => ps.intervals.filter(i => !i.deleted).map(i => ({ ps: ps.snap.name, ini: U.hhmm(i.start), good: i.good })));
    out.shiftGood = res2.shifts.map(s => [s.ps.snap.name, s.agg.good, s.ps.off ? 'off' : '']);
    out.dayGood = res2.agg ? res2.agg.good : null; out.totalBoxes = boxes.length;
    return out;
  }, fmt);
  assert.ok(!r.erro, r.erro); assert.equal(r.anBoxes, r.totalBoxes, 'caixas lidas');
  const dif = r.ivs.filter(x => x.n !== x.exp || x.sug !== x.exp * r.qty); assert.deepEqual(dif, [], fmt + ': hora com caixas diferentes do arquivo');
  assert.equal(r.ivs.reduce((a, x) => a + x.n, 0), r.totalBoxes, fmt + ': todas as caixas caem em alguma hora');
  const g = new Map(r.goods.map(x => [x.ps + x.ini, x.good])); assert.deepEqual(r.ivs.filter(x => g.get(x.ps + x.ini) !== x.sug), [], fmt + ': hora a hora gravado = sugestão');
  assert.equal(r.shiftGood.reduce((a, x) => a + x[1], 0), r.totalBoxes * r.qty, fmt + ': soma dos turnos');
  assert.equal(r.dayGood, r.totalBoxes * r.qty, fmt + ': total do dia');
  console.log(`ok ${fmt}: ${r.ivs.length} horas, ${r.totalBoxes} caixas → ${r.dayGood} peças no dia; cada hora igual ao arquivo (parada, troca de lote e meia-noite)`);
  }
  assert.deepEqual(erros, []); console.log('ok sem erro de JavaScript');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
