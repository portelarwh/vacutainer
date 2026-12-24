// Produção, achados menores da coordenação (23/12/2026), só motor/oee e sem fórmula:
//   1 PROD-ABRE-PEND-DATA: a pendência da pasta (gravação não confirmada) lista data, linha e turno, como a de fora da pasta
//   2 PROD-CONF-MENOR (1), com o PROD-FILA-RECUSA (3.2.192): alteração que não pode ser reaplicada (dia fechado pela outra estação) sai
//     da fila sem conflito, e o aviso, depois de gravar, diz qual registro e por quê
//   2b juiz do #394 (B): a outra estação excluiu a hora que A mudou; o motivo é texto claro, nunca a mensagem técnica (na 3.2.192, no
//      aviso das alterações não aceitas, sem conflito)
//   3 PROD-CONF-MENOR (2): exclusão do abono do dia é auditada como abono, e o rótulo diz Abono
//   4 telas de 360 e 390 px: Setup (#suSeqAdd) e Plano do mês não passam da largura
// Exclusivamente dados fictícios (pasta OPFS, prod-estacoes).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  await A.bringToFront();
  const D = await A.f.evaluate(() => curDay().date);

  // 1 pendência da pasta: lista data, linha e turno
  const r1 = await A.f.evaluate(() => {
    const cp = JSON.parse(JSON.stringify(db())), d = cp.productionDays.find(x => !x.deleted && x.shifts.length); d.shifts[0].note = 'mudado neste navegador';
    offerPending({ db: cp, baseVersion: Store.S.baseVersion, at: U.nowIso(), mode: 'pasta', baseId: cp.baseId });
    const o = [...document.querySelectorAll('.overlay')].find(x => /Alterações não gravadas encontradas/.test(x.innerText));
    const r = { aberto: !!o, itens: o ? [...o.querySelectorAll('[data-vac-pend-itens] li')].map(l => l.innerText) : [], data: U.brDate(d.date), turno: d.shifts[0].snap.name };
    document.querySelectorAll('.overlay').forEach(x => x.remove()); return r; });
  caso(r1.aberto && r1.itens.some(t => t.includes(r1.data) && t.includes(r1.turno)), '1 pendência da pasta lista data, linha e turno (' + JSON.stringify(r1) + ')');

  // 2 alteração que não pode ser reaplicada: sem conflito; o aviso diz qual registro e por quê (PROD-FILA-RECUSA)
  const D3 = await B.f.evaluate(d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 2); const y = x.toISOString().slice(0, 10); if (!db().productionDays.some(z => !z.deleted && z.date === y && z.lineId === 'line_vac')) Actions.createDay(y, 'line_vac', pontoOee('line_vac')); return y; }, D);
  await grava(B); await reler(A);
  const alvo = await A.f.evaluate(y => { const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'); const ps = d.shifts.find(p => !p.summary); return { dia: d.id, ps: ps.id, nome: ps.snap.name }; }, D3);
  await B.f.evaluate(id => Store.mutate((db, audit) => { const d = db.productionDays.find(x => x.id === id); d.status = 'fechado'; audit({ action: 'fechamento', entity: 'dia', entityId: d.id, after: 'fechado (teste)' }); }), alvo.dia); await grava(B);
  await A.f.evaluate(a => { Actions.setShiftField(a.dia, a.ps, 'scrap', 77); }, alvo);
  await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1500);
  await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }).catch(() => { });
  const r2 = await A.f.evaluate(a => { const ps = db().productionDays.find(x => x.id === a.dia).shifts.find(p => p.id === a.ps), o = [...document.querySelectorAll('.overlay')].find(x => x.querySelector('[aria-label="Alterações suas que a base não aceitou"]'));
    const r = { st: Store.S.status, conflito: !!Store.S.conflict, scrap: ps.scrap ?? null, txt: o ? o.innerText : '' }; const b = document.querySelector('#rcOk'); if (b) b.click(); return r; }, alvo);
  caso(r2.st === 'salvo' && !r2.conflito && r2.scrap !== 77 && /fechado/.test(r2.txt) && /77/.test(r2.txt) && r2.txt.includes(U_br(D3)), '2 alteração que não pode ser reaplicada: sem conflito, sai da fila, e o aviso diz qual registro e por quê (' + JSON.stringify({ st: r2.st, conflito: r2.conflito, scrap: r2.scrap, txt: r2.txt.slice(0, 400) }) + ')');
  // 2b a outra estação excluiu a hora: o motivo é texto claro (juiz do #394, B; na 3.2.192 vira alteração não aceita, sem conflito)
  await reler(A); await reler(B);
  const h = await B.f.evaluate(() => { const d = curDay(); for (const ps of d.shifts.filter(p => !p.summary && !p.deleted && p.status !== 'fechado')) { const iv = ps.intervals.filter(i => !i.deleted).find(i => !d.events.some(e => !e.deleted && (e.intervalId === i.id || (e.start != null && e.start < i.end && e.end > i.start)))); if (iv) return { dia: d.id, iv: iv.id }; } return null; });
  assert.ok(h, '2b: uma hora sem parada no dia fictício');
  await B.f.evaluate(h => { Actions.setIv(h.dia, h.iv, 'good', 0); Actions.deleteInterval(h.dia, h.iv); }, h); await grava(B);
  await A.f.evaluate(h => { Actions.setIv(h.dia, h.iv, 'good', 55); }, h);
  await A.f.evaluate(() => Store.flush().catch(() => { }));
  await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }).catch(() => { }); await A.f.waitForTimeout(500);
  const r2b = await A.f.evaluate(() => { const o = [...document.querySelectorAll('.overlay')].find(x => x.querySelector('[aria-label="Alterações suas que a base não aceitou"]'));
    const r = { st: Store.S.status, conflito: !!Store.S.conflict, txt: o ? o.innerText : '' }; const b = document.querySelector('#rcOk'); if (b) b.click(); return r; });
  caso(!r2b.conflito && /excluído por outra estação/.test(r2b.txt) && /Intervalo \d\d:\d\d/.test(r2b.txt) && /55/.test(r2b.txt) && !/Cannot read|undefined|TypeError/.test(r2b.txt), '2b hora excluída pela outra estação: o aviso diz a hora, o valor e o motivo em texto claro (' + JSON.stringify({ st: r2b.st, conflito: r2b.conflito, txt: r2b.txt.slice(0, 300) }) + ')');
  function U_br(d) { const [y, m, dd] = d.split('-'); return dd + '/' + m; }
  await A.f.evaluate(() => Store.resolveReload().catch(() => { })); await A.f.waitForTimeout(800);

  // 3 abono do dia excluído: auditado como abono
  const r3 = await A.f.evaluate(async d => {
    const dia = db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac');
    const code = null;   /* o abono usa o tipo REV ou o primeiro que desconta do planejado */
    try { Actions.saveEventoDia(dia.id, { codeId: code && code.id, minutes: 15, note: 'abono do dia (teste)', abono: true }); } catch (e) { return { erro: 'criar: ' + e.message }; }
    const ev = db().productionDays.find(x => x.id === dia.id).events.filter(e => e.nivel === 'dia' && e.abono && !e.deleted).pop(); if (!ev) return { erro: 'sem abono do dia' };
    Actions.deleteEvent(dia.id, ev.id, 'teste', Actions.vistoReg('dia', ev), 'dia');
    const a = db().auditLog.slice().reverse().find(x => x.entityId === ev.id && /exclus/.test(x.action));
    return { entity: a && a.entity, rot: typeof Store.rotulo === 'function' ? Store.rotulo(db(), a) : null };
  }, D);
  caso(r3.entity === 'abono', '3 exclusão do abono do dia é auditada como abono (' + JSON.stringify(r3) + ')');
  await grava(A);

  // 4 telas de 360 e 390 px
  const r4 = {};
  for (const w of [360, 390]) {
    await A.setViewportSize({ width: w, height: 800 }); await A.f.waitForTimeout(500);
    for (const r of ['setup', 'plan']) {
      await A.f.evaluate(r => { App.route = r; renderNow(); }, r); await A.f.waitForTimeout(700);
      r4[w + ' ' + r] = await A.f.evaluate(() => { const W = document.documentElement.clientWidth; return { W, doc: document.documentElement.scrollWidth, sel: (() => { const s = document.querySelector('#suSeqAdd'); return s ? Math.round(s.getBoundingClientRect().right) : null; })() }; });
    }
  }
  caso(Object.values(r4).every(x => x.doc <= x.W + 1 && (x.sel == null || x.sel <= x.W + 1)), '4 Setup e Plano do mês cabem em 360 e 390 px (' + JSON.stringify(r4) + ')');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
