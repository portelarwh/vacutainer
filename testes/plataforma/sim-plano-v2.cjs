// Plataforma 3.2.0 · SIM-PLANO v2 (pedido do responsável, 01/12/2026; desenho aprovado "Proposta unificada"): faixa dos próximos 6 meses,
// passos Demanda / Premissas / Paradas simuladas, resultado do mês e calendário ou Gantt. Prova: (1) eficiência base: OEE sem as trocas ≥ OEE
// realizado e, com turno "sem produção", o OEE com o 3º turno não produtivo fica abaixo; (2) parada simulada em horas tira só o tempo que
// cai nos turnos (passando da meia-noite) e em dias tira o dia inteiro, com startup no dia seguinte; (3) o calendário recebe o uso de cada
// dia e a soma bate com o tempo consumido; (4) tempo medido entra sozinho com 5 ou mais medições; (5) tela: 6 meses, escolher mês, parada
// simulada pelo formulário, comparação sem as paradas, Gantt; (6) nada é gravado. Demonstração, dados fictícios, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=plan');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && typeof SimPlano !== 'undefined' && (simCad().catalogos || []).length, null, { timeout: 60000 });
    const antes = await f.evaluate(() => JSON.stringify(db().monthPlans || []) + JSON.stringify(db().calendar || []));
    const r = await f.evaluate(() => {
      const d = db(), out = {};
      // 1) eficiência base com o dia lançado da demonstração
      const e1 = SimPlano.eficiencia(d, '2026-11-27', PLAN_LINE), real = Engine.periodResult(d, Engine.daysIn(d, { from: '2026-08-29', to: '2026-11-27', lineId: PLAN_LINE }));
      out.ef = { P: e1.linha.P, oee: e1.linha.oee, oee3: e1.linha.oee3, real: real.oee, off: e1.linha.offMin };
      const day = d.productionDays.find(x => !x.deleted && x.date === '2026-11-27'), ps = day.shifts.find(s => !s.off);
      const off0 = ps.off; ps.off = true; ps.offType = 'prog'; day._rev = (day._rev || 0) + 1000;
      const e2 = SimPlano.eficiencia(d, '2026-11-27', PLAN_LINE); out.ef2 = { off: e2.linha.offMin, oee: e2.linha.oee, oee3: e2.linha.oee3 };
      ps.offType = 'np'; day._rev += 1000; out.np = SimPlano.eficiencia(d, '2026-11-27', PLAN_LINE).linha.offMin;   /* revisão do Codex (PR 229): não programado já está no planejado */
      ps.off = off0; delete ps.offType; day._rev += 1000;
      // 2) paradas simuladas nas janelas
      const plan = { id: 'pl_sim2', lineId: PLAN_LINE, month: '2026-12', workdays: [1, 2, 3, 4, 5, 6], exc: [], extra: [], versions: [] };
      const cap = J => J.reduce((t, j) => t + j.segs.reduce((u, s) => u + s[1] - s[0], 0), 0);
      const J0 = SimPlano.janelas(d, plan, []), Jh = SimPlano.janelas(d, plan, [{ motivo: 'Preventiva (fictícia)', date: '2026-12-16', ini: '06:00', qtd: 16, un: 'h' }]), Jd = SimPlano.janelas(d, plan, [{ motivo: 'Inventário (fictício)', date: '2026-12-09', qtd: 2, un: 'd' }]);
      const seg16 = (J0.find(j => j.date === '2026-12-16') || { segs: [] }).segs, sobre = seg16.reduce((t, [s, e]) => t + Math.max(0, Math.min(e, 360 + 960) - Math.max(s, 360)), 0);
      out.h = { tirou: cap(J0) - cap(Jh), sobre, par: (Jh.find(j => j.date === '2026-12-16') || {}).parMin, mot: (Jh.find(j => j.date === '2026-12-16') || {}).parMotivo };
      out.dd = { tem9: Jd.some(j => j.date === '2026-12-09'), tem10: Jd.some(j => j.date === '2026-12-10'), st11: (Jd.find(j => j.date === '2026-12-11') || {}).startup, st11sem: (J0.find(j => j.date === '2026-12-11') || {}).startup };
      // 3) uso por dia
      const C = simCad(), X = SimPlano.simular(d, C, plan, { itens: [{ code: '360060', qty: 5400000, on: true }, { code: '360056', qty: 2520000, on: true }], perf: { SST: 0.8, EDTA: 0.75 }, prev: '360056', fim: '', modo: 'auto', usar: {}, paradas: [] });
      const usado = X.J.reduce((t, j) => t + (j.uso ? Object.values(j.uso.prod).reduce((u, v) => u + v.min, 0) + j.uso.troca : 0), 0), qty = X.J.reduce((t, j) => t + (j.uso ? Object.values(j.uso.prod).reduce((u, v) => u + v.qty, 0) : 0), 0);
      out.uso = { usado: Math.round(usado), total: Math.round(X.S.total), qty: Math.round(qty) };
      // 4) tempos medidos automáticos
      SimS.med = { 'TR-LOTE': { n: 6, media: 25.4 }, 'TR-COMP1': { n: 3, media: 55 } }; SimS.medAuto = true; SimS.usarSel = {};
      const u1 = simUsar(); SimS.usarSel = { 'TR-COMP1': true, 'TR-LOTE': false }; const u2 = simUsar(); SimS.medAuto = false; SimS.usarSel = {}; const u3 = simUsar(); SimS.medAuto = true; SimS.med = null;
      out.usar = [u1, u2, u3];
      return out;
    });
    assert.ok(r.ef.P > 0 && r.ef.oee >= r.ef.real - 1e-9 && r.ef.oee <= 1, 'OEE sem trocas ≥ OEE realizado: ' + JSON.stringify(r.ef));
    assert.ok(r.ef2.off > 0 && r.ef2.oee3 < r.ef2.oee, 'turno sem produção entra só no OEE com o 3º turno não produtivo: ' + JSON.stringify(r.ef2));
    assert.equal(r.np, 0, 'turno sem produção não programado (np) já conta no OEE: não é somado de novo');
    console.log(`ok eficiência base: P ${(r.ef.P * 100).toFixed(1)}%, OEE sem trocas ${(r.ef.oee * 100).toFixed(1)}% (realizado ${(r.ef.real * 100).toFixed(1)}%); com turno sem produção o OEE do 3º turno cai`);
    assert.ok(r.h.tirou > 0 && Math.abs(r.h.tirou - r.h.sobre) < 1e-6 && r.h.par === r.h.tirou && /Preventiva/.test(r.h.mot), 'parada em horas tira só o que cai nos turnos: ' + JSON.stringify(r.h));
    assert.deepEqual(r.dd, { tem9: false, tem10: false, st11: true, st11sem: false }, 'parada em dias: dias fora e startup no dia seguinte');
    console.log('ok parada simulada: em horas tira só o tempo dos turnos; em dias tira o dia inteiro e o dia seguinte tem startup');
    assert.equal(r.uso.usado, r.uso.total, 'o uso dos dias soma o tempo necessário: ' + JSON.stringify(r.uso)); assert.equal(r.uso.qty, 7920000, 'quantidade distribuída nos dias');
    console.log('ok calendário: uso por dia (produção por catálogo, troca e startup) soma o tempo e a quantidade do mês');
    assert.deepEqual(r.usar, [{ 'TR-LOTE': 25 }, { 'TR-COMP1': 55 }, {}], 'medido automático com 5+ medições; regra a regra; desligado');
    console.log('ok trocas: medido entra sozinho com 5 ou mais medições, dá para ligar e desligar regra a regra');
    // 5) tela
    await f.evaluate(() => { App.planMonth = '2026-12'; render(); });
    await f.click('#simAbre'); await f.waitForSelector('#simRes');
    assert.equal(await f.locator('[data-simmes]').count(), 6, 'faixa com 6 meses');
    await f.selectOption('#simAdd', '360060'); await f.waitForSelector('[data-simq]'); await f.locator('[data-simq]').last().fill('5400000'); await f.locator('[data-simq]').last().dispatchEvent('change');
    await f.waitForSelector('#simCal .sim-d .catpill');
    // render() só agenda o redesenho (requestAnimationFrame) e .catpill já existia antes da mudança: sem esperar o quadro pendente, o
    // redesenho caía no meio do preenchimento da parada e trocava os campos (a quantidade digitada se perdia). Falha intermitente no CI.
    await f.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const oc1 = await f.locator('#simRes').innerText(); assert.match(oc1, /ocupação/); assert.doesNotMatch(oc1, /Sem as paradas simuladas/);
    await f.fill('#simParMot', 'Preventiva (fictícia)'); await f.fill('#simParData', '2026-12-01'); await f.fill('#simParQtd', '2'); await f.selectOption('#simParUn', 'd'); await f.click('#simParAdd');
    await f.waitForSelector('.sim-par'); const oc2 = await f.locator('#simRes').innerText(); assert.match(oc2, /Sem as paradas simuladas/);
    assert.ok(await f.locator('#simCal .sim-d.par').count() === 2, 'dois dias de parada no calendário');
    await f.click('[data-simvista="gantt"]'); await f.waitForSelector('#simGantt .sim-g-tr i');
    await f.click('[data-simmes="2027-01"]'); await f.waitForFunction(() => SimS.M === '2027-01' && /Jan\/27/.test(document.querySelector('#simPlano .sim-mes.on').innerText));
    // revisão do Codex (PR 229): o que foi mudado num mês fica ao trocar de mês e voltar, e a faixa usa a mesma entrada
    await f.selectOption('#simAdd', '360056'); await f.waitForFunction(() => SimS.inp.itens.some(x => x.code === '360056'));
    await f.locator('[data-simq]').last().fill('900000'); await f.locator('[data-simq]').last().dispatchEvent('change'); await f.waitForFunction(() => SimS.hz);
    await f.click('[data-simmes="2027-02"]'); await f.waitForFunction(() => SimS.M === '2027-02' && SimS.hz);
    const jan = await f.evaluate(() => { const h = SimS.hz.find(x => x.M === '2027-01'); return { tem: h.tem, seq: h.X ? h.X.seq.map(x => x.code + ':' + x.qty) : [] }; });
    assert.deepEqual(jan, { tem: true, seq: ['360056:900000'] }, 'a faixa usa a demanda simulada de jan/27 com fev/27 escolhido: ' + JSON.stringify(jan));
    await f.click('[data-simmes="2027-01"]'); await f.waitForFunction(() => SimS.M === '2027-01');
    assert.deepEqual(await f.evaluate(() => SimS.inp.itens.map(x => x.code + ':' + x.qty)), ['360056:900000'], 'voltar ao mês mantém o que foi mudado');
    await f.click('[data-simpardel="0"]'); await f.waitForFunction(() => !SimS.paradas.length);

    await f.evaluate(() => { const r = document.querySelector('input[name="simEf"][value="manual"]'); r.checked = true; r.dispatchEvent(new Event('change')); }); await f.waitForFunction(() => SimS.efModo === 'manual');
    console.log('ok tela: 6 meses, escolher mês, parada simulada em dias (com e sem), Gantt e eficiência manual');
    const depois = await f.evaluate(() => JSON.stringify(db().monthPlans || []) + JSON.stringify(db().calendar || []));
    assert.equal(depois, antes, 'nada gravado no plano nem no calendário');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok nada gravado; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
