// 4ª devolução do juiz do #385 (23/12/2026): o Concluir turno passou a recusar, com erro, turno que outra estação já concluiu. Na
// reaplicação da fila esse erro prendia a fila inteira: a pasta recusa a gravação de A; A muda uma hora, escreve a observação e conclui
// (três alterações na fila); B conclui o mesmo turno; a pasta volta. Antes: A ficava em "Conflito de versão" sem dizer o motivo, e
// Recarregar descartava a hora e a observação. Esperado: a hora e a observação gravam, o Concluir de A não muda nada (fica o de B) e um
// aviso diz quem concluiu. Exclusivamente dados fictícios (prod-estacoes, pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const t = await A.f.evaluate(() => { const d = curDay(), ps = d.shifts.find(s => !s.summary && !s.deleted && !s.submitted && (s.intervals || []).some(i => !i.deleted)), iv = ps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start)[0];
    return { d: d.id, ps: ps.id, iv: iv.id, v: (Number(iv.good) || 0) + 1000 }; });
  await A.f.evaluate(t => Actions.setShiftSQDCP(t.d, t.ps, { acidente: { resposta: 'nao' }, qn: { resposta: 'nao' } }), t); await grava(A); await reler(B);
  /* a pasta recusa as gravações de A */
  await A.f.evaluate(() => { const P = FileSystemFileHandle.prototype; P.__cw = P.createWritable; P.createWritable = async function (...a) { if (window.__recusa) throw new Error('A pasta recusou a gravação (falha fictícia do teste).'); return P.__cw.apply(this, a); }; window.__recusa = true; });
  const fila = await A.f.evaluate(async t => { const r = []; for (const f of [() => Actions.setIv(t.d, t.iv, 'good', t.v), () => Actions.setShiftField(t.d, t.ps, 'note', 'Observação de A na fila'), () => Actions.submitShift(t.d, t.ps)]) { try { f(); r.push('ok'); } catch (e) { r.push(e.message); } }
    await Store.flush().catch(() => { }); await new Promise(z => setTimeout(z, 1500)); return { r, ops: Store.S.ops.length }; }, t);
  console.log('fila de A: ' + JSON.stringify(fila));
  assert.deepEqual(fila.r, ['ok', 'ok', 'ok'], 'as três alterações entram na fila de A');
  await B.f.evaluate(t => Actions.submitShift(t.d, t.ps), t); await grava(B);
  await A.f.evaluate(() => { window.__recusa = false; document.querySelectorAll('.toast').forEach(x => x.remove()); });
  for (let i = 0; i < 3; i++) { await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1200); }
  const e = await A.f.evaluate(() => ({ conflito: !!Store.S.conflict, status: Store.S.status, ops: Store.S.ops.length, dirty: Store.S.dirty, avisos: [...document.querySelectorAll('.toast, .overlay')].map(x => x.textContent).join(' | ') }));   /* 3.2.192: o aviso da recusada é o diálogo "Alterações suas que a base não aceitou" (PROD-FILA-RECUSA) */
  const f = await arquivo('oee-vacutainer-base.json'), ps = f.productionDays.find(d => d.id === t.d).shifts.find(s => s.id === t.ps), iv = ps.intervals.find(i => i.id === t.iv);
  const r = { e, good: iv.good, note: ps.note, por: ps.submitted && ps.submitted.by, status: ps.status };
  console.log(JSON.stringify(r));
  assert.equal(e.conflito, false, 'A não fica em conflito: ' + JSON.stringify(e));
  assert.equal(iv.good, t.v, 'a hora de A gravou');
  assert.equal(ps.note, 'Observação de A na fila', 'a observação de A gravou');
  assert.equal(ps.submitted && ps.submitted.by, 'Pessoa Fictícia B', 'o Concluir que fica é o de B');
  assert.match(e.avisos, /já tinha sido concluído por Pessoa Fictícia B/, 'o aviso diz quem concluiu');
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  console.log('ok producao-fila-concluido');
}).catch(e => { console.error(e); process.exit(1); });
