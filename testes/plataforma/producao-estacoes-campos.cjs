// P3 do #385 (23/12/2026): ordem, lote e Segurança e qualidade, gravados pelas duas estações no mesmo campo. A outra estação gravou
// primeiro; esta grava sem ter relido. Esperado, no padrão dos outros registros: nada é gravado por cima em silêncio. O conflito mostra
// o campo, o que a outra gravou e o que esta digitou; a base da pasta fica com o valor da outra. Campos diferentes do mesmo registro
// se juntam (sem conflito). Exclusivamente dados fictícios (pasta OPFS, prod-estacoes).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, arquivo, erros }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const tenta = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await p.f.waitForTimeout(1500); return p.f.evaluate(() => ({ st: Store.S.status, c: Store.S.conflict && { choques: Store.S.conflict.choques, falha: Store.S.conflict.falha } })); };
  const limpa = async p => { await p.f.evaluate(() => Store.resolveReload().catch(() => { })); await p.f.waitForTimeout(800); await quieto(p); };
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  const ler = () => arquivo('oee-vacutainer-base.json');

  // ordem do Plano do mês: as duas estações com a mesma ordem
  const ord = await B.f.evaluate(() => {
    const M = U.today().slice(0, 7), L = (db().lines || [])[0].id;
    let p = Engine.planFor(db(), M, L);
    if (!p || !(p.orders || []).length) Store.mutate(d => { d.monthPlans = d.monthPlans || []; let q = d.monthPlans.find(x => !x.deleted && x.month === M && x.lineId === L); if (!q) { q = { id: U.uid('mp'), month: M, lineId: L, orders: [] }; d.monthPlans.push(q); } q.orders = q.orders || []; q.orders.push({ id: U.uid('or'), order: '000123456', lot: 'LFIC01', qty: 1000 }); });
    p = Engine.planFor(db(), M, L); return { M, L, id: p.orders[0].id, n: p.orders[0].order };
  });
  await grava(B); await reler(A);
  await B.f.evaluate(o => Actions.setPlanOrder(o.M, o.L, o.id, { qtyReal: 900 }), ord); await grava(B);
  await A.f.evaluate(o => Actions.setPlanOrder(o.M, o.L, o.id, { qtyReal: 950 }), ord);
  const r1 = await tenta(A), a1 = await ler(), q1 = (a1.monthPlans.find(p => p.month === ord.M && p.lineId === ord.L).orders.find(o => o.id === ord.id) || {}).qtyReal;
  caso(r1.st === 'conflito' && r1.c && (r1.c.choques || []).length === 1 && r1.c.choques[0].onde.startsWith('Ordem ' + ord.n) && /quantidade real/.test(r1.c.choques[0].onde) && q1 === 900, '1 ordem: quantidade real gravada pelas duas, a outra primeiro: conflito, a pasta fica com 900 (' + JSON.stringify({ r1, q1 }) + ')');
  await limpa(A);

  // lote: observação
  await B.f.evaluate(() => Srv.setLotNote('LFIC77', 'observação da estação B')); await grava(B);
  await A.f.evaluate(() => Srv.setLotNote('LFIC77', 'observação da estação A'));
  const r2 = await tenta(A), a2 = await ler(), n2 = (((a2.server || {}).lotNotes || {}).LFIC77 || {}).text;
  caso(r2.st === 'conflito' && r2.c && (r2.c.choques || []).length === 1 && r2.c.choques[0].onde === 'Observação do lote LFIC77' && n2 === 'observação da estação B', '2 lote: observação gravada pelas duas: conflito, a pasta fica com a da B (' + JSON.stringify({ r2, n2 }) + ')');
  await limpa(A);

  // Segurança e qualidade do turno
  const t = await A.f.evaluate(() => { const d = db().productionDays.find(x => !x.deleted && x.status !== 'fechado' && x.shifts.length); return { d: d.id, p: d.shifts[0].id }; });
  await reler(B);
  await B.f.evaluate(t => Actions.setShiftSQDCP(t.d, t.p, { acidente: { resposta: 'nao' }, qn: { resposta: 'sim', quantidade: 1, numeros: ['0000111'] } }), t); await grava(B);
  await A.f.evaluate(t => Actions.setShiftSQDCP(t.d, t.p, { acidente: { resposta: 'nao' }, qn: { resposta: 'sim', quantidade: 2, numeros: ['0000222', '0000223'] } }), t);
  const r3 = await tenta(A), a3 = await ler(), s3 = ((a3.productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}).qn || {}).quantidade;
  caso(r3.st === 'conflito' && r3.c && (r3.c.choques || []).length === 1 && /qualidade \(QN\)$/.test(r3.c.choques[0].onde) && r3.c.choques[0].voce === 'sim, 2 (0000222, 0000223)' && r3.c.choques[0].agora === 'sim, 1 (0000111)' && s3 === 1, '3 SQ do turno: QN gravada pelas duas: conflito, a pasta fica com a da B (' + JSON.stringify({ r3, s3 }) + ')');
  await limpa(A);

  // SQ do turno, perguntas diferentes: B muda só o acidente, A muda só a QN (a de B veio antes): as duas ficam
  const t4 = await A.f.evaluate(() => { const d = db().productionDays.filter(x => !x.deleted && x.status !== 'fechado' && x.shifts.length > 1)[0]; return { d: d.id, p: d.shifts[1].id }; });
  await reler(B);
  await B.f.evaluate(t => { const sq = db().productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}; Actions.setShiftSQDCP(t.d, t.p, { acidente: { resposta: 'sim', quantidade: 1, numeros: ['AC-FIC-9'], resumo: 'acidente fictício da estação B' }, qn: sq.qn || null }); }, t4); await grava(B);
  await A.f.evaluate(t => { const sq = db().productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}; Actions.setShiftSQDCP(t.d, t.p, { acidente: sq.acidente || null, qn: { resposta: 'nao' } }); }, t4);
  const r4 = await tenta(A); if (r4.st !== 'conflito') await quieto(A);
  const a4 = await ler(), s4 = a4.productionDays.find(x => x.id === t4.d).shifts.find(x => x.id === t4.p).sqdcp || {};
  caso(r4.st !== 'conflito' && (s4.acidente || {}).resposta === 'sim' && ((s4.acidente || {}).numeros || []).includes('AC-FIC-9') && (s4.qn || {}).resposta === 'nao', '4 SQ do turno, perguntas diferentes: as duas respostas ficam (' + JSON.stringify({ r4, s4 }) + ')');
  if (r4.st === 'conflito') await limpa(A);

  // 5 a 7 (coordenação, 23/12/2026): "sim" e a quantidade da mesma pergunta nunca se separam entre estações. A pergunta é uma
  // unidade (resposta, quantidade, números, resumo): se as duas mexeram nela, é conflito e a pasta fica com a resposta inteira da outra.
  const sqT = (a, t) => ((a.productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp) || {});
  const par = v => v ? { resposta: v.resposta, quantidade: v.quantidade || null, numeros: v.numeros || [] } : null;
  await reler(A); await reler(B);
  // 5 B muda só a quantidade do acidente (continua "sim"); A, sem reler, responde "não" no acidente
  await B.f.evaluate(t => { const sq = db().productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}; Actions.setShiftSQDCP(t.d, t.p, { acidente: { resposta: 'sim', quantidade: 3, numeros: ['AC-FIC-9', 'AC-FIC-10', 'AC-FIC-11'], resumo: 'acidente fictício da estação B' }, qn: sq.qn || null }); }, t4); await grava(B);
  await A.f.evaluate(t => { const sq = db().productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}; Actions.setShiftSQDCP(t.d, t.p, { acidente: { resposta: 'nao' }, qn: sq.qn || null }); }, t4);
  const r5 = await tenta(A), s5 = par(sqT(await ler(), t4).acidente);
  caso(r5.st === 'conflito' && (r5.c.choques || []).length === 1 && /segurança \(acidente\)$/.test(r5.c.choques[0].onde) && r5.c.choques[0].voce === 'não' && r5.c.choques[0].agora === 'sim, 3 (AC-FIC-9, AC-FIC-10, AC-FIC-11)' && JSON.stringify(s5) === JSON.stringify({ resposta: 'sim', quantidade: 3, numeros: ['AC-FIC-9', 'AC-FIC-10', 'AC-FIC-11'] }), '5 acidente: B muda a quantidade, A responde "não": conflito, a pasta fica com o "sim, 3" inteiro da B (' + JSON.stringify({ r5, s5 }) + ')');
  await limpa(A); await reler(B);
  // 6 B responde "não" no acidente; A, sem reler, muda só a quantidade (continua "sim")
  await B.f.evaluate(t => { const sq = db().productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}; Actions.setShiftSQDCP(t.d, t.p, { acidente: { resposta: 'nao' }, qn: sq.qn || null }); }, t4); await grava(B);
  await A.f.evaluate(t => { const sq = db().productionDays.find(x => x.id === t.d).shifts.find(x => x.id === t.p).sqdcp || {}; Actions.setShiftSQDCP(t.d, t.p, { acidente: { ...sq.acidente, quantidade: 4, numeros: ['AC-FIC-9', 'AC-FIC-10', 'AC-FIC-11', 'AC-FIC-12'] }, qn: sq.qn || null }); }, t4);
  const r6 = await tenta(A), s6 = par(sqT(await ler(), t4).acidente);
  caso(r6.st === 'conflito' && (r6.c.choques || []).length === 1 && r6.c.choques[0].voce === 'sim, 4 (AC-FIC-9, AC-FIC-10, AC-FIC-11, AC-FIC-12)' && r6.c.choques[0].agora === 'não' && JSON.stringify(s6) === JSON.stringify({ resposta: 'nao', quantidade: null, numeros: [] }), '6 acidente: B responde "não", A muda a quantidade: conflito, a pasta fica com o "não" da B, sem a quantidade da A (' + JSON.stringify({ r6, s6 }) + ')');
  await limpa(A);
  // 7 SQ do dia (modo Dia): o mesmo par na QN
  const d7 = await A.f.evaluate(() => db().productionDays.filter(x => !x.deleted && x.status !== 'fechado')[0].id);
  await reler(B);
  await B.f.evaluate(d => Actions.setDaySQDCP(d, { acidente: { resposta: 'nao' }, qn: { resposta: 'sim', quantidade: 2, numeros: ['0007001', '0007002'] } }), d7); await grava(B);
  await reler(A);
  await B.f.evaluate(d => Actions.setDaySQDCP(d, { acidente: { resposta: 'nao' }, qn: { resposta: 'sim', quantidade: 3, numeros: ['0007001', '0007002', '0007003'] } }), d7); await grava(B);
  await A.f.evaluate(d => Actions.setDaySQDCP(d, { acidente: { resposta: 'nao' }, qn: { resposta: 'nao' } }), d7);
  const r7 = await tenta(A), s7 = par(((await ler()).productionDays.find(x => x.id === d7).sqdcpDia || {}).qn);
  caso(r7.st === 'conflito' && (r7.c.choques || []).length === 1 && /qualidade \(QN\)$/.test(r7.c.choques[0].onde) && JSON.stringify(s7) === JSON.stringify({ resposta: 'sim', quantidade: 3, numeros: ['0007001', '0007002', '0007003'] }), '7 SQ do dia: B muda a quantidade da QN, A responde "não": conflito, a pasta fica com o "sim, 3" inteiro da B (' + JSON.stringify({ r7, s7 }) + ')');
  await limpa(A);

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
