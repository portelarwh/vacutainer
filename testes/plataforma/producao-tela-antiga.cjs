// PROD-CONF (juiz da coordenação, 22/12/2026): tela antiga em duas estações na mesma pasta, fora da parada.
// (6) Abono e registro do dia: com a janela aberta desde antes da mudança da outra estação, gravam só o que mudou; mesmo campo = aviso;
//     registro excluído na outra = aviso e nada gravado.
// (8) Exclusão com a tela antiga sobre uma edição da outra estação: aviso, nada excluído.
// (9) Releitura (dado da outra estação) com uma hora do hora a hora em edição: o digitado fica no campo e o Enter grava o digitado.
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const turnosNaTela = require('./turnos-na-tela.cjs');   /* espera o primeiro turno desenhado antes de ler */
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await quieto(p); };
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const noArq = async id => { const f = await arquivo('oee-vacutainer-base.json'); for (const d of f.productionDays) { const e = (d.events || []).find(x => x.id === id); if (e) return e; } return null; };
  for (const p of [A, B]) await p.f.evaluate(() => { if (!Actions.vistoReg) Actions.vistoReg = (t, ev) => JSON.parse(JSON.stringify(ev)); });   /* só para rodar no código anterior (prova do vermelho) */
  const so9 = process.env.SO_RELEITURA === '1';
  const dia = await A.f.evaluate(() => { const d = curDay(), ps = d.shifts.find(s => s.snap && s.snap.code === 'T1'); return { id: d.id, ps: ps.id }; });

  if (!so9) {
  // (6a) abono do turno: B cria; A abre (visto); B muda o motivo; A muda os minutos → ficam os dois
  const abId = await B.f.evaluate(([d, ps]) => { const ev = Actions.saveAbono(d, ps, { motivo: 'motivo inicial', minutes: 10 }); return ev && ev.id; }, [dia.id, dia.ps]);
  await grava(B); await reler(A);
  const vA = await A.f.evaluate(id => { const ev = curDay().events.find(e => e.id === id); window.__vAb = Actions.vistoReg('abono', ev); return window.__vAb; }, abId);
  assert.ok(vA && vA.minutes === 10, 'abono criado: ' + JSON.stringify(vA));
  await B.f.evaluate(([d, ps, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveAbono(d, ps, { id, motivo: 'motivo de B', minutes: ev.minutes, _visto: Actions.vistoReg('abono', ev) }); }, [dia.id, dia.ps, abId]);
  await grava(B); await reler(A);
  await A.f.evaluate(([d, ps, id]) => Actions.saveAbono(d, ps, { id, motivo: 'motivo inicial', minutes: 15, _visto: window.__vAb }), [dia.id, dia.ps, abId]);
  await grava(A);
  let e = await noArq(abId); assert.deepEqual([e.minutes, e.note], [15, 'motivo de B'], 'abono: minutos de A e motivo de B · ' + JSON.stringify(e));
  // (6b) mesmo campo: aviso, nada por cima
  await reler(B);
  const vA2 = await A.f.evaluate(id => (window.__vAb = Actions.vistoReg('abono', curDay().events.find(e => e.id === id))), abId);
  await B.f.evaluate(([d, ps, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveAbono(d, ps, { id, motivo: 'B de novo', minutes: ev.minutes, _visto: Actions.vistoReg('abono', ev) }); }, [dia.id, dia.ps, abId]);
  await grava(B); await reler(A);
  const r6b = await A.f.evaluate(([d, ps, id]) => { try { Actions.saveAbono(d, ps, { id, motivo: 'A digitou', minutes: 15, _visto: window.__vAb }); return 'gravou'; } catch (er) { return er.choque ? 'choque: ' + er.message : er.message; } }, [dia.id, dia.ps, abId]);
  assert.match(r6b, /^choque/, 'abono: mesmo campo vira aviso');
  assert.match(r6b, /Agora: motivo "B de novo"/, 'o aviso mostra o valor atual, como na parada: ' + r6b);   /* E */ e = await noArq(abId); assert.equal(e.note, 'B de novo');
  // (6c) excluído na outra: aviso, nada gravado
  await reler(B); await reler(A);
  const vA3 = await A.f.evaluate(id => (window.__vAb = Actions.vistoReg('abono', curDay().events.find(e => e.id === id))), abId);
  await B.f.evaluate(([d, id]) => Actions.deleteEvent(d, id, 'teste'), [dia.id, abId]); await grava(B); await reler(A);
  const r6c = await A.f.evaluate(([d, ps, id]) => { try { Actions.saveAbono(d, ps, { id, motivo: 'na excluída', minutes: 20, _visto: window.__vAb }); return 'gravou'; } catch (er) { return er.message; } }, [dia.id, dia.ps, abId]);
  assert.match(r6c, /excluído noutra estação/, 'abono excluído na outra: ' + r6c);
  await grava(A); e = await noArq(abId); assert.ok(e.deleted && e.note !== 'na excluída', 'nada gravado no abono excluído');
  console.log('ok abono com janela antiga: junta campos diferentes, avisa no mesmo campo e no excluído');

  // (F) abono na fila: B grava o motivo; A, sem reler, muda os minutos e grava → junta, sem conflito nem "Recarregar"
  const ab3 = await B.f.evaluate(([d, ps]) => Actions.saveAbono(d, ps, { motivo: 'inicial F', minutes: 10 }).id, [dia.id, dia.ps]); await grava(B); await reler(A);
  await A.f.evaluate(id => { window.__vF = Actions.vistoReg('abono', curDay().events.find(e => e.id === id)); }, ab3);
  await B.f.evaluate(([d, ps, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveAbono(d, ps, { id, motivo: 'motivo F de B', minutes: ev.minutes, _visto: Actions.vistoReg('abono', ev) }); }, [dia.id, dia.ps, ab3]);
  await grava(B);
  await A.f.evaluate(([d, ps, id]) => Actions.saveAbono(d, ps, { id, motivo: 'inicial F', minutes: 25, _visto: window.__vF }), [dia.id, dia.ps, ab3]);
  await grava(A);
  const cF = await A.f.evaluate(() => Store.S.conflict ? 'conflito' : 'ok'); assert.equal(cF, 'ok', 'na fila, campos diferentes do abono não viram conflito');
  e = await noArq(ab3); assert.deepEqual([e.minutes, e.note], [25, 'motivo F de B'], 'abono na fila: minutos de A e motivo de B');
  const rdF = await B.f.evaluate(d => { const c = db().downtimeCodes.find(x => x.code === 'FME'); return Actions.saveEventoDia(d, { codeId: c.id, minutes: 12, note: 'inicial F' }).id; }, dia.id); await grava(B); await reler(A);
  await A.f.evaluate(id => { window.__vFd = Actions.vistoReg('dia', curDay().events.find(e => e.id === id)); }, rdF);
  await B.f.evaluate(([d, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveEventoDia(d, { id, codeId: ev.codeId, minutes: ev.minutes, note: 'obs F de B', _visto: Actions.vistoReg('dia', ev) }); }, [dia.id, rdF]);
  await grava(B);
  await A.f.evaluate(([d, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveEventoDia(d, { id, codeId: ev.codeId, minutes: 30, note: 'inicial F', _visto: window.__vFd }); }, [dia.id, rdF]);
  await grava(A);
  assert.equal(await A.f.evaluate(() => Store.S.conflict ? 'conflito' : 'ok'), 'ok', 'na fila, campos diferentes do registro do dia não viram conflito');
  e = await noArq(rdF); assert.deepEqual([e.minutes, e.note], [30, 'obs F de B'], 'registro do dia na fila: minutos de A e observação de B');
  console.log('ok abono e registro do dia na fila: campos diferentes se juntam, sem conflito');

  // (6d) registro do dia (modo Dia): B cria; A vê; B muda a observação; A muda os minutos
  const rdId = await B.f.evaluate(d => { const c = db().downtimeCodes.find(x => x.code === 'FME'); const ev = Actions.saveEventoDia(d, { codeId: c.id, minutes: 12, note: 'inicial' }); return ev && ev.id; }, dia.id);
  await grava(B); await reler(A);
  await A.f.evaluate(id => { window.__vDia = Actions.vistoReg('dia', curDay().events.find(e => e.id === id)); }, rdId);
  await B.f.evaluate(([d, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveEventoDia(d, { id, codeId: ev.codeId, minutes: ev.minutes, note: 'obs de B', _visto: Actions.vistoReg('dia', ev) }); }, [dia.id, rdId]);
  await grava(B); await reler(A);
  await A.f.evaluate(([d, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveEventoDia(d, { id, codeId: ev.codeId, minutes: 18, note: 'inicial', _visto: window.__vDia }); }, [dia.id, rdId]);
  await grava(A);
  e = await noArq(rdId); assert.deepEqual([e.minutes, e.note], [18, 'obs de B'], 'registro do dia: minutos de A e observação de B · ' + JSON.stringify(e));
  console.log('ok registro do dia com janela antiga: junta campos diferentes');

  // (8) exclusão com tela antiga sobre a edição da outra
  await reler(B); await reler(A);
  await A.f.evaluate(id => { window.__vDel = Actions.vistoReg('dia', curDay().events.find(e => e.id === id)); }, rdId);
  await B.f.evaluate(([d, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveEventoDia(d, { id, codeId: ev.codeId, minutes: 25, note: ev.note, _visto: Actions.vistoReg('dia', ev) }); }, [dia.id, rdId]);
  await grava(B); await reler(A);
  const r8 = await A.f.evaluate(([d, id]) => { try { Actions.deleteEvent(d, id, 'teste', window.__vDel, 'dia'); return 'excluiu'; } catch (er) { return er.message; } }, [dia.id, rdId]);
  assert.match(r8, /Outra pessoa mudou este registro/, 'exclusão sobre edição da outra avisa: ' + r8);
  await grava(A); e = await noArq(rdId); assert.ok(!e.deleted && e.minutes === 25, 'nada excluído · ' + JSON.stringify(e));
  console.log('ok exclusão com tela antiga sobre a edição da outra: aviso, nada excluído');
  }

  // (9) releitura com uma hora em edição
  const abrirTurno = async p => { const t = (await turnosNaTela(p.f))[0];
    for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return t; await p.f.click(`[data-trturno="${t}"]`); await p.f.waitForTimeout(300); } return t; };
  await A.bringToFront();   /* a tela de A em primeiro plano: o redesenho acontece (aba ao fundo não desenha) */
  const t = await abrirTurno(A);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  const sel = `input[data-good="${ids[0]}"]`;
  await A.f.click(sel); await A.f.fill(sel, '61');
  await B.f.evaluate(id => { const iv = curDay().shifts.flatMap(s => s.intervals).find(i => i.id === id); Actions.setIv(curDay().id, id, 'good', 33000); }, ids[1]);
  await grava(B);
  /* releitura e redesenho na mesma volta, como na rajada: o campo recriado mostra o digitado, não o valor antigo */
  const logo = await A.f.evaluate(async sel => { await Store.checkExternal(); renderNow(); return document.querySelector(sel).value; }, sel);
  assert.equal(logo, '61', 'logo depois do redesenho da releitura, o campo mostra o digitado');
  await quieto(A); await A.f.waitForTimeout(600);
  assert.equal(await A.f.evaluate(id => curDay().shifts.flatMap(s => s.intervals).find(i => i.id === id).good, ids[1]), 33000, 'A releu a mudança de B');
  assert.equal(await A.f.inputValue(sel), '61', 'o digitado fica no campo depois da releitura');
  await A.f.press(sel, 'Enter'); await grava(A);
  const f = await arquivo('oee-vacutainer-base.json'), iv = f.productionDays.flatMap(d => d.shifts.flatMap(s => s.intervals)).find(i => i.id === ids[0]);
  assert.equal(iv.good, 61000, 'o Enter grava o digitado, não o valor antigo');
  console.log('ok releitura com a hora em edição: o digitado fica e é gravado');

  // (10) a mesma hora gravada pela outra estação enquanto A digita: o redesenho espera; no Enter, aviso com os dois valores e nada por cima;
  //      o Enter seguinte grava o digitado
  const sel2 = `input[data-good="${ids[2]}"]`;
  await A.f.click(sel2); await A.f.fill(sel2, '72');
  await B.f.evaluate(id => Actions.setIv(curDay().id, id, 'good', 44000), ids[2]); await grava(B);
  await A.f.evaluate(async () => { await Store.checkExternal(); renderNow(); }); await quieto(A); await A.f.waitForTimeout(600);
  const valor = async id => (await arquivo('oee-vacutainer-base.json')).productionDays.flatMap(d => d.shifts.flatMap(s => s.intervals)).find(i => i.id === id).good;
  assert.equal(await valor(ids[2]), 44000, 'o valor de B fica: o redesenho não grava o digitado de A por cima');
  assert.equal(await A.f.inputValue(sel2), '72', 'o digitado continua no campo');
  await A.f.press(sel2, 'Enter'); await grava(A);
  const av = await A.f.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).filter(t => /Outra estação gravou/.test(t)).pop() || '');
  assert.match(av, /44/, 'no Enter, A é avisada com o valor da outra estação: ' + av);
  assert.equal(await valor(ids[2]), 44000, 'o 1º Enter não grava por cima');
  await A.f.press(sel2, 'Enter'); await grava(A);
  assert.equal(await valor(ids[2]), 72000, 'depois do aviso, o Enter grava o digitado');
  console.log('ok a mesma hora mudada na outra estação durante a digitação: aviso no Enter, nada por cima em silêncio');

  // (11) lista de catálogo em foco: a releitura mostra o catálogo da outra estação (lista não tem "digitado")
  const selC = `select[data-ivcat="${ids[3]}"]`;
  const opc = await A.f.evaluate(sel => { const s = document.querySelector(sel); return [...s.options].map(o => o.value).find(v => v && v !== s.value); }, selC);
  assert.ok(opc, 'há outro catálogo para escolher');
  await A.f.focus(selC);
  await B.f.evaluate(([id, c]) => Actions.setIv(curDay().id, id, 'catalogId', c), [ids[3], opc]); await grava(B);
  const telaC = await A.f.evaluate(async sel => { App.nextFocus = null; document.querySelector(sel).focus(); await Store.checkExternal(); renderNow(); return document.querySelector(sel).value; }, selC);
  assert.equal(telaC, opc, 'a lista em foco mostra o catálogo gravado pela outra estação');
  console.log('ok lista de catálogo em foco mostra o que a outra estação gravou');

  // (6e) abono sem motivo: B põe o motivo; A, com a janela antiga, muda só os minutos → sem aviso falso, motivo de B fica
  const ab2 = await B.f.evaluate(([d, ps]) => Actions.saveAbono(d, ps, { motivo: '', minutes: 10 }).id, [dia.id, dia.ps]); await grava(B); await reler(A);
  await A.f.evaluate(id => { window.__vAb2 = Actions.vistoReg('abono', curDay().events.find(e => e.id === id)); }, ab2);
  await B.f.evaluate(([d, ps, id]) => { const ev = curDay().events.find(e => e.id === id); Actions.saveAbono(d, ps, { id, motivo: 'motivo de B', minutes: ev.minutes, _visto: Actions.vistoReg('abono', ev) }); }, [dia.id, dia.ps, ab2]);
  await grava(B); await reler(A);
  const r6e = await A.f.evaluate(([d, ps, id]) => { try { Actions.saveAbono(d, ps, { id, motivo: '', minutes: 15, _visto: window.__vAb2 }); return 'gravou'; } catch (er) { return er.message; } }, [dia.id, dia.ps, ab2]);
  assert.equal(r6e, 'gravou', 'sem aviso falso no motivo vazio'); await grava(A);
  const e6 = await noArq(ab2); assert.deepEqual([e6.minutes, e6.note], [15, 'motivo de B'], 'abono sem motivo: minutos de A e motivo de B');
  console.log('ok abono sem motivo com janela antiga: sem aviso falso');
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
