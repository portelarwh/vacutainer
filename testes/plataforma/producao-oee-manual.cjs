// PROD-CONF (22/12/2026): OEE do turno depois de duas estações e de um conflito resolvido, contra a conta feita à mão (prova independente do motor).
// Turno T1 da demonstração (06:00–14:30, 510 min, 8 intervalos, PPH 72.000). As regras da conta são as da Ajuda da Produção:
//   tempo planejado = minutos dos intervalos − paradas que descontam do planejado; capacidade = PPH × planejado ÷ 60;
//   OEE = boa ÷ capacidade; D = (planejado − paradas de Disponibilidade) ÷ planejado; Q = boa ÷ (boa + scrap); P = OEE ÷ (D × Q).
// O que acontece: A e B mudam células diferentes ao mesmo tempo; as duas mudam a mesma hora e A cai em conflito, recarrega e digita de novo;
// B lança refugo, uma parada fechada (FME 10:00–10:15) e uma que desconta do planejado (RTB 13:00–13:20); A muda o fim da parada da demonstração
// (FME 07:00–07:30 → 07:40) com o modal aberto desde antes da mudança de B na observação. Dados fictícios.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const reler = p => p.f.evaluate(() => Store.checkExternal());
  const dia = await A.f.evaluate(() => { const d = curDay(), ps = d.shifts.find(s => s.snap && s.snap.code === 'T1'); return { id: d.id, ps: ps.id, ivs: ps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start).map(i => ({ id: i.id, s: i.start, e: i.end, g: i.good })) }; });
  assert.deepEqual(dia.ivs.map(i => [i.s, i.e]), [[360, 420], [420, 480], [480, 540], [540, 600], [600, 660], [660, 720], [720, 780], [780, 870]], 'turno T1 da demonstração');
  const iv = k => dia.ivs[k].id, set = (p, k, v) => p.f.evaluate(([d, i, v]) => Actions.setIv(d, i, 'good', v), [dia.id, iv(k), v]);
  const grava = p => p.f.evaluate(() => Store.flush().catch(e => 'erro: ' + e.message));

  // 1) células diferentes ao mesmo tempo
  await Promise.all([set(A, 0, 40000), set(B, 7, 80000)]); await Promise.all([grava(A), grava(B)]);
  await Promise.all([grava(A), grava(B)]); await Promise.all([quieto(A), quieto(B)]); await reler(A); await reler(B);

  // 2) mesma hora: B grava primeiro; A, com a tela antiga, cai em conflito, recarrega e digita de novo
  await set(B, 1, 47000); await grava(B); await quieto(B);
  await set(A, 1, 48000); await grava(A);
  const conf = await A.f.evaluate(() => ({ c: !!Store.S.conflict, ch: (Store.S.conflict && Store.S.conflict.choques || []).map(x => x.onde + ' ' + x.agora + '→' + x.voce) }));
  assert.ok(conf.c && conf.ch.some(t => /47000|47\.000/.test(t)), 'A cai em conflito na mesma hora e vê o valor de B: ' + JSON.stringify(conf));
  await A.f.evaluate(() => Store.resolveReload()); await A.f.waitForFunction(() => Store.S.dbTela === Store.S.db);   /* a pessoa digita na tela já redesenhada; antes disso a página avisa (PROD-CONF-MENOR 4) */
  await set(A, 1, 48000); await grava(A); await quieto(A);

  // 3) parada aberta no modal de A; B muda a observação, lança refugo, uma parada fechada e uma que desconta do planejado
  await reler(A); await reler(B);
  await A.f.evaluate(() => eventModal(curDay(), 'DEMO-EV-1')); await A.f.locator('#eOk').waitFor();
  await B.f.evaluate(([d, ps]) => { const n = db().downtimeCodes;
    const ev = curDay().events.find(e => e.id === 'DEMO-EV-1');
    Actions.saveEvent(d, Object.assign({}, ev, { note: 'Observação de B', _visto: Actions.vistoEvento(ev) }));
    Actions.setShiftField(d, ps, 'scrap', 2000);
    Actions.saveEvent(d, { codeId: n.find(c => c.code === 'FME').id, start: 600, end: 615, note: 'Quebra lançada por B' });
    Actions.saveEvent(d, { codeId: n.find(c => c.code === 'RTB').id, start: 780, end: 800, note: 'Retrabalho lançado por B' }); }, [dia.id, dia.ps]);
  await grava(B); await quieto(B);
  await reler(A);
  await A.f.fill('#eE', '07:40'); await A.f.click('#eOk'); await grava(A); await quieto(A);
  for (const p of [A, B, A]) { await reler(p); await quieto(p); }

  // conta à mão
  const boa = 40000 + 48000 + 56000 + 44000 + 57000 + 54000 + 52000 + 80000;   // 431.000
  const scrap = 2000, planejado = 510 - 20, paradasD = 40 + 15, pph = 72000;
  const cap = pph * planejado / 60;                                             // 588.000
  const oee = boa / cap, D = (planejado - paradasD) / planejado, Q = boa / (boa + scrap), P = oee / (D * Q);

  const f = await arquivo('oee-vacutainer-base.json'), fd = f.productionDays.find(d => d.id === dia.id), fps = fd.shifts.find(s => s.id === dia.ps);
  assert.deepEqual(fps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start).map(i => i.good), [40000, 48000, 56000, 44000, 57000, 54000, 52000, 80000], 'produção boa de cada hora no arquivo');
  assert.equal(fps.scrap, 2000, 'refugo no arquivo');
  const ev1 = fd.events.find(e => e.id === 'DEMO-EV-1'); assert.deepEqual([ev1.start, ev1.end, ev1.note], [420, 460, 'Observação de B'], 'parada aberta: fim de A e observação de B');
  assert.equal(fd.events.filter(e => !e.deleted).length, 3, 'três paradas, nenhuma duplicada');

  for (const [n, p] of [['A', A], ['B', B]]) {
    const r = await p.f.evaluate(([d, ps]) => { const day = db().productionDays.find(x => x.id === d), res = Engine.computeDay(db(), day), k = day.shifts.findIndex(s => s.id === ps), r = res.shifts[k].r;
      return { good: r.good, scrap: r.scrap, netMin: r.netMin, aMin: r.aMin, cap: r.cap, oee: r.oee, D: r.D, P: r.P, Q: r.Q }; }, [dia.id, dia.ps]);
    const perto = (x, y, t) => assert.ok(Math.abs(x - y) < 1e-9, `${n} ${t}: motor ${x} × à mão ${y}`);
    assert.equal(r.good, boa, n + ' boa'); assert.equal(r.scrap, scrap, n + ' scrap'); assert.equal(r.netMin, planejado, n + ' tempo planejado'); assert.equal(r.aMin, paradasD, n + ' paradas de Disponibilidade');
    perto(r.cap, cap, 'capacidade'); perto(r.oee, oee, 'OEE'); perto(r.D, D, 'D'); perto(r.Q, Q, 'Q'); perto(r.P, P, 'P');
    console.log(`ok ${n}: OEE ${(oee * 100).toFixed(2)}% = D ${(D * 100).toFixed(2)}% × P ${(P * 100).toFixed(2)}% × Q ${(Q * 100).toFixed(2)}% (boa ${boa}, scrap ${scrap}, planejado ${planejado} min, paradas D ${paradasD} min, capacidade ${cap}), igual à conta à mão`);
  }
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
