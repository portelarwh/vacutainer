// PROD-FILA-RECUSA (23/12/2026, juiz da coordenação): a pasta recusa a gravação de A; A muda uma hora do 1º turno, escreve a observação
// dele e muda uma hora de outro turno (três alterações na fila); a liderança (B) fecha o 1º turno; a pasta volta. Antes: a hora do turno
// fechado lançava erro dentro de Store.mutate na reaplicação e a fila inteira ficava em "Conflito de versão", sem dizer o motivo.
// Esperado: a hora do turno fechado sai da fila com o motivo; a observação (que vale com o turno fechado) e a hora do outro turno gravam.
// O aviso só aparece depois de a gravação terminar: com a gravação de A presa, nada é dito; ao soltar, o aviso diz o que não foi gravado
// e que o resto foi. Exclusivamente dados fictícios (prod-estacoes, pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const t = await A.f.evaluate(() => {
    const d = curDay(), comHoras = d.shifts.filter(s => !s.summary && !s.deleted && s.status !== 'fechado' && (s.intervals || []).some(i => !i.deleted));
    const iv0 = ps => ps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start)[0];
    if (comHoras.length < 2) throw new Error('o dia fictício precisa de dois turnos com horas');
    const [p1, p2] = comHoras, i1 = iv0(p1), i2 = iv0(p2);
    return { d: d.id, ps: p1.id, iv: i1.id, v0: i1.good ?? null, v: (Number(i1.good) || 0) + 1000, ps2: p2.id, iv2: i2.id, v2: (Number(i2.good) || 0) + 700 };
  });
  await A.f.evaluate(t => Actions.setShiftSQDCP(t.d, t.ps, { acidente: { resposta: 'nao' }, qn: { resposta: 'nao' } }), t); await grava(A); await reler(B);
  /* a pasta recusa as gravações de A; depois, com __prende, a gravação espera até __solta */
  await A.f.evaluate(() => { const P = FileSystemFileHandle.prototype; P.__cw = P.createWritable;
    P.createWritable = async function (...a) { if (window.__recusa) throw new Error('A pasta recusou a gravação (falha fictícia do teste).');
      if (window.__prende && this.name === 'oee-vacutainer-base.json') { window.__presa = true; await new Promise(r => { window.__solta = r; }); }
      return P.__cw.apply(this, a); };
    window.__recusa = true; });
  const fila = await A.f.evaluate(async t => { const r = [];
    for (const f of [() => Actions.setIv(t.d, t.iv, 'good', t.v), () => Actions.setShiftField(t.d, t.ps, 'note', 'Observação de A na fila'), () => Actions.setIv(t.d, t.iv2, 'good', t.v2)]) { try { f(); r.push('ok'); } catch (e) { r.push(e.message); } }
    await Store.flush().catch(() => { }); await new Promise(z => setTimeout(z, 1500)); return { r, ops: Store.S.ops.length }; }, t);
  console.log('fila de A: ' + JSON.stringify(fila));
  assert.deepEqual(fila.r, ['ok', 'ok', 'ok'], 'as três alterações entram na fila de A');
  await B.f.evaluate(t => Actions.closeShift(t.d, t.ps), t); await grava(B);
  const fechado = (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === t.d).shifts.find(s => s.id === t.ps).status;
  assert.equal(fechado, 'fechado', 'a liderança fechou o turno');
  /* a pasta volta, mas a gravação de A fica presa: a reaplicação acontece e o aviso ainda não pode aparecer */
  await A.f.evaluate(() => { window.__recusa = false; window.__prende = true; document.querySelectorAll('.toast').forEach(x => x.remove()); Store.flush().catch(() => { }); });
  await A.f.waitForFunction(() => window.__presa === true, null, { timeout: 30000 });
  await A.f.waitForTimeout(600);
  const antes = await A.f.evaluate(() => ({ avisos: [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | '), conflito: !!Store.S.conflict }));
  console.log('com a gravação presa: ' + JSON.stringify(antes));
  await A.f.evaluate(() => { window.__prende = false; window.__solta && window.__solta(); });
  for (let i = 0; i < 3; i++) { await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1200); }
  const e = await A.f.evaluate(() => ({ conflito: !!Store.S.conflict, status: Store.S.status, ops: Store.S.ops.length, dirty: Store.S.dirty, avisos: [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | ') }));
  const f = await arquivo('oee-vacutainer-base.json'), d = f.productionDays.find(x => x.id === t.d), ps = d.shifts.find(s => s.id === t.ps), ps2 = d.shifts.find(s => s.id === t.ps2);
  const r = { e, good: ps.intervals.find(i => i.id === t.iv).good, note: ps.note, good2: ps2.intervals.find(i => i.id === t.iv2).good, status: ps.status };
  console.log(JSON.stringify(r));
  const falhas = [];
  const caso = (ok, msg) => { if (!ok) falhas.push(msg); console.log((ok ? 'ok ' : 'VERMELHO ') + msg); };
  caso(e.conflito === false, 'A não fica em conflito: ' + JSON.stringify(e));
  caso(r.good2 === t.v2, 'a hora do outro turno gravou');
  caso(r.note === 'Observação de A na fila', 'a observação do turno fechado gravou');
  caso((r.good ?? null) === t.v0, 'a hora do turno fechado não foi gravada (fica a da base)');
  caso(r.status === 'fechado', 'o turno continua fechado');
  caso(!/não foi gravada/.test(antes.avisos), 'nenhum aviso enquanto a gravação está presa: ' + antes.avisos);
  caso(/está fechado/.test(e.avisos) && /não foi gravada/.test(e.avisos), 'o aviso diz o motivo e que a alteração não foi gravada: ' + e.avisos);
  caso(/outras alterações foram gravadas/.test(e.avisos), 'o aviso diz que o resto foi gravado');
  caso(e.ops === 0 && !e.dirty, 'a fila esvazia: ' + JSON.stringify(e));
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s)');
  console.log('ok producao-fila-recusa');
}).catch(e => { console.error(e); process.exit(1); });
